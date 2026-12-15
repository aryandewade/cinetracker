import https from 'https';

export default function handler(req, res, apiKey = process.env.TMDB_API_KEY) {
  const query = req.query.query;
  if (!query) {
    return res.status(400).json({ error: 'Query parameter is required' });
  }

  // Fail closed if the key is missing — never fall back to a committed key.
  if (!apiKey) {
    return res.status(500).json({ error: 'TMDB_API_KEY is not configured on the server.' });
  }

  const tmdbUrl = `https://api.tmdb.org/3/search/multi?api_key=${apiKey}&query=${encodeURIComponent(query)}`;

  https.get(tmdbUrl, (tmdbRes) => {
    if (tmdbRes.statusCode !== 200) {
      tmdbRes.resume();
      return res.status(tmdbRes.statusCode === 404 ? 404 : 502).json({ error: 'Movie database unavailable.' });
    }
    let data = '';
    tmdbRes.on('data', chunk => data += chunk);
    tmdbRes.on('end', () => {
      try {
        const parsed = JSON.parse(data);
        const results = (parsed.results || [])
          .filter(i => i.media_type === 'movie' || i.media_type === 'tv')
          .map(i => ({
            id: `tmdb-${i.id}`,
            imdbID: `tmdb-${i.id}`,
            title: i.title || i.name,
            Title: i.title || i.name,
            year: (i.release_date || i.first_air_date || '').split('-')[0] || 'N/A',
            Year: (i.release_date || i.first_air_date || '').split('-')[0] || 'N/A',
            type: i.media_type === 'tv' ? 'series' : 'movie',
            Type: i.media_type === 'tv' ? 'series' : 'movie',
            poster: i.poster_path ? `https://image.tmdb.org/t/p/w500${i.poster_path}` : 'N/A',
            Poster: i.poster_path ? `https://image.tmdb.org/t/p/w500${i.poster_path}` : 'N/A',
          }));
        res.setHeader('Content-Type', 'application/json');
        res.status(200).json({ results });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });
  }).setTimeout(7000, function () { this.destroy(new Error('Movie database timed out')); }).on('error', () => {
    res.status(502).json({ error: 'Movie database unavailable.' });
  });
}
