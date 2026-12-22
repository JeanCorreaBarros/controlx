// Descarga Turbo Tails (con permiso de su autor) y lo prepara para la pantalla dividida de ControlX.
// Uso: node tools/turbo-tails.js   → deja el juego en web/juegos/turbo-tails/
const fs = require('fs'), path = require('path');
const ORIGEN = 'https://turbo-tails.vercel.app/';
const DESTINO = path.join(__dirname, '..', 'web', 'juegos', 'turbo-tails');

// Se ejecuta antes que el juego. Cada vista se abre con window.name = "cx<n>":
// - sessionStorage y algunas claves de localStorage quedan separadas por vista (el juego guarda ahí si es anfitrión, su nombre…)
// - el nombre del jugador llega en ?cxname=
// - Enter/Espacio pulsa "START RACE" cuando esta vista es la anfitriona del lobby
const PUENTE = `<script>/* ControlX: pantalla dividida */(function(){
try{
  var id=(window.name||'').indexOf('cx')===0?window.name:''; if(!id) return;
  var pre=id+':', q=new URLSearchParams(location.search), nombre=q.get('cxname');
  function envolver(real,propias){
    var mia=function(k){return propias===true||propias.indexOf(k)>=0};
    return {
      getItem:function(k){ if(k==='tt-name'&&nombre) return nombre; return real.getItem(mia(k)?pre+k:k) },
      setItem:function(k,v){ if(k==='tt-name'&&nombre) return; real.setItem(mia(k)?pre+k:k,String(v)) },
      removeItem:function(k){ real.removeItem(mia(k)?pre+k:k) },
      clear:function(){}, key:function(i){return real.key(i)}, get length(){return real.length}
    };
  }
  var ss=envolver(window.sessionStorage,true), ls=envolver(window.localStorage,['tt-name']);
  Object.defineProperty(window,'sessionStorage',{configurable:true,get:function(){return ss}});
  Object.defineProperty(window,'localStorage',{configurable:true,get:function(){return ls}});
  // Las teclas las suelta la consola: si el foco pasa a otra vista, este juego no debe soltar las suyas
  var alEscuchar=window.addEventListener;
  window.addEventListener=function(tipo){ if(tipo==='blur') return; return alEscuchar.apply(this,arguments); };
  // Solo suena la vista del primer jugador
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
  addEventListener('keydown',function(e){
    if(e.code!=='Enter'&&e.code!=='Space') return;
    var b=document.getElementById('l-start');
    if(b&&b.offsetParent&&b.style.display!=='none'&&!b.classList.contains('off')) b.click();
  });
}catch(e){}
})();</script>`;

(async () => {
  fs.mkdirSync(path.join(DESTINO, 'music'), { recursive: true });
  let html = await (await fetch(ORIGEN)).text();
  if (!/<head[^>]*>/i.test(html)) throw new Error('No encontré <head>');
  html = html.replace(/<head[^>]*>/i, m => m + PUENTE);
  fs.writeFileSync(path.join(DESTINO, 'index.html'), html);
  const musica = [...new Set(html.match(/music\/[a-z0-9]+\.[a-f0-9]+\.mp3/g) || [])];
  for (const m of musica) {
    const r = await fetch(ORIGEN + m); if (!r.ok) throw new Error(m + ' ' + r.status);
    fs.writeFileSync(path.join(DESTINO, m), Buffer.from(await r.arrayBuffer()));
  }
  console.log('Listo:', Math.round(html.length / 1e6) + ' MB,', musica.length, 'pistas de música');
})().catch(e => { console.error(e); process.exit(1); });
