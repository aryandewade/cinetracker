import axios from "axios";

export async function searchTMDB(query, signal) {
  const res = await axios.get("/api/tmdb/search", {params: {query}, signal, timeout: 8000});
  if (!Array.isArray(res.data?.results)) throw new Error("Search is unavailable");
  return res.data.results;
}

export async function fetchTMDBDetails(id, mediaType) {
  const res = await axios.get("/api/tmdb/details", {params: {id, type: mediaType}, timeout: 8000});
  if (!res.data?.Title) throw new Error("Film details are unavailable");
  return res.data;
}
