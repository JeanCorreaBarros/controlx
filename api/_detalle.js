// Funciones compartidas (Vercel no publica como ruta los archivos que empiezan por "_").

// ¿Deja el sitio del juego que lo mostremos dentro de nuestra página (iframe)?
async function seIncrusta(url) {
  try {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000);
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 ControlX' }, redirect: 'follow', signal: c.signal });
    clearTimeout(t);
    try { c.abort(); } catch (e) {}
    if (!r.ok) return false;
    const xfo = (r.headers.get('x-frame-options') || '').toLowerCase();
    if (xfo.includes('deny') || xfo.includes('sameorigin')) return false;
    const csp = (r.headers.get('content-security-policy') || '').toLowerCase();
    const fa = csp.split(';').map(x => x.trim()).find(x => x.startsWith('frame-ancestors'));
    if (fa && !/(^|\s)\*(\s|$)/.test(fa.slice(15))) return false;
    return true;
  } catch (e) { return false; }
}

// Detalle de un juego de VibeGamer leyendo los datos públicos (schema.org VideoGame) de su página
async function detalleVibe(slug) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 5000);
  const r = await fetch('https://vibegamer.io/es/game/' + slug, { headers: { 'User-Agent': 'ControlX catalog' }, signal: c.signal });
  clearTimeout(t);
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
  const play = /^https?:\/\//.test(jugar || '') ? jugar : null;
  return {
    slug,
    name: juego.name,
    description: juego.description || '',
    play,
    embed: play ? await seIncrusta(play) : false,
    genres: juego.genre || [],
    author: { name: autor.name || '', url: autor.url || '' },
    date: juego.datePublished || '',
    trailer: juego.trailer && juego.trailer.contentUrl ? { video: juego.trailer.contentUrl, poster: juego.trailer.thumbnailUrl || '' } : null,
    // la primera suele ser la miniatura; dejamos portada y capturas
    images: imgs.filter(u => !/-thumb\./.test(u))
  };
}

module.exports = { seIncrusta, detalleVibe };
