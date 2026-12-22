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
  if(q.get('cxmute')){
    var AC=window.AudioContext||window.webkitAudioContext;
    if(AC){ var Mudo=function(o){ var c=new AC(o), g=c.createGain(); g.gain.value=0; g.connect(c.destination);
      Object.defineProperty(c,'destination',{value:g}); return c; }; Mudo.prototype=AC.prototype;
      window.AudioContext=Mudo; if(window.webkitAudioContext) window.webkitAudioContext=Mudo; }
    var jugar=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ this.muted=true; return jugar.apply(this,arguments); };
  }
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
