// Catálogo de juegos de patch.gg (su API pública de "Discover"), con el mismo formato que /api/juegos.
// GET /api/patch?shelf=popular|together|new|phone|genre&category=action&cursor=0
const SHELVES = ['popular', 'together', 'new', 'phone', 'fresh', 'remixed', 'genre'];
const nivel = (lv, ancho) => {
  if (!Array.isArray(lv) || !lv.length) return null;
  const ok = lv.filter(x => x && x.url).sort((a, b) => a.width - b.width);
  return (ok.find(x => x.width >= ancho) || ok[ok.length - 1] || {}).url || null;
};
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const q = req.query || {};
  const shelf = SHELVES.includes(q.shelf) ? q.shelf : 'popular';
  const cat = /^[a-z-]{1,20}$/.test(q.category || '') ? q.category : 'action';
  const cursor = Math.max(0, Math.min(5000, parseInt(q.cursor, 10) || 0));
  const device = q.device === 'phone' ? 'phone' : 'desktop'; // phone: solo juegos que funcionan en el teléfono (táctiles)
  let url = 'https://patch.gg/api/v1/discover/shelves/' + shelf + '?device=' + device + '&limit=24&cursor=' + cursor;
  if (shelf === 'genre') url += '&category=' + cat;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'ControlX catalog', Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const games = (d.data || []).filter(g => g && g.handle && g.status === 'active' && /^[\w-]+\/[\w-]+$/.test(g.handle)).map(g => ({
      src: 'patch',
      slug: 'patch:' + g.handle,
      name: g.name,
      maker: g.owner || '',
      tags: g.categories || [],
      thumb: nivel(g.cover_levels, 480) || g.cover_url,
      cover: nivel(g.cover_levels, 1920) || g.cover_url,
      tall: nivel(g.tall_cover_levels, 480) || null,
      clip: nivel(g.hover_clip_levels, 640),
      desc: g.summary || '',
      players: g.max_players || null,
      plays: (g.stats && g.stats.plays) || 0,
      play: 'https://patch.gg/play/' + g.handle,
      page: 'https://patch.gg/games/' + g.handle,
      embed: true
    }));
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ next: d.next_cursor == null ? null : d.next_cursor, games });
  } catch (e) {
    res.status(502).json({ error: 'No se pudo cargar patch.gg' });
  }
};
