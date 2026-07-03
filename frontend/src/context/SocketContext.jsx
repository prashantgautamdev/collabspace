import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { WS_BASE_URL } from "../api/client";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

/**
 * Owns exactly one WebSocket connection for the whole app session, so match
 * alerts arrive no matter which page the user is on. Components subscribe to
 * specific event types (e.g. "new_match", "chat_message") via `subscribe`.
 */
export function SocketProvider({ children }) {
  const { token, user } = useAuth();
  const socketRef = useRef(null);
  const listenersRef = useRef(new Map()); // type -> Set<callback>
  const reconnectTimer = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  const dispatch = useCallback((data) => {
    const set = listenersRef.current.get(data.type);
    if (set) set.forEach((cb) => cb(data));
  }, []);

  useEffect(() => {
    if (!token || !user) {
      socketRef.current?.close();
      return;
    }

    let cancelled = false;

    const connect = () => {
      const ws = new WebSocket(`${WS_BASE_URL}/ws?token=${token}`);
      socketRef.current = ws;

      ws.onopen = () => setIsConnected(true);

      ws.onmessage = (event) => {
        try {
          dispatch(JSON.parse(event.data));
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        if (!cancelled) {
          // simple fixed backoff; swap for exponential backoff at scale
          reconnectTimer.current = setTimeout(connect, 2000);
        }
      };

      ws.onerror = () => ws.close();
    };

    connect();

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer.current);
      socketRef.current?.close();
    };
  }, [token, user, dispatch]);

  const subscribe = useCallback((type, callback) => {
    if (!listenersRef.current.has(type)) listenersRef.current.set(type, new Set());
    listenersRef.current.get(type).add(callback);
    return () => listenersRef.current.get(type)?.delete(callback);
  }, []);

  const send = useCallback((payload) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  return (
    <SocketContext.Provider value={{ subscribe, send, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}
