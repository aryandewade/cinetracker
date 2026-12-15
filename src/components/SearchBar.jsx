import { useEffect, useId, useState } from "react";
import { FiPlus, FiSearch, FiX } from "react-icons/fi";
import { searchTMDB } from "../api/tmdb";
import { films } from "../utils/films";

export default function SearchBar({ onSelect, suggestions = false }) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [status, setStatus] = useState("");
  const id = useId();
  const term = query.trim();
  const local = term ? films.filter(film => film.title.toLowerCase().includes(term.toLowerCase())) : suggestions ? films.slice(0, 4) : [];
  const results = [...local, ...matches.filter(item => !local.some(film => film.id === item.id && film.type === item.type))];

  useEffect(() => {
    if (!term) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const items = await searchTMDB(term, controller.signal);
        if (!controller.signal.aborted) {
          setMatches(items);
          setStatus("done");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("offline");
      }
    }, 280);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [term]);

  function update(value) {
    if (value.trim() !== term) {
      setMatches([]);
      setStatus(value.trim() ? "searching" : "");
    }
    setQuery(value);
  }

  return <div className="search-box">
    <label className="search-field" htmlFor={id}>
      <FiSearch aria-hidden="true" /><input type="search" id={id} data-film-search="" value={query} onChange={event => update(event.target.value)} placeholder="Search films and series…" aria-label="Search films and series" autoComplete="off" />
      {query && <button type="button" aria-label="Clear search" onClick={() => update("")}><FiX /></button>}
    </label>
    <div role="status" className="text-xs text-text-secondary mt-2">
      {status === "searching" && "Searching…"}
      {status === "done" && !results.length && "No titles found. Try another search."}
      {status === "offline" && (local.length ? "Showing matches from the collection. Live search is unavailable." : "Live search is unavailable. Try a title from the collection.")}
    </div>
    {results.length > 0 && <div className="search-results">
      {results.map(item => <button key={`${item.type}-${item.id}`} onClick={() => {onSelect(item); update("");}}>
        {item.poster && item.poster !== "N/A" && <img src={item.poster} alt="" />}
        <span><strong>{item.title}</strong><small>{item.year} · {item.genre || item.type}</small></span><FiPlus />
      </button>)}
    </div>}
  </div>;
}
