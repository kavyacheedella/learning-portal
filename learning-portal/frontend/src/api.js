const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  signup: (body) => request("/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),

  getVideos: () => request("/videos"),
  getVideo: (id) => request(`/videos/${id}`),

  getBookmarks: (userId, videoId) => request(`/bookmarks?userId=${userId}&videoId=${videoId}`),
  addBookmark: (body) => request("/bookmarks", { method: "POST", body: JSON.stringify(body) }),
  updateBookmark: (id, body) => request(`/bookmarks/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteBookmark: (id) => request(`/bookmarks/${id}`, { method: "DELETE" }),

  getProgress: (userId) => request(`/progress?userId=${userId}`),
  setProgress: (body) => request("/progress", { method: "PUT", body: JSON.stringify(body) })
};
