// Descarga Misi Rumah Tokki (con permiso de su autor) y lo prepara para la pantalla dividida de ControlX.
// Uso: node tools/misi-rumah-tokki.js   → deja el juego en web/juegos/misi-rumah-tokki/
const fs = require('fs'), path = require('path');
const ORIGEN = 'https://misi-rumah-tokki.cikgurobo.my/';
const DESTINO = path.join(__dirname, '..', 'web', 'juegos', 'misi-rumah-tokki');
const BASE = '/juegos/misi-rumah-tokki/';

// Se ejecuta antes que el juego. Cada vista se abre con window.name = "cx<n>" y en la URL:
//   ?cxname=Nombre        apodo del jugador
//   &cxhost=1             esta vista abre la casa (anfitrión)
//   &cxcode=1234          o se une a la casa con ese código
//   &cxmute=1             sin sonido (solo suena la vista del primer jugador)
const PUENTE = `<script>/* ControlX: pantalla dividida */(function(){
try{
  var id=(window.name||'').indexOf('cx')===0?window.name:''; if(!id) return;
  var pre=id+':', q=new URLSearchParams(location.search);
  // Guardado separado por vista (cada jugador tiene su propia partida)
  function envolver(real){ return {
    getItem:function(k){return real.getItem(pre+k)}, setItem:function(k,v){real.setItem(pre+k,String(v))},
    removeItem:function(k){real.removeItem(pre+k)}, clear:function(){}, key:function(i){return real.key(i)}, get length(){return real.length} }; }
  var ss=envolver(window.sessionStorage), ls=envolver(window.localStorage);
  Object.defineProperty(window,'sessionStorage',{configurable:true,get:function(){return ss}});
  Object.defineProperty(window,'localStorage',{configurable:true,get:function(){return ls}});
  // El servidor del juego (TURN, guardado en la nube, registro) no acepta otras webs: responder "no disponible"
  var f0=window.fetch; window.fetch=function(u){ var s=String(u&&u.url||u); if(/^\\/api\\//.test(s)) return Promise.resolve(new Response('{"ok":false}',{status:503,headers:{'Content-Type':'application/json'}})); return f0.apply(this,arguments); };
  // Las teclas las suelta la consola: si el foco pasa a otra vista, no soltar las de esta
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
  if(q.get('cxname')) ls.setItem('cx-apodo',q.get('cxname'));
  var cx=window.__cx={host:!!q.get('cxhost'),code:q.get('cxcode')||'',name:q.get('cxname')||'',codigo:'',dentro:false};
  // Entrar solo a la casa: el anfitrión la abre y los demás escriben el código que les pasa la consola
  var ultimo=0, $=function(i){var e=document.getElementById(i);return e&&e.offsetParent?e:null};
  var escribir=function(el,v){ el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); };
  setInterval(function(){
    var b=document.getElementById('room-code-banner'), m=b&&(b.textContent||'').match(/TOKKI-(\\d{4})/);
    if(m&&m[1]!=='0000'&&b.offsetParent!==null){ cx.dentro=true; if(cx.host) cx.codigo=m[1]; }
    if(cx.dentro) return;
    var ahora=Date.now(); if(ahora-ultimo<1500) return;
    var nom=$('start-player-name'); if(nom&&cx.name&&nom.value!==cx.name) escribir(nom,cx.name);
    var mp=$('start-mp-btn'); if(mp){ ultimo=ahora; mp.click(); return; }
    var h=$('start-host-btn'), c=$('start-mp-code'), j=$('start-join-btn');
    if(cx.host&&h){ ultimo=ahora+6000; h.click(); return; }
    if(!cx.host&&cx.code&&c&&j){ ultimo=ahora+8000; escribir(c,cx.code); j.click(); }
  },500);
}catch(e){}
})();</script>`;

(async () => {
  fs.mkdirSync(path.join(DESTINO, 'assets'), { recursive: true });
  const bajar = async (ruta, texto) => {
    const r = await fetch(ORIGEN + ruta.replace(/^\//, ''));
    if (!r.ok) throw new Error(ruta + ' ' + r.status);
    return texto ? r.text() : Buffer.from(await r.arrayBuffer());
  };
  let html = await bajar('/', true);
  const rutas = new Set([...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m => m[1]).filter(r => !r.startsWith('//')));
  // los módulos JS cargan otros trozos con "./archivo.js"
  const pendientes = [...rutas].filter(r => r.endsWith('.js'));
  const vistos = new Set();
  while (pendientes.length) {
    const r = pendientes.pop(); if (vistos.has(r)) continue; vistos.add(r); rutas.add(r);
    let js = await bajar(r, true);
    for (const m of js.matchAll(/["']\.\/([A-Za-z0-9_.-]+\.js)["']/g)) pendientes.push('/assets/' + m[1]);
  }
  for (const r of rutas) {
    if (!/^\/(assets\/|[\w.-]+\.(jpg|webp|png|svg|ico))/.test(r)) continue;
    let datos = await bajar(r, /\.(js|css)$/.test(r));
    if (typeof datos === 'string') {
      datos = datos.replace(/return"\/"\+/g, 'return"' + BASE + '"+')      // precarga de módulos de Vite
                   .replace(/(["'(])\/assets\//g, '$1' + BASE + 'assets/')
                   .replace(/(["'(])\/(pintu-depan-tokki\.(?:jpg|webp))/g, '$1' + BASE + '$2');
    }
    fs.mkdirSync(path.join(DESTINO, path.dirname(r)), { recursive: true });
    fs.writeFileSync(path.join(DESTINO, r), datos);
  }
  html = html.replace(/(["'(])\/(assets\/|pintu-depan-tokki)/g, '$1' + BASE + '$2');
  html = html.replace(/<head[^>]*>/i, m => m + PUENTE);
  fs.writeFileSync(path.join(DESTINO, 'index.html'), html);
  console.log('Listo:', rutas.size, 'archivos');
})().catch(e => { console.error(e); process.exit(1); });
