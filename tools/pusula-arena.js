// Descarga Pusula Arena (con permiso de su autor) y la prepara para la pantalla dividida de ControlX.
// El juego solo usa salas PeerJS cuando se sirve desde github.io; aquí se activan siempre.
// Uso: node tools/pusula-arena.js   → web/juegos/pusula-arena/
const fs = require('fs'), path = require('path');
const ORIGEN = 'https://cxkki.github.io/pusula-arena/';
const PORTADA = 'https://cdn.vibegamer.io/submissions/5c426c89b3b43d46-pusula-arena-thumb.webp';
const DESTINO = path.join(__dirname, '..', 'web', 'juegos', 'pusula-arena');

// Cada vista se abre con window.name = "cx<n>" y ?cxhost=1 (crea la sala) o ?cxcode=XXXXXX (entra), &cxname=, &cxvol=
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
  var cx=window.__cx={host:!!q.get('cxhost'),code:(q.get('cxcode')||'').toUpperCase(),name:q.get('cxname')||'',codigo:'',dentro:false};
  var ultimo=0, ver=function(s){var e=document.querySelector(s);return e&&e.offsetParent?e:null};
  setInterval(function(){
    if(cx.dentro) return;
    var ahora=Date.now(); if(ahora-ultimo<1200) return;
    if(cx.host){
      var cod=ver('#code'), t=cod&&(cod.textContent||'').trim().toUpperCase();
      if(t&&/^[A-F0-9]{6}$/.test(t)){ cx.codigo=t; cx.dentro=true; return; }
      var priv=ver('#custom'); if(priv){ ultimo=ahora; priv.click(); return; }
    }else{
      if(!/^[A-F0-9]{6}$/.test(cx.code)) return;
      var inp=ver('.joinRoom input'), b=ver('.joinRoom button');
      if(inp&&b){ ultimo=ahora+4000; inp.value=cx.code; inp.dispatchEvent(new Event('input',{bubbles:true})); b.click(); return; }
      if(ultimo>ahora-6000&&!ver('#overlay section')){ cx.dentro=true; return; }
    }
    if(!ver('#overlay section')){ var d=ver('#duel'); if(d){ ultimo=ahora; d.click(); } }
  },400);
  // el anfitrión sigue esperando hasta que llegue el rival; se marca dentro cuando la partida empieza
}catch(e){}
})();</script>`;

(async () => {
  const r = await fetch(ORIGEN); if (!r.ok) throw new Error('index ' + r.status);
  let html = await r.text();
  const RE = /vs=\/\(\?:\^\|\\\.\)github\\\.io\\\.\?\$\/i\.test\(location\.hostname\)/;
  if (!RE.test(html)) throw new Error('no encontré la comprobación de github.io');
  html = html.replace(RE, 'vs=!0').replace(/<head[^>]*>/i, m => m + PUENTE);
  fs.mkdirSync(DESTINO, { recursive: true });
  fs.writeFileSync(path.join(DESTINO, 'index.html'), html);
  fs.writeFileSync(path.join(DESTINO, 'portada.webp'), Buffer.from(await (await fetch(PORTADA)).arrayBuffer()));
  console.log('Listo:', Math.round(html.length / 1024), 'KB');
})().catch(e => { console.error(e); process.exit(1); });
