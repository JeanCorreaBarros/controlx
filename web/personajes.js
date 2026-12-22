// Personajes de ControlX: pixel art propio (16 × 16) dibujado en SVG, sin imágenes externas.
// Cada fila se escribe con 8 letras (mitad izquierda) y se refleja, o con 16 si no es simétrica.
(function(){
// Letras: . vacío · k contorno · a color · s sombra · b panza · w blanco · e ojo · h brillo · p mejilla · x y z r c extras
const BASE=[
  '........',
  '........',
  '........',
  '........',
  '..kkkkkk',
  '.kaaaaaa',
  'kaaaaaaa',
  'kaaheaaa',
  'kaaeeaaa',
  'kapaaaak',
  '.kaaaaaa',
  '..kkaaaa',
  '...kabbb',
  '..kaabbb',
  '...kabbb',
  '...kkkk.'
];
const P=[
  {id:'michi',n:'Michi',fondo:'#6d5bd0',col:{a:'#b9bfd6',s:'#8d93ad',b:'#eef0f8',p:'#ff9ab8'},
    filas:{1:'.k......',2:'.kk.....',3:'.kpk....',4:'.kpakkkk',5:'.kaaasas',
      12:'...kabbb',13:'..kaabbb'}},
  {id:'saltin',n:'Saltín',fondo:'#a66bd6',col:{a:'#f4f1fb',s:'#d6d0e8',b:'#ffffff',p:'#ff9ab8',x:'#ff8a3d',y:'#46c25a'},
    filas:{0:'..kk....',1:'.kapk...',2:'.kapk...',3:'.kapk...',4:'.kaakkkk',
      13:'..kaabbb'}},
  {id:'osito',n:'Osito',fondo:'#4f6fd9',col:{a:'#a8693c',s:'#7d4a27',b:'#e9c49a',p:'#ff9ab8',r:'#e23b3b'},
    filas:{2:'.kk.....',3:'kssk....',4:'kaakkkkk',9:'kapaabbk',10:'.kaabbbb',11:'..krrrrr',12:'...krrrb'}},
  {id:'panchi',n:'Panchi',fondo:'#2fae8a',col:{a:'#f7f7fa',s:'#d9dbe4',b:'#ffffff',z:'#25233a',p:'#ff9ab8',y:'#7bd35a'},
    filas:{2:'.kk.....',3:'kzzk....',4:'kzzkkkkk',7:'kazhezaa',8:'kazeezaa',12:'...kzzzb',13:'..kzzzbb',14:'...kzzbb'}},
  {id:'croac',n:'Croac',fondo:'#2c8f5a',col:{a:'#68d46a',s:'#41a64c',b:'#dff7c8',p:'#ff9ab8'},
    filas:{2:'.kkk....',3:'kwhek...',4:'kweekkkk',5:'kaaaaaaa',7:'kaaaaaaa',8:'kaaaaaaa',9:'kapaaaaa',10:'.kaaakkk'}},
  {id:'zorri',n:'Zorri',fondo:'#e08a2c',col:{a:'#ff8a3d',s:'#d9651f',b:'#fff4e6',z:'#2a1e2e',p:'#ff9ab8'},
    filas:{1:'.k......',2:'kzk.....',3:'kask....',4:'kaaakkkk',9:'kbpaaaak',10:'.kbbbbbb',11:'..kkbbbb'}},
  {id:'pingo',n:'Pingo',fondo:'#3c63c9',col:{a:'#2e3a6b',s:'#1f2850',b:'#ffffff',w:'#ffffff',y:'#ffb02e',r:'#e23b3b',p:'#ff9ab8'},
    filas:{4:'..kkkkkk',6:'kaabbbbb',7:'kabhsbbb',8:'kabeebbb',9:'kapbbbby',10:'.kabbbbb',11:'..krrrrr',12:'...karrb'}},
  {id:'pio',n:'Pío',fondo:'#e0a020',col:{a:'#ffd43b',s:'#e5b116',b:'#fff3b8',y:'#ff8a1f',p:'#ff9ab8'},
    filas:{2:'.......k',3:'......kk',9:'kapaaayy',10:'.kaaaaay'}},
  {id:'robi',n:'Robi',fondo:'#4b77c4',col:{a:'#b9c3d4',s:'#8b97ac',b:'#dbe2ec',z:'#16233b',c:'#41e1ff',r:'#ff4d5e'},
    filas:{0:'.......r',1:'.......k',2:'.......k',3:'..kkkkkk',4:'.kaaaaaa',5:'kazzzzzz',6:'kazzzzzz',7:'kazzczzz',8:'kazzczzz',
      9:'kazzzzzz',10:'kaaaaaaa',11:'.kkkaaaa',12:'...kabbr',13:'..kaabbb'}},
  {id:'zeta',n:'Zeta',fondo:'#7b4fd0',col:{a:'#8fe068',s:'#5fb543',b:'#dff8cf',x:'#9b6bff',p:'#ff9ab8'},
    filas:{2:'..k.....',3:'.kxk....',4:'.kxkkkkk',6:'kaaaakkk',7:'kaaakwww',8:'kaaakwwe',9:'kapakwwe',10:'.kaaaakk'}},
  {id:'bu',n:'Bú',fondo:'#6c74c9',col:{a:'#f6f7ff',s:'#d3d8f2',b:'#f6f7ff',p:'#ff9ab8'},
    filas:{3:'....kkkk',4:'..kkaaaa',11:'kaaaaaaa',12:'kaaaaaaa',13:'kaaaaaaa',14:'kaaaaaaa',15:'kk.kk.kk'}},
  {id:'dino',n:'Dino',fondo:'#8a4fd0',col:{a:'#9b6bff',s:'#7547d6',b:'#ffe0f4',y:'#ffb02e',p:'#ff9ab8'},
    filas:{1:'.......k',2:'......ky',3:'....k.ky',4:'..kkykkk'}},
  {id:'chispa',n:'Chispa',fondo:'#d0478a',col:{a:'#ff7ab8',s:'#e0519a',b:'#ffe1ef',y:'#fff1c2',p:'#ff4d8a'},
    filas:{1:'..k.....',2:'..kyk...',3:'..kyk...',4:'.kaakkkk'}},
  {id:'mago',n:'Mago',fondo:'#4a3fb8',col:{a:'#ffd6b3',s:'#e8b98f',b:'#5b49d6',x:'#5b49d6',y:'#ffd43b',w:'#ffffff',p:'#ff9ab8'},
    filas:{0:'.......k',1:'......kx',2:'.....kxx',3:'....kxxy',4:'kkkkkkkk',5:'.kaaaaaa',9:'kapwwwww',10:'.kwwwwww',11:'..kkwwww',12:'...kbbww'}},
  {id:'pulpi',n:'Pulpi',fondo:'#3fa0c9',col:{a:'#b77cff',s:'#8f55e0',b:'#e7d4ff',p:'#ff9ab8'},
    filas:{3:'....kkkk',4:'..kkaaaa',11:'.kaaaaaa',12:'kaakaaka',13:'kak.kak.',14:'.k..kak.',15:'.....k..'}},
  {id:'nube',n:'Nube',fondo:'#3c8fd9',col:{a:'#f2f8ff',s:'#c9dff5',b:'#f2f8ff',p:'#ff9ab8'},
    filas:{2:'....kkk.',3:'..kkaaak',4:'.kaaaaaa',11:'.kaaaaaa',12:'..kkkkkk',13:'........',14:'........',15:'........'}}
];
const COLORES=['#3b82f6','#ef4444','#22c55e','#eab308','#ec4899','#8b5cf6','#14b8a6','#f97316','#06b6d4','#84cc16','#f43f5e','#a855f7'];
const COMUN={k:'#1b1530',e:'#1b1530',h:'#ffffff',w:'#ffffff',p:'#ff9ab8'};

// Cuadrícula 16×16 de cada personaje (se calcula una vez)
const malla={};
function rejilla(p){
  if(malla[p.id]) return malla[p.id];
  const g=[];
  for(let y=0;y<16;y++){
    let f=(p.filas&&p.filas[y]!==undefined)?p.filas[y]:BASE[y];
    if(f.length===8) f=f+f.split('').reverse().join('');
    g.push(f.padEnd(16,'.').slice(0,16));
  }
  return malla[p.id]=g;
}

function svg(id,opt){
  opt=opt||{};
  const p=P.find(x=>x.id===id)||P[0];
  const col=Object.assign({},COMUN,p.col), g=rejilla(p);
  let r='';
  for(let y=0;y<16;y++){
    let x=0;
    while(x<16){
      const c=g[y][x];
      if(c==='.'||!col[c]){x++;continue}
      let n=1; while(x+n<16&&g[y][x+n]===c) n++;
      r+=`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${col[c]}"/>`;
      x+=n;
    }
  }
  const tam=opt.size?` width="${opt.size}" height="${opt.size}"`:'';
  return `<svg viewBox="-1 -1 18 18"${tam} xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">`+
    `<rect x="3" y="16.2" width="10" height="0.8" fill="#000" opacity=".22"/>`+r+`</svg>`;
}
window.PERSONAJES={lista:P,colores:COLORES,svg};
})();
