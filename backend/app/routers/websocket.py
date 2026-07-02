"""
WebSocket layer for CollabSpace.

Two responsibilities, both served over one socket per connected user:
1. Live "It's a match!" alerts, pushed the instant a mutual swipe occurs
   (triggered from users.py -> notify_new_match).
2. Real-time chat inside a matched connection's dedicated room.

Endpoint: ws://<host>/ws?token=<jwt>
Client sends JSON frames shaped like:
    {"type": "chat_message", "connection_id": "...", "content": "hey!"}
    {"type": "typing", "connection_id": "..."}
Server sends JSON frames shaped like:
    {"type": "new_match", "connection_id": "...", "user": {...}}
    {"type": "chat_message", "connection_id": "...", "message": {...}}
    {"type": "typing", "connection_id": "...", "user_id": "..."}
    {"type": "error", "detail": "..."}
"""
import json
from typing import Dict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from sqlalchemy.orm import Session

from app import crud, models, schemas
from app.database import SessionLocal
from app.core.deps import get_current_user_ws

router = APIRouter(tags=["websocket"])


class ConnectionManager:
    """Tracks one live WebSocket per user_id (a user may only have one active tab counted)."""

    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}

    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: str):
        self.active_connections.pop(user_id, None)

    async def send_to_user(self, user_id: str, payload: dict):
        ws = self.active_connections.get(user_id)
        if ws:
            await ws.send_json(payload)

    def is_online(self, user_id: str) -> bool:
        return user_id in self.active_connections


manager = ConnectionManager()


async def notify_new_match(connection: models.Connection, user_a: models.User, user_b: models.User):
    """Called from the REST swipe endpoint the moment a mutual match is created."""
    await manager.send_to_user(user_a.id, {
        "type": "new_match",
        "connection_id": connection.id,
        "user": schemas.UserPublic.model_validate(user_b).model_dump(),
    })
    await manager.send_to_user(user_b.id, {
        "type": "new_match",
        "connection_id": connection.id,
        "user": schemas.UserPublic.model_validate(user_a).model_dump(),
    })


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    db: Session = SessionLocal()
    try:
        user = get_current_user_ws(token, db)
        if not user:
            await websocket.close(code=4401)  # custom close code: unauthorized
            return

        await manager.connect(user.id, websocket)

        try:
            while True:
                raw = await websocket.receive_text()
                try:
                    data = json.loads(raw)
                except json.JSONDecodeError:
                    await websocket.send_json({"type": "error", "detail": "Invalid JSON"})
                    continue

                msg_type = data.get("type")

                if msg_type == "chat_message":
                    await handle_chat_message(db, user, data, websocket)
                elif msg_type == "typing":
                    await handle_typing(db, user, data)
                else:
                    await websocket.send_json({"type": "error", "detail": f"Unknown type '{msg_type}'"})

        except WebSocketDisconnect:
            manager.disconnect(user.id)
    finally:
        db.close()


async def handle_chat_message(db: Session, sender: models.User, data: dict, websocket: WebSocket):
    connection_id = data.get("connection_id")
    content = (data.get("content") or "").strip()

    if not connection_id or not content:
        await websocket.send_json({"type": "error", "detail": "connection_id and content are required"})
        return

    connection = db.query(models.Connection).filter(models.Connection.id == connection_id).first()
    if not connection or not connection.is_mutual_match:
        await websocket.send_json({"type": "error", "detail": "No matched connection found"})
        return
    if not crud.is_participant(connection, sender.id):
        await websocket.send_json({"type": "error", "detail": "Not a participant in this chat"})
        return

    message = crud.save_message(db, connection_id, sender.id, content)
    payload = {
        "type": "chat_message",
        "connection_id": connection_id,
        "message": schemas.MessageOut.model_validate(message).model_dump(mode="json"),
    }

    # Deliver to both participants (sender gets echo for optimistic-UI reconciliation)
    other_id = connection.target_id if connection.requester_id == sender.id else connection.requester_id
    await manager.send_to_user(sender.id, payload)
    await manager.send_to_user(other_id, payload)


async def handle_typing(db: Session, sender: models.User, data: dict):
    connection_id = data.get("connection_id")
    if not connection_id:
        return
    connection = db.query(models.Connection).filter(models.Connection.id == connection_id).first()
    if not connection or not crud.is_participant(connection, sender.id):
        return
    other_id = connection.target_id if connection.requester_id == sender.id else connection.requester_id
    await manager.send_to_user(other_id, {
        "type": "typing", "connection_id": connection_id, "user_id": sender.id
    })
