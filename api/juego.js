// Detalle de un juego: enlace directo para jugar, capturas, tráiler y descripción.
// Lee los datos públicos (schema.org VideoGame) de su página en VibeGamer.
// GET /api/juego?slug=orrow
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // la consola servida por el programa del PC también lo usa
  const slug = String((req.query || {}).slug || '');
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return res.status(400).json({ error: 'slug no válido' });
  try {
    const r = await fetch('https://vibegamer.io/es/game/' + slug, { headers: { 'User-Agent': 'ControlX catalog' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const html = await r.text();
    let juego = null;
    const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
    let m;
    while ((m = re.exec(html))) {
      try { const d = JSON.parse(m[1]); if (d['@type'] === 'VideoGame') { juego = d; break; } } catch (e) {}
    }
    if (!juego) throw new Error('sin datos');
    const imgs = (juego.image || []).filter(u => typeof u === 'string');
    const jugar = (juego.potentialAction && juego.potentialAction.target) || juego.sameAs || null;
    const autor = juego.author || {};
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json({
      slug,
      name: juego.name,
      description: juego.description || '',
      play: /^https?:\/\//.test(jugar || '') ? jugar : null,
      genres: juego.genre || [],
      author: { name: autor.name || '', url: autor.url || '' },
      date: juego.datePublished || '',
      trailer: juego.trailer && juego.trailer.contentUrl ? { video: juego.trailer.contentUrl, poster: juego.trailer.thumbnailUrl || '' } : null,
      // la primera suele ser la miniatura; dejamos portada y capturas
      images: imgs.filter(u => !/-thumb\./.test(u))
    });
  } catch (e) {
    res.status(502).json({ error: 'No se pudo cargar el juego' });
  }
};
