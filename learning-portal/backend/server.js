import express from "express";
import cors from "cors";
import { nanoid } from "nanoid";
import { db, initDb } from "./db.js";

const app = express();
app.use(cors());
app.use(express.json());

await initDb();

// ---------- helpers ----------
const byId = (arr, id) => arr.find((x) => x.id === id);

// ---------- AUTH (demo-grade, not production security) ----------
app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email and password are required" });
  }
  await db.read();
  if (byId(db.data.users, email)) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }
  if (db.data.users.some((u) => u.email === email)) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }
  const user = { id: nanoid(8), name, email, password };
  db.data.users.push(user);
  await db.write();
  res.json({ id: user.id, name: user.name, email: user.email });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  await db.read();
  const user = db.data.users.find((u) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: "Invalid email or password" });
  res.json({ id: user.id, name: user.name, email: user.email });
});

// ---------- VIDEOS ----------
app.get("/api/videos", async (req, res) => {
  await db.read();
  res.json(db.data.videos);
});

app.get("/api/videos/:id", async (req, res) => {
  await db.read();
  const video = byId(db.data.videos, req.params.id);
  if (!video) return res.status(404).json({ error: "Video not found" });
  res.json(video);
});

// ---------- BOOKMARKS ----------
// list bookmarks for a user + video
app.get("/api/bookmarks", async (req, res) => {
  const { userId, videoId } = req.query;
  await db.read();
  let results = db.data.bookmarks;
  if (userId) results = results.filter((b) => b.userId === userId);
  if (videoId) results = results.filter((b) => b.videoId === videoId);
  results = [...results].sort((a, b) => a.timestamp - b.timestamp);
  res.json(results);
});

app.post("/api/bookmarks", async (req, res) => {
  const { userId, videoId, timestamp, name } = req.body;
  if (!userId || !videoId || timestamp === undefined) {
    return res.status(400).json({ error: "userId, videoId and timestamp are required" });
  }
  await db.read();
  const bookmark = {
    id: nanoid(8),
    userId,
    videoId,
    timestamp: Number(timestamp),
    name: name?.trim() || "",
    createdAt: new Date().toISOString()
  };
  db.data.bookmarks.push(bookmark);
  await db.write();
  res.status(201).json(bookmark);
});

app.put("/api/bookmarks/:id", async (req, res) => {
  await db.read();
  const bookmark = byId(db.data.bookmarks, req.params.id);
  if (!bookmark) return res.status(404).json({ error: "Bookmark not found" });
  const { name, timestamp } = req.body;
  if (name !== undefined) bookmark.name = name.trim();
  if (timestamp !== undefined) bookmark.timestamp = Number(timestamp);
  await db.write();
  res.json(bookmark);
});

app.delete("/api/bookmarks/:id", async (req, res) => {
  await db.read();
  const before = db.data.bookmarks.length;
  db.data.bookmarks = db.data.bookmarks.filter((b) => b.id !== req.params.id);
  if (db.data.bookmarks.length === before) {
    return res.status(404).json({ error: "Bookmark not found" });
  }
  await db.write();
  res.json({ ok: true });
});

// ---------- WATCH PROGRESS ----------
app.get("/api/progress", async (req, res) => {
  const { userId } = req.query;
  await db.read();
  let results = db.data.progress;
  if (userId) results = results.filter((p) => p.userId === userId);
  res.json(results);
});

app.put("/api/progress", async (req, res) => {
  const { userId, videoId, position, duration } = req.body;
  if (!userId || !videoId || position === undefined) {
    return res.status(400).json({ error: "userId, videoId and position are required" });
  }
  await db.read();
  let entry = db.data.progress.find((p) => p.userId === userId && p.videoId === videoId);
  if (!entry) {
    entry = { userId, videoId, position: 0, duration: duration || 0, updatedAt: "" };
    db.data.progress.push(entry);
  }
  entry.position = Number(position);
  if (duration) entry.duration = Number(duration);
  entry.updatedAt = new Date().toISOString();
  await db.write();
  res.json(entry);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Learning Portal API running on http://localhost:${PORT}`));
