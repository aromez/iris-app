import { useNavigate } from "react-router-dom";

const FALLBACK = "/images/cover-1.jpg";

export default function PlaylistCard({
  id,
  title,
  subtitle,
  cover = FALLBACK,
}) {
  const navigate = useNavigate();

  const safeTitle = title || "Untitled";
  const safeSubtitle = subtitle || "";

  const go = () => {
    if (!id) return;
    navigate(`/album/${id}`);
  };

  return (
    <div
      className="playlist glass"
      role="button"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => e.key === "Enter" && go()}
      style={{ cursor: id ? "pointer" : "default" }}
      aria-label={`Open album ${safeTitle}`}
    >
      <div
        className="playlist-cover"
        style={{
          backgroundImage: `url(${cover || FALLBACK})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="title">{safeTitle}</div>
      <div className="meta">{safeSubtitle}</div>
    </div>
  );
}