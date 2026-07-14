import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { useScreenProtect, Watermark, BlurOverlay } from "../components/ScreenProtect";

function formatTime(sec) {
  if (!Number.isFinite(sec)) return "0:00";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VideoPlayer() {
  const { id } = useParams();
  const { user } = useAuth();
  const videoRef = useRef(null);

  const [video, setVideo] = useState(null);
  const [bookmarks, setBookmarks] = useState([]);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [bookmarkName, setBookmarkName] = useState("");
  const [toast, setToast] = useState("");
  const [blurred, setBlurred] = useState(false);
  const [blurReason, setBlurReason] = useState("focus");
  const resumedRef = useRef(false);

  const { captureWarning } = useScreenProtect({
    onBlurChange: (hidden) => {
      setBlurred(hidden);
      setBlurReason("focus");
      if (hidden) videoRef.current?.pause();
    }
  });

  useEffect(() => {
    if (captureWarning) setBlurReason("capture");
  }, [captureWarning]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2000);
  };

  const loadBookmarks = useCallback(async () => {
    if (!user) return;
    const list = await api.getBookmarks(user.id, id);
    setBookmarks(list);
  }, [user, id]);

  useEffect(() => {
    resumedRef.current = false;
    (async () => {
      const v = await api.getVideo(id);
      setVideo(v);
      await loadBookmarks();
      if (user) {
        const progress = await api.getProgress(user.id);
        const entry = progress.find((p) => p.videoId === id);
        if (entry && entry.position > 3) {
          resumedRef.current = entry.position;
        }
      }
    })();
  }, [id, user, loadBookmarks]);

  // periodically persist watch progress
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      const el = videoRef.current;
      if (el && el.currentTime > 0) {
        api.setProgress({ userId: user.id, videoId: id, position: el.currentTime, duration: el.duration || 0 });
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [user, id]);

  const onLoadedMetadata = () => {
    const el = videoRef.current;
    setDuration(el.duration);
    if (resumedRef.current) {
      el.currentTime = resumedRef.current;
      setCurrent(resumedRef.current);
    }
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) el.play();
    else el.pause();
  };

  const seekTo = (t) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = t;
    setCurrent(t);
    if (el.paused) el.play();
  };

  const onScrubClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    seekTo(Math.max(0, Math.min(duration, pct * duration)));
  };

  const addBookmark = async () => {
    if (!user) return;
    const el = videoRef.current;
    const timestamp = el ? el.currentTime : current;
    const created = await api.addBookmark({
      userId: user.id,
      videoId: id,
      timestamp,
      name: bookmarkName
    });
    setBookmarks((prev) => [...prev, created].sort((a, b) => a.timestamp - b.timestamp));
    setBookmarkName("");
    showToast(`Bookmark added at ${formatTime(timestamp)}`);
  };

  const renameBookmark = async (bookmarkId, name) => {
    setBookmarks((prev) => prev.map((b) => (b.id === bookmarkId ? { ...b, name } : b)));
    await api.updateBookmark(bookmarkId, { name });
  };

  const deleteBookmark = async (bookmarkId) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
    await api.deleteBookmark(bookmarkId);
  };

  if (!video) return <p className="subtext">Loading lesson…</p>;

  const pct = duration ? (current / duration) * 100 : 0;

  return (
    <div>
      <Link to="/" className="link-btn" style={{ marginBottom: 18, display: "inline-block" }}>
        ← Back to library
      </Link>

      <div className="player-layout">
        <div>
          <div className="player-frame">
            <video
              ref={videoRef}
              src={video.url}
              onLoadedMetadata={onLoadedMetadata}
              onTimeUpdate={(e) => setCurrent(e.target.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onContextMenu={(e) => e.preventDefault()}
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              playsInline
            />
            <Watermark text={user ? `${user.name} · ${user.email}` : "Marginalia"} />
            {blurred && <BlurOverlay reason={blurReason} />}
          </div>

          <div className="scrub-wrap">
            <div className="scrub-track" onClick={onScrubClick}>
              <div className="scrub-fill" style={{ width: `${pct}%` }} />
              {bookmarks.map((b) => (
                <div
                  key={b.id}
                  className="scrub-marker"
                  title={b.name || formatTime(b.timestamp)}
                  style={{ left: `${duration ? (b.timestamp / duration) * 100 : 0}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    seekTo(b.timestamp);
                  }}
                />
              ))}
            </div>
            <div className="time-row">
              <span>{formatTime(current)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="player-controls-row">
            <button className="icon-btn" onClick={togglePlay}>
              {playing ? "⏸ Pause" : "▶ Play"}
            </button>
            <button className="icon-btn" onClick={() => seekTo(Math.max(0, current - 10))}>
              ⟲ 10s
            </button>
            <button className="icon-btn" onClick={() => seekTo(Math.min(duration, current + 10))}>
              10s ⟳
            </button>
            <button className="icon-btn primary" onClick={addBookmark} style={{ marginLeft: "auto" }}>
              🔖 Bookmark this moment
            </button>
          </div>

          <div className="video-meta">
            <span className="subject-tag">{video.subject}</span>
            <h1>{video.title}</h1>
            <p className="subtext">{video.instructor}</p>
            <p className="subtext" style={{ marginTop: 10 }}>
              {video.description}
            </p>
          </div>
        </div>

        <aside className="panel">
          <h2>
            <span className="ribbon-dot" /> Bookmarks ({bookmarks.length})
          </h2>

          <div className="bookmark-form">
            <input
              placeholder="Name this bookmark (optional)"
              value={bookmarkName}
              onChange={(e) => setBookmarkName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addBookmark()}
            />
            <button className="icon-btn primary" onClick={addBookmark}>
              + Add
            </button>
          </div>

          {bookmarks.length === 0 ? (
            <div className="empty-state" style={{ fontSize: 13 }}>
              No bookmarks yet. Play the video and hit "Bookmark this moment" to save a spot.
            </div>
          ) : (
            <div className="bookmark-list">
              {bookmarks.map((b) => (
                <BookmarkRow
                  key={b.id}
                  bookmark={b}
                  onJump={() => seekTo(b.timestamp)}
                  onRename={(name) => renameBookmark(b.id, name)}
                  onDelete={() => deleteBookmark(b.id)}
                />
              ))}
            </div>
          )}
        </aside>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function BookmarkRow({ bookmark, onJump, onRename, onDelete }) {
  const [name, setName] = useState(bookmark.name);

  return (
    <div className="bookmark-item">
      <span className="ribbon-mark" />
      <button className="bookmark-time" onClick={onJump} title="Jump to this timestamp">
        {formatTime(bookmark.timestamp)}
      </button>
      <input
        className="bookmark-name"
        value={name}
        placeholder="Untitled bookmark"
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name !== bookmark.name && onRename(name)}
        onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
      />
      <div className="bookmark-actions">
        <button className="tiny-btn" onClick={onJump}>
          Play
        </button>
        <button className="tiny-btn danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
}
