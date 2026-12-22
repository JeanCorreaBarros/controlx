// Personajes de ControlX: dibujos propios en SVG (sin imágenes externas)
(function(){
const P=[
  {id:'michi',n:'Michi',c:'#a9b6ff',b:'#eef0ff'},
  {id:'saltin',n:'Saltín',c:'#f3f2fa',b:'#ffffff'},
  {id:'osito',n:'Osito',c:'#b9804f',b:'#f1d3b0'},
  {id:'panchi',n:'Panchi',c:'#f6f6f8',b:'#ffffff'},
  {id:'croac',n:'Croac',c:'#5fd36a',b:'#d9f7c9'},
  {id:'zorri',n:'Zorri',c:'#ff8a3d',b:'#fff1e4'},
  {id:'pingo',n:'Pingo',c:'#30407a',b:'#ffffff'},
  {id:'pio',n:'Pío',c:'#ffd43b',b:'#fff3b8'},
  {id:'robi',n:'Robi',c:'#c6cedb',b:'#eef1f6'},
  {id:'zeta',n:'Zeta',c:'#8de36b',b:'#e3fbd6'},
  {id:'bu',n:'Bú',c:'#f4f6ff',b:'#ffffff'},
  {id:'dino',n:'Dino',c:'#3fd0b5',b:'#d6fbf3'},
  {id:'chispa',n:'Chispa',c:'#ff5d7a',b:'#ffe1e7'},
  {id:'mago',n:'Mago',c:'#8a7bff',b:'#e6e2ff'},
  {id:'pulpi',n:'Pulpi',c:'#f472d0',b:'#ffe3f6'},
  {id:'nube',n:'Nube',c:'#7cc7ff',b:'#e4f4ff'}
];
const COLORES=['#3b82f6','#ef4444','#22c55e','#eab308','#ec4899','#8b5cf6','#14b8a6','#f97316','#06b6d4','#84cc16','#f43f5e','#a855f7'];
let u=0;
function mezcla(h,p){ // aclara (p>0) u oscurece (p<0) un color
  const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,f=x=>Math.round(p>0?x+(255-x)*p:x*(1+p));
  return '#'+((1<<24)+(f(r)<<16)+(f(g)<<8)+f(b)).toString(16).slice(1);
}
function svg(id,opt){
  opt=opt||{};
  const p=P.find(x=>x.id===id)||P[0], k='pj'+(u++), c=p.c, osc=mezcla(c,-.28), cla=mezcla(c,.45);
  const ojo='#1d2333';
  let atras='',delante='',cuerpo='',ojos='',boca='',extra='';
  const ojosStd=(dx,cy,r)=>`<g>${[60-dx,60+dx].map(x=>`<circle cx="${x}" cy="${cy}" r="${r}" fill="#fff"/><circle cx="${x+1}" cy="${cy+1}" r="${r*.68}" fill="${ojo}"/><circle cx="${x+3}" cy="${cy-2}" r="${r*.26}" fill="#fff"/>`).join('')}</g>`;
  ojos=ojosStd(13,60,8.5);
  boca=`<path d="M54 74 Q60 79 66 74" stroke="${ojo}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const mejillas=`<ellipse cx="38" cy="72" rx="6" ry="3.6" fill="#ff8fb1" opacity=".55"/><ellipse cx="82" cy="72" rx="6" ry="3.6" fill="#ff8fb1" opacity=".55"/>`;
  const panza=`<ellipse cx="60" cy="88" rx="21" ry="15" fill="${p.b}"/>`;
  let base=`<ellipse cx="60" cy="68" rx="38" ry="36" fill="url(#${k}g)"/>`;
  const brazos=`<ellipse cx="22" cy="80" rx="8" ry="11" fill="${osc}" transform="rotate(25 22 80)"/><ellipse cx="98" cy="80" rx="8" ry="11" fill="${osc}" transform="rotate(-25 98 80)"/>`;
  const pies=`<ellipse cx="45" cy="103" rx="11" ry="7" fill="${osc}"/><ellipse cx="75" cy="103" rx="11" ry="7" fill="${osc}"/>`;
  switch(p.id){
    case 'michi':
      atras=`<path d="M30 48 L34 14 L56 36Z" fill="${c}"/><path d="M90 48 L86 14 L64 36Z" fill="${c}"/><path d="M35 40 L37 22 L49 34Z" fill="#ff9fc0"/><path d="M85 40 L83 22 L71 34Z" fill="#ff9fc0"/>`;
      extra=`<g stroke="${ojo}" stroke-width="1.4" opacity=".6"><path d="M28 70 L16 68M28 74 L16 76M92 70 L104 68M92 74 L104 76"/></g><path d="M57 69 L63 69 L60 72Z" fill="#ff7aa8"/>`;break;
    case 'saltin':
      atras=`<ellipse cx="44" cy="20" rx="9" ry="24" fill="${c}"/><ellipse cx="76" cy="20" rx="9" ry="24" fill="${c}"/><ellipse cx="44" cy="22" rx="4.5" ry="17" fill="#ffb3cb"/><ellipse cx="76" cy="22" rx="4.5" ry="17" fill="#ffb3cb"/>`;break;
    case 'osito':
      atras=`<circle cx="30" cy="38" r="12" fill="${c}"/><circle cx="90" cy="38" r="12" fill="${c}"/><circle cx="30" cy="38" r="6" fill="${p.b}"/><circle cx="90" cy="38" r="6" fill="${p.b}"/>`;
      extra=`<ellipse cx="60" cy="74" rx="12" ry="9" fill="${p.b}"/><ellipse cx="60" cy="70" rx="5" ry="3.5" fill="#3a2418"/>`;boca='';break;
    case 'panchi':
      atras=`<circle cx="30" cy="38" r="12" fill="#22252e"/><circle cx="90" cy="38" r="12" fill="#22252e"/>`;
      extra=`<ellipse cx="46" cy="61" rx="12" ry="10" fill="#22252e" transform="rotate(-20 46 61)"/><ellipse cx="74" cy="61" rx="12" ry="10" fill="#22252e" transform="rotate(20 74 61)"/>`+ojosStd(13,60,6.5)+`<ellipse cx="60" cy="71" rx="4.5" ry="3" fill="#22252e"/>`;
      ojos='';break;
    case 'croac':
      atras=`<circle cx="40" cy="36" r="14" fill="${c}"/><circle cx="80" cy="36" r="14" fill="${c}"/>`;
      ojos=ojosStd(20,36,9);boca=`<path d="M42 70 Q60 84 78 70" stroke="${ojo}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;break;
    case 'zorri':
      atras=`<path d="M28 50 L28 12 L54 34Z" fill="${c}"/><path d="M92 50 L92 12 L66 34Z" fill="${c}"/><path d="M32 40 L32 22 L45 34Z" fill="#3a2418"/><path d="M88 40 L88 22 L75 34Z" fill="#3a2418"/>`;
      extra=`<path d="M24 66 Q40 92 60 76 Q80 92 96 66 Q90 96 60 98 Q30 96 24 66Z" fill="${p.b}"/><ellipse cx="60" cy="72" rx="4" ry="3" fill="#2a1a12"/>`;break;
    case 'pingo':
      extra=`<path d="M30 70 Q30 40 60 42 Q90 40 90 70 Q90 102 60 102 Q30 102 30 70Z" fill="${p.b}"/>`+ojosStd(12,62,7.5)+`<path d="M53 72 L67 72 L60 80Z" fill="#ffa63b"/>`;
      ojos='';boca='';break;
    case 'pio':
      atras=`<path d="M56 34 Q54 18 60 14 Q62 24 66 18 Q68 28 64 34Z" fill="${osc}"/>`;
      boca=`<path d="M52 70 L68 70 L60 79Z" fill="#ff9a2e"/>`;break;
    case 'robi':
      atras=`<rect x="58" y="16" width="4" height="18" fill="#8d96a8"/><circle cx="60" cy="14" r="6" fill="#ff5d7a"/>`;
      extra=`<rect x="30" y="50" width="60" height="24" rx="12" fill="#1a2030"/><circle cx="47" cy="62" r="6" fill="#4ff0ff"/><circle cx="73" cy="62" r="6" fill="#4ff0ff"/><rect x="50" y="86" width="20" height="5" rx="2.5" fill="#8d96a8"/>`;
      ojos='';boca='';break;
    case 'zeta':
      atras=`<path d="M46 36 Q40 20 36 12" stroke="${osc}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M74 36 Q80 20 84 12" stroke="${osc}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="36" cy="11" r="6" fill="#ff7ad9"/><circle cx="84" cy="11" r="6" fill="#ff7ad9"/>`;
      ojos=ojosStd(14,60,10);break;
    case 'bu':
      base=`<path d="M22 70 Q22 32 60 32 Q98 32 98 70 L98 100 Q90 92 84 100 Q78 108 72 100 Q66 92 60 100 Q54 108 48 100 Q42 92 36 100 Q30 108 22 100Z" fill="url(#${k}g)"/>`;
      boca=`<ellipse cx="60" cy="76" rx="5" ry="6" fill="${ojo}"/>`;break;
    case 'dino':
      atras=`<path d="M44 34 L50 20 L56 32 L62 18 L68 32 L74 20 L78 36Z" fill="#ffcf4a"/>`;
      boca=`<path d="M48 74 Q60 82 72 74" stroke="${ojo}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M52 75 L54 79 L56 76" fill="#fff"/>`;break;
    case 'chispa':
      atras=`<path d="M34 42 Q26 22 38 16 Q36 30 46 36Z" fill="#fff4cc"/><path d="M86 42 Q94 22 82 16 Q84 30 74 36Z" fill="#fff4cc"/>`;
      boca=`<path d="M52 73 Q60 80 68 73" stroke="${ojo}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M55 74 L57 78 L59 75" fill="#fff"/>`;break;
    case 'mago':
      delante=`<path d="M28 44 Q60 50 92 44 Q78 40 72 34 L62 4 L48 34 Q40 40 28 44Z" fill="#3b2f8f"/><circle cx="62" cy="5" r="4" fill="#ffd43b"/><path d="M55 26 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#ffd43b"/>`;break;
    case 'pulpi':
      base=`<path d="M24 66 Q24 28 60 28 Q96 28 96 66 Q96 80 90 86 Q96 98 88 102 Q82 94 76 98 Q72 106 64 102 Q60 96 56 102 Q48 106 44 98 Q38 94 32 102 Q24 98 30 86 Q24 80 24 66Z" fill="url(#${k}g)"/>`;break;
    case 'nube':
      base=`<path d="M26 84 Q12 84 14 68 Q16 54 30 54 Q30 34 50 34 Q62 22 76 34 Q98 32 96 54 Q110 58 106 74 Q104 88 90 86 Q88 104 60 102 Q30 104 26 84Z" fill="url(#${k}g)"/>`;break;
  }
  const sinPies=p.id==='bu'||p.id==='pulpi'||p.id==='nube';
  const tam=opt.size?` width="${opt.size}" height="${opt.size}"`:'';
  return `<svg viewBox="0 0 120 120"${tam} xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="${k}g" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${cla}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${osc}"/></radialGradient></defs>`+
    `<ellipse cx="60" cy="112" rx="32" ry="5" fill="#000" opacity=".25"/>`+atras+(sinPies?'':pies+brazos)+base+(['bu','nube','pulpi','robi','pingo'].includes(p.id)?'':panza)+extra+ojos+boca+(p.id==='robi'?'':mejillas)+delante+`</svg>`;
}
window.PERSONAJES={lista:P,colores:COLORES,svg};
})();
