// Catálogo de juegos de VibeGamer, pasado por Vercel (su API no permite pedirlo desde otra página).
// GET /api/juegos?tag=Multiplayer&offset=0   (&aqui=1: solo los que se pueden jugar dentro de nuestra página)
const { detalleVibe } = require('./_detalle');
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // la consola servida por el programa del PC también lo usa
  const q = req.query || {};
  const offset = Math.max(0, Math.min(5000, parseInt(q.offset, 10) || 0));
  const tag = /^[\w \-]{0,30}$/.test(q.tag || '') ? (q.tag || '') : '';
  const url = 'https://vibegamer.io/api/browse?locale=es&view=Popular&tag=' + encodeURIComponent(tag) + '&offset=' + offset;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'ControlX catalog' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    const games = (d.games || []).filter(g => !g.sensitive).map(g => ({
      slug: g.slug,
      name: g.name,
      maker: g.makerHandle || g.makerName || '',
      tags: g.tags || [],
      thumb: g.thumbnailUrl,
      clip: g.clipUrl || null,
      plays: g.playsCount || 0
    }));
    let lista = games;
    if (q.aqui === '1') {
      const ds = await Promise.all(games.map(g => detalleVibe(g.slug).catch(() => null)));
      lista = games.map((g, i) => ds[i] ? Object.assign(g, { detail: ds[i] }) : null).filter(g => g && g.detail.embed && g.detail.play);
    }
    res.setHeader('Cache-Control', 'public, s-maxage=' + (q.aqui === '1' ? 21600 : 1800) + ', stale-while-revalidate=86400');
    res.status(200).json({ total: d.total || 0, games: lista });
  } catch (e) {
    res.status(502).json({ error: 'No se pudo cargar el catálogo' });
  }
};
