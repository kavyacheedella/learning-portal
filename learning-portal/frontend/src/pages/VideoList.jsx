import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function VideoList() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const vids = await api.getVideos();
      setVideos(vids);
      if (user) {
        const progress = await api.getProgress(user.id);
        const map = {};
        progress.forEach((p) => (map[p.videoId] = p));
        setProgressMap(map);
      }
      setLoading(false);
    })();
  }, [user]);

  const continueWatching = videos
    .filter((v) => progressMap[v.id] && progressMap[v.id].position > 5)
    .sort((a, b) => new Date(progressMap[b.id].updatedAt) - new Date(progressMap[a.id].updatedAt));

  if (loading) return <p className="subtext">Loading library…</p>;

  return (
    <>
      {continueWatching.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <div className="eyebrow">Pick up where you left off</div>
              <h2>Continue watching</h2>
            </div>
          </div>
          <div className="grid">
            {continueWatching.map((v) => (
              <VideoCard key={v.id} video={v} progress={progressMap[v.id]} />
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Full library</div>
            <h2>All lessons</h2>
          </div>
        </div>
        {videos.length === 0 ? (
          <div className="empty-state">No lessons published yet. Check back soon.</div>
        ) : (
          <div className="grid">
            {videos.map((v) => (
              <VideoCard key={v.id} video={v} progress={progressMap[v.id]} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function VideoCard({ video, progress }) {
  const pct = progress && progress.duration ? Math.min(100, (progress.position / progress.duration) * 100) : 0;
  return (
    <Link to={`/watch/${video.id}`} className="video-card">
      <div className="thumb-wrap">
        <img src={video.thumbnail} alt="" loading="lazy" />
        <span className="duration-badge">{formatDuration(video.duration)}</span>
        {pct > 0 && <span className="progress-sliver" style={{ width: `${pct}%` }} />}
      </div>
      <div className="video-card-body">
        <span className="subject-tag">{video.subject}</span>
        <h3>{video.title}</h3>
        <span className="instructor">{video.instructor}</span>
      </div>
    </Link>
  );
}
