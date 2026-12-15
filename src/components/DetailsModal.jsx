import { useEffect, useState } from "react";
import { FiEdit2, FiShare2, FiTrash2, FiX } from "react-icons/fi";
import { fetchTMDBDetails } from "../api/tmdb";
import useModalA11y, { backdropClick } from "../hooks/useModalA11y";
import { getHighResPoster } from "../utils/mediaFormat";
import { films, runtime } from "../utils/films";

export default function DetailsModal({ item, onClose, onEdit, onDelete, isSharedView, sharedProfile, activeProfile, onShareCard, children }) {
  const ref = useModalA11y({ onClose });
  const film = films.find(film => film.id === item.id && item.type !== "series");
  const [remote, setRemote] = useState(null);
  const [failed, setFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    if (film || !item.id?.toString().startsWith("tmdb-")) return;
    let current = true;
    fetchTMDBDetails(item.id, item.type).then(result => {
      if (current) setRemote(result);
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [item.id, item.type, film]);

  const poster = getHighResPoster(film?.poster || item.poster || remote?.Poster);
  const info = [film?.year || item.year || item.Year || remote?.Year, film ? runtime(film.minutes) : remote?.Runtime, film?.genre || remote?.Genre, remote?.Rated].filter(value => value && value !== "N/A");
  const credits = [["Directed by", film?.director || remote?.Director], ["Screenplay", remote?.Writer], ["Cast", remote?.Actors]];
  const watched = item.status !== "watch-later" && !children;
  const date = item.watchedOn ? new Date(item.watchedOn.slice(0, 10) + "T12:00:00") : null;
  const profile = isSharedView ? sharedProfile : activeProfile;
  return <div className="cinema-backdrop" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${item.title} details`} onClick={backdropClick(onClose)}>
    <article className={`film-panel ${!poster || imageFailed ? "no-poster" : ""}`}>
      {poster && !imageFailed && <img className="detail-poster" src={poster} alt={`${item.title} poster`} onError={() => setImageFailed(true)} />}
      <div className="film-panel-copy">
        <button className="dialog-close icon-button" aria-label="Close film details" onClick={onClose}><FiX /></button>
        <span className="small-cap">{item.type === "series" ? "Series details" : "Film details"}</span>
        <h2>{item.title || remote?.Title}</h2>
        <div className="film-meta">{info.map(value => <span key={value}>{value}</span>)}</div>
        {(film?.plot || remote?.Plot) && <p>{film?.plot || remote.Plot}</p>}
        {credits.filter(([,value]) => value && value !== "N/A").map(([label, value]) => <p key={label} className="director-credit"><span className="small-cap">{label}</span>{value}</p>)}
        {remote?.Ratings?.filter(r => r.Value && r.Value !== "N/A" && r.Source !== "Popularity Rank").map(r => <p key={r.Source}>{r.Source} · {r.Value}</p>)}
        {failed && <p role="status">Additional film details are unavailable.</p>}
        {watched && <div className="entry-review"><span className="small-cap">{profile?.name || "Your"} diary</span>
          {date && !Number.isNaN(date.getTime()) && <p>Watched {date.toLocaleDateString(undefined, {day:"numeric", month:"short", year:"numeric"})}</p>}
          {item.rating && <strong>{item.rating}</strong>}
          {item.review && <blockquote>{item.review}</blockquote>}
          {item.type === "series" && (item.episodesWatched > 0 || item.totalEpisodes > 0) && <p>{item.episodesWatched || 0} / {item.totalEpisodes || "?"} episodes</p>}
        </div>}
        {children || (!isSharedView && <div className="film-actions">
          <button className="film-button primary" onClick={() => onEdit(item)}><FiEdit2 />Edit entry</button>
          {watched && <button className="icon-button" aria-label="Share review card" onClick={() => onShareCard(item)}><FiShare2 /></button>}
          <button className="icon-button" aria-label="Delete entry" onClick={() => onDelete(item)}><FiTrash2 /></button>
        </div>)}
      </div>
    </article>
  </div>;
}
