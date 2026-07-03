import client from "./client";

export async function completeOnboarding(payload) {
  const { data } = await client.post("/api/users/onboarding", payload);
  return data;
}

export async function fetchSuggestions(limit = 20) {
  const { data } = await client.get("/api/users/suggestions", { params: { limit } });
  return data;
}

/** action: "accepted" (Connect / swipe right) or "rejected" (Skip / swipe left) */
export async function swipeOnUser(targetUserId, action) {
  const { data } = await client.post("/api/users/swipe", {
    target_user_id: targetUserId,
    action,
  });
  return data;
}

export async function fetchMatches() {
  const { data } = await client.get("/api/users/matches");
  return data;
}
