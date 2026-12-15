import { useRef, useState } from "react";
import {
  FiArrowDown, FiArrowLeft, FiArrowRight, FiArrowUp, FiArrowUpRight,
  FiBookmark, FiBookOpen, FiCheck, FiChevronDown, FiCompass, FiPlus,
} from "react-icons/fi";
import { asEntry, featuredFilms, films } from "../utils/films";
import { Wordmark } from "../components/Navbar";
import AddModal from "../components/AddModal";
import DetailsModal from "../components/DetailsModal";
import "./Discover.css";

const genres = [...new Set(films.map(film => film.genre))].sort();

function SaveButton({ entry, onClick, compact = false, title }) {
  const watched = entry && entry.status !== "watch-later";
  const label = watched ? "In your diary" : entry ? "Saved" : "Watchlist";
  const Icon = entry ? FiCheck : FiBookmark;
  const action = entry ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`;

  return (
    <button
      className={compact ? "poster-save" : "film-button secondary"}
      type="button"
      disabled={Boolean(watched)}
      onClick={onClick}
      aria-pressed={Boolean(entry)}
      aria-label={watched ? `${title} is in your diary` : action}
      title={watched ? label : action}
    >
      <Icon aria-hidden="true" />{!compact && label}
    </button>
  );
}

function FeaturedPosters({ onOpen }) {
  const [slide, setSlide] = useState(0);
  const film = featuredFilms[slide];

  function indexAt(offset) {
    return (slide + offset + featuredFilms.length) % featuredFilms.length;
  }

  return (
    <section className="featured-posters" aria-label="Featured films" aria-roledescription="carousel">
      <div className="poster-fan">
        {[-1, 0, 1].map(offset => {
          const item = featuredFilms[indexAt(offset)];
          return (
            <button
              key={item.id}
              className={`print print-${offset === 0 ? "front" : offset < 0 ? "left" : "right"}`}
              onClick={() => onOpen(item)}
              aria-label={`View ${item.title} details`}
            >
              <img src={item.poster} width="500" height="750" alt="" fetchPriority="high" />
            </button>
          );
        })}
        <span className="projector-rays" aria-hidden="true"><i /></span>
      </div>
      <div className="featured-caption">
        <button className="round-control" aria-label="Previous featured film" onClick={() => setSlide(indexAt(-1))}>
          <FiArrowLeft />
        </button>
        <button className="featured-title" onClick={() => onOpen(film)} aria-live="polite" aria-atomic="true">
          {film.title} <span>({film.year})</span>
        </button>
        <button className="round-control" aria-label="Next featured film" onClick={() => setSlide(indexAt(1))}>
          <FiArrowRight />
        </button>
      </div>
    </section>
  );
}

export default function Discover({ data, onUpdate, onSearch, signedIn }) {
  const collectionHeading = useRef(null);
  const [genre, setGenre] = useState("");
  const [detail, setDetail] = useState(null);
  const [logging, setLogging] = useState(null);
  const [notice, setNotice] = useState("");
  const visible = genre ? films.filter(item => item.genre === genre) : films;
  const findEntry = item => data.find(entry => entry.id === item.id);
  const selectedEntry = detail && findEntry(detail);

  function browseFilms() {
    collectionHeading.current.focus({ preventScroll: true });
    collectionHeading.current.scrollIntoView({ block: "start" });
  }

  function toggleWatchlist(item) {
    const entry = findEntry(item);
    if (entry && entry.status !== "watch-later") return;
    const updated = entry
      ? data.filter(saved => saved.id !== item.id)
      : [...data, { ...asEntry(item), status: "watch-later", watchedOn: null }];
    onUpdate(updated);
    setNotice(`${item.title} ${entry ? "removed from" : "added to"} your watchlist.`);
  }

  function saveLog(item) {
    onUpdate([...data.filter(saved => saved.id !== item.id), item]);
    setNotice(`Saved ${item.title}.`);
    setLogging(null);
  }

  return (
    <>
      <main className="discover-page page-width">
        <div className="discover-hero">
          <section className="hero-copy" aria-labelledby="home-title">
            <h1 id="home-title">Your personal<br /><em>film diary.</em></h1>
            <p>Keep track of the movies you watch, write reviews, and save your next pick to your watchlist.</p>
            <div className="hero-actions">
              <button className="film-button primary" onClick={onSearch}><FiPlus /> Log a film</button>
              <button className="browse-link" onClick={browseFilms}>Browse films <FiArrowDown /></button>
            </div>
          </section>
          <FeaturedPosters onOpen={setDetail} />
        </div>

        <section className="shelf" aria-labelledby="shelf-title">
          <div className="shelf-top">
            <h2 id="shelf-title" ref={collectionHeading} tabIndex={-1}>Essential cinema</h2>
            <label className="genre-select">
              <select aria-label="Filter by genre" value={genre} onChange={event => setGenre(event.target.value)}>
                <option value="">All genres</option>
                {genres.map(value => <option key={value}>{value}</option>)}
              </select>
              <FiChevronDown />
            </label>
          </div>
          <div className="poster-grid">
            {visible.map(item => (
              <article className="poster-card" key={item.id}>
                <div className="poster-frame">
                  <button className="poster-link" onClick={() => setDetail(item)} aria-label={`Explore ${item.title}`}>
                    <img src={item.poster} alt="" loading="lazy" width="500" height="750" />
                  </button>
                  <SaveButton compact entry={findEntry(item)} onClick={() => toggleWatchlist(item)} title={item.title} />
                </div>
                <button className="poster-title" onClick={() => setDetail(item)}>{item.title}</button>
                <div className="poster-meta">{item.year} <span>·</span> {item.genre}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="home-guide" aria-labelledby="guide-title">
          <h2 id="guide-title">How CineTrack works</h2>
          <div className="home-guide-grid">
            <div>
              <FiCompass aria-hidden="true" />
              <h3>Find a film</h3>
              <p>Browse by genre or search for a title you already have in mind.</p>
              <button onClick={onSearch}>Search films <FiArrowUpRight /></button>
            </div>
            <div>
              <FiBookmark aria-hidden="true" />
              <h3>Save it for later</h3>
              <p>Tap the bookmark on a poster to keep it handy for your next movie night.</p>
              <a href="#watchlist">My watchlist <FiArrowUpRight /></a>
            </div>
            <div>
              <FiBookOpen aria-hidden="true" />
              <h3>Keep a diary</h3>
              <p>Log the date, leave a rating, and write a review you can revisit by month.</p>
              <a href="#diary">Open my diary <FiArrowUpRight /></a>
            </div>
          </div>
          {!signedIn && <p className="home-guide-note">You can start without an account. Sign in to sync your diary across devices.</p>}
        </section>
      </main>
      <footer className="page-width cinema-footer">
        <Wordmark />
        <span>Film artwork via <a href="https://www.themoviedb.org/">TMDB</a></span>
        <button onClick={() => window.scrollTo(0, 0)}>Back to top <FiArrowUp /></button>
      </footer>
      <span className="sr-only" role="status">{notice}</span>
      {detail && (
        <DetailsModal item={detail} onClose={() => setDetail(null)}>
          <div className="film-actions">
            <button className="film-button primary" onClick={() => {
              setLogging({ ...asEntry(detail), ...selectedEntry, status: "watched" });
              setDetail(null);
            }}>
              {selectedEntry && selectedEntry.status !== "watch-later" ? "Edit diary entry" : "Log film"} <FiArrowUpRight />
            </button>
            <SaveButton entry={selectedEntry} onClick={() => toggleWatchlist(detail)} title={detail.title} />
          </div>
        </DetailsModal>
      )}
      {logging && (
        <AddModal
          item={logging}
          isEdit={Boolean(findEntry(logging) && findEntry(logging).status !== "watch-later")}
          onClose={() => setLogging(null)}
          onSave={saveLog}
        />
      )}
    </>
  );
}
