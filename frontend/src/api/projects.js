import client from "./client";

export async function fetchProject(connectionId) {
  const { data } = await client.get(`/api/connections/${connectionId}/project`);
  return data;
}

export async function updateProject(connectionId, payload) {
  const { data } = await client.put(`/api/connections/${connectionId}/project`, payload);
  return data;
}

export async function addMilestone(connectionId, payload) {
  const { data } = await client.post(`/api/connections/${connectionId}/project/milestones`, payload);
  return data;
}

export async function toggleMilestone(connectionId, milestoneId) {
  const { data } = await client.patch(
    `/api/connections/${connectionId}/project/milestones/${milestoneId}/toggle`
  );
  return data;
}

export async function fetchChatHistory(connectionId) {
  const { data } = await client.get(`/api/connections/${connectionId}/project/messages`);
  return data;
}
