// Descarga Snowball Match (con permiso de su autor) y lo prepara para la pantalla dividida de ControlX.
// Uso: node tools/snowball-match.js   → deja el juego en web/juegos/snowball-match/
const fs = require('fs'), path = require('path');
const ORIGEN = 'https://nasubi-no-oniwa.com/yukidama/';
const PORTADA = 'https://cdn.vibegamer.io/submissions/f19824fd-e63f-4f4a-a53a-e924bf616100-yukidama-thumb.webp';
const DESTINO = path.join(__dirname, '..', 'web', 'juegos', 'snowball-match');

// Se ejecuta antes que el juego. Cada vista se abre con window.name = "cx<n>" y en la URL:
//   ?cxname=Nombre   apodo   &cxcode=SALA   código de la partida (el mismo para los dos)   &cxmute=1   sin sonido
// Expone __cxMirar(dx,dy) y __cxClic(boton,abajo) para que el panel táctil del móvil apunte en su propia vista.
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
  // Apuntar con el panel táctil del móvil y disparar con su clic
  window.__cxMirar=function(dx,dy){ var In=window.YD&&YD.In; if(!In) return; In.dyaw-=dx*0.0023*(In.sens||1); In.dpitch-=dy*0.0023*(In.sens||1); };
  window.__cxClic=function(b,abajo){ var code=b==='R'?'ShiftLeft':'KeyF'; window.dispatchEvent(new KeyboardEvent(abajo?'keydown':'keyup',{code:code,key:code,bubbles:true})); };
  // Entrar sola a la partida con el código que da la consola
  var ultimo=0, ver=function(i){var e=document.getElementById(i);return e&&e.offsetParent?e:null};
  var escribir=function(el,v){ el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); };
  setInterval(function(){
    if(ver('on-wait')||(window.YD&&YD.In&&YD.In.active)) cx.dentro=true;
    if(cx.dentro||!cx.code) return;
    var ahora=Date.now(); if(ahora-ultimo<1500) return;
    var on=ver('btn-online'); if(on){ ultimo=ahora; on.click(); return; }
    var n=ver('in-name'), c=ver('in-code'), j=ver('btn-join');
    if(c&&j&&!j.disabled){ ultimo=ahora+6000; if(n&&cx.name) escribir(n,cx.name); escribir(c,cx.code); j.click(); }
  },500);
}catch(e){}
})();</script>`;

(async () => {
  const bajar = async (ruta, texto) => {
    const r = await fetch(new URL(ruta, ORIGEN)); if (!r.ok) throw new Error(ruta + ' ' + r.status);
    return texto ? r.text() : Buffer.from(await r.arrayBuffer());
  };
  const guardar = (ruta, datos) => { const f = path.join(DESTINO, ruta); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, datos); };
  let html = await bajar('./', true);
  // Partes comunes del sitio del autor (juegos sugeridos y monedas): no hacen falta aquí
  html = html.replace(/<script[^>]+src="\/(next\/next\.js|js\/coin\.js)[^"]*"[^>]*><\/script>\s*/g, '');
  const archivos = new Set([...html.matchAll(/(?:src|href)="(?!https?:|\/\/|\/|#|data:)([^"?]+)/g)].map(m => m[1]));
  const AV = ['male-a', 'male-b', 'male-c', 'male-d', 'male-e', 'male-f', 'female-a', 'female-b', 'female-c', 'female-d', 'female-e', 'female-f'];
  for (const a of [...AV.map(k => 'c-' + k + '.glb'), 'decor.glb', 'snow_d.jpg', 'snow_n.jpg', 'sfx.mp3', 'sfx.json']) archivos.add('assets/' + a);
  for (const a of archivos) {
    if (!/\.(js|css|json|png|jpg|webp|svg|glb|mp3)$/.test(a)) continue;
    guardar(a, await bajar(a, false));
  }
  guardar('portada.webp', Buffer.from(await (await fetch(PORTADA)).arrayBuffer()));
  html = html.replace(/<head[^>]*>/i, m => m + PUENTE);
  guardar('index.html', html);
  console.log('Listo:', archivos.size, 'archivos');
})().catch(e => { console.error(e); process.exit(1); });
