// Funciones compartidas (Vercel no publica como ruta los archivos que empiezan por "_").

// Portales y tiendas: muestran su propia web (menús, anuncios, otros juegos) en lugar del juego solo
const PORTALES = /(^|\.)(aigameshare\.com|itch\.io|gamejolt\.com|newgrounds\.com|crazygames\.com|poki\.com|kongregate\.com|armorgames\.com|y8\.com|vibegamer\.io|rosebud\.ai|spawn\.co|claude\.ai|chatgpt\.com|x\.com|twitter\.com|youtube\.com|youtu\.be|github\.com|reddit\.com|discord\.gg|discord\.com|steampowered\.com|play\.google\.com|apps\.apple\.com|tiktok\.com|instagram\.com|facebook\.com)$/i;

// patch.gg/<autor>/<juego> → patch.gg/play/<autor>/<juego> (la versión que se puede incrustar)
function normalizar(url) {
  try {
    const u = new URL(url);
    if (/(^|\.)patch\.gg$/i.test(u.hostname)) {
      const p = u.pathname.split('/').filter(Boolean);
      if (p.length === 2 && p[0] !== 'play' && p[0] !== 'games') return 'https://patch.gg/play/' + p[0] + '/' + p[1];
      if (p.length === 3 && p[0] === 'games') return 'https://patch.gg/play/' + p[1] + '/' + p[2];
    }
    return u.href;
  } catch (e) { return null; }
}

// ¿Se puede jugar dentro de nuestra página? Debe responder bien, ser una página HTML,
// no ser un portal y dejar que la mostremos en un iframe.
async function seIncrusta(url) {
  try {
    if (PORTALES.test(new URL(url).hostname)) return false;
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 4000);
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 ControlX' }, redirect: 'follow', signal: c.signal });
    clearTimeout(t);
    try { c.abort(); } catch (e) {}
    if (!r.ok) return false;
    if (PORTALES.test(new URL(r.url || url).hostname)) return false;
    if (!/text\/html/i.test(r.headers.get('content-type') || '')) return false;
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
  const play = /^https?:\/\//.test(jugar || '') ? normalizar(jugar) : null;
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

module.exports = { seIncrusta, detalleVibe, normalizar };
