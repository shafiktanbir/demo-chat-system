const BASE = '';

function headers(userId) {
  const h = { 'Content-Type': 'application/json' };
  if (userId) h['X-User-Id'] = userId;
  return h;
}

export async function getUsers(userId) {
  const res = await fetch(`${BASE}/api/users`, { headers: headers(userId) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getConversations(userId) {
  const res = await fetch(`${BASE}/api/conversations`, { headers: headers(userId) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function createConversation(userId, otherUserId) {
  const res = await fetch(`${BASE}/api/conversations`, {
    method: 'POST',
    headers: headers(userId),
    body: JSON.stringify({ otherUserId }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getMessages(userId, conversationId, { limit = 8, before } = {}) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (before) params.set('before', before);
  const res = await fetch(
    `${BASE}/api/conversations/${conversationId}/messages?${params}`,
    { headers: headers(userId) }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function uploadImage(userId, file) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${BASE}/api/upload`, {
    method: 'POST',
    headers: userId ? { 'X-User-Id': userId } : {},
    body: form,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
