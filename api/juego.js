// Detalle de un juego: enlace directo para jugar, si se puede abrir dentro de la página, capturas, tráiler y descripción.
// GET /api/juego?slug=orrow
const { detalleVibe } = require('./_detalle');
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // la consola servida por el programa del PC también lo usa
  const slug = String((req.query || {}).slug || '');
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return res.status(400).json({ error: 'slug no válido' });
  try {
    const d = await detalleVibe(slug);
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(d);
  } catch (e) {
    res.status(502).json({ error: 'No se pudo cargar el juego' });
  }
};
