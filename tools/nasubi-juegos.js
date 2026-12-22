// Descarga juegos de niwashi_game (nasubi-no-oniwa.com, con permiso de su autor) y los prepara para la
// pantalla dividida de ControlX. Todos usan la misma sala: nombre + código + "unirse".
// Uso: node tools/nasubi-juegos.js [slug ...]   → web/juegos/<carpeta>/
const fs = require('fs'), path = require('path');
const JUEGOS = {
  hanetank: { carpeta: 'bounce-tank' },
  sakasama: { carpeta: 'upside-down-drop' },
  daruma: { carpeta: 'the-4th-daruma' },
  pinchbowl: { carpeta: 'pinchbowl' },
  panfa: { carpeta: 'panfa' },
  sakugae: { carpeta: 'fence-swap' },
};
const EXT = /\.(js|css|json|png|jpg|jpeg|webp|svg|glb|gltf|bin|mp3|ogg|wav|m4a|woff2?)$/i;

// Se ejecuta antes que el juego. Cada vista se abre con window.name = "cx<n>" y ?cxname=&cxcode=&cxmute=1
const PUENTE = `<script>/* ControlX: pantalla dividida */(function(){
try{
  var id=(window.name||'').indexOf('cx')===0?window.name:''; if(!id) return;
  var pre=id+':', q=new URLSearchParams(location.search);
  function envolver(real){ return {
    getItem:function(k){return real.getItem(pre+k)}, setItem:function(k,v){real.setItem(pre+k,String(v))},
    removeItem:function(k){real.removeItem(pre+k)}, clear:function(){}, key:function(i){return real.key(i)}, get length(){return real.length} }; }
  var ss=envolver(window.sessionStorage), ls=envolver(window.localStorage);
  Object.defineProperty(window,'sessionStorage',{configurable:true,get:function(){return ss}});
  Object.defineProperty(window,'localStorage',{configurable:true,get:function(){return ls}});
  var alEscuchar=window.addEventListener;
  window.addEventListener=function(tipo){ if(tipo==='blur') return; return alEscuchar.apply(this,arguments); };
  var AC=window.AudioContext||window.webkitAudioContext, vol=Math.max(0,Math.min(1,parseFloat(q.get('cxvol')||'1')||0)), ganancias=[], contextos=[], medios=new Set();
  if(q.get('cxmute')) vol=0;
  if(AC){ var ConVol=function(o){ var c=new AC(o), g=c.createGain(); g.gain.value=vol; g.connect(c.destination);
      Object.defineProperty(c,'destination',{value:g}); ganancias.push(g); contextos.push(c); return c; }; ConVol.prototype=AC.prototype;
    window.AudioContext=ConVol; if(window.webkitAudioContext) window.webkitAudioContext=ConVol; }
  var jugar=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ medios.add(this); try{this.volume=vol}catch(e){} return jugar.apply(this,arguments); };
  /* volumen que decide la consola (0 a 1) y reanudar el sonido tras un toque en la consola */
  window.__cxVol=function(v){ vol=Math.max(0,Math.min(1,+v||0)); ganancias.forEach(function(g){g.gain.value=vol});
    medios.forEach(function(m){try{m.volume=vol}catch(e){}}); document.querySelectorAll('audio,video').forEach(function(m){try{m.volume=vol}catch(e){}}); };
  window.__cxSonar=function(){ contextos.forEach(function(c){ if(c.state==='suspended') try{c.resume()}catch(e){} }); };
  var cx=window.__cx={code:q.get('cxcode')||'',name:q.get('cxname')||'',dentro:false};
  window.__cxClic=function(b,abajo){ var code=b==='R'?'ShiftLeft':'Space'; window.dispatchEvent(new KeyboardEvent(abajo?'keydown':'keyup',{code:code,key:code===' '?' ':code,bubbles:true})); };
  // Entrar sola a la partida con el código que da la consola
  var ultimo=0, unido=0, ver=function(i){var e=document.getElementById(i);return e&&e.offsetParent?e:null};
  var escribir=function(el,v){ el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); };
  setInterval(function(){
    if(cx.dentro||!cx.code) return;
    var c=ver('in-code'), j=ver('btn-join');
    if(unido&&!j&&!c){ cx.dentro=true; return; }        // el formulario se cerró: ya está en la sala
    if(unido&&Date.now()-unido<6000) return;
    var ahora=Date.now(); if(ahora-ultimo<1500) return;
    if(c&&j&&!j.disabled){ ultimo=ahora; unido=ahora; var n=ver('in-name'); if(n&&cx.name) escribir(n,cx.name); escribir(c,cx.code); j.click(); return; }
    var on=ver('btn-online'); if(on){ ultimo=ahora; on.click(); }
  },400);
}catch(e){}
})();</script>`;

(async () => {
  const pedir = process.argv.slice(2), lista = pedir.length ? pedir : Object.keys(JUEGOS);
  for (const slug of lista) {
    const cfg = JUEGOS[slug], ORIGEN = 'https://nasubi-no-oniwa.com/' + slug + '/';
    const DESTINO = path.join(__dirname, '..', 'web', 'juegos', cfg.carpeta);
    const bajar = async ruta => { const r = await fetch(new URL(ruta, ORIGEN)); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; };
    const guardar = (ruta, datos) => { const f = path.join(DESTINO, ruta); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, datos); };
    let html = (await bajar('./')).toString('utf8');
    html = html.replace(/<script[^>]+src="\/(next\/next\.js|js\/coin\.js)[^"]*"[^>]*><\/script>\s*/g, '');
    // Archivos del index y, dentro de cada JS/CSS, las rutas entre comillas que parecen archivos
    const cola = [...html.matchAll(/(?:src|href)="(?!https?:|\/\/|\/|#|data:)([^"?#]+)/g)].map(m => m[1]).filter(a => EXT.test(a));
    const hecho = new Set();
    while (cola.length) {
      const a = cola.shift(); if (hecho.has(a)) continue; hecho.add(a);
      const datos = await bajar(a); if (!datos) continue;
      guardar(a, datos);
      if (/\.(js|css|json)$/.test(a)) {
        const t = datos.toString('utf8');
        for (const m of t.matchAll(/["'`(]((?:\.\/)?(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpg|jpeg|webp|svg|glb|gltf|bin|mp3|ogg|wav|m4a|json|woff2?))["'`)]/g)) {
          const r = m[1].replace(/^\.\//, ''); if (/^(manifest|package)\.json$/.test(r)) continue;
          for (const c of [r, 'assets/' + r]) if (!hecho.has(c)) cola.push(c);
        }
      }
    }
    html = html.replace(/<head[^>]*>/i, m => m + PUENTE);
    guardar('index.html', html);
    console.log(slug, '→', cfg.carpeta, ':', [...hecho].filter(a => fs.existsSync(path.join(DESTINO, a))).length, 'archivos');
  }
})().catch(e => { console.error(e); process.exit(1); });
