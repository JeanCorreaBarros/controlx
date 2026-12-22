// Portada en pixel art: paisaje de invierno, nieve y una TV con pantalla dividida
// donde 1, 2 y 3 amigos juegan cada uno con su móvil. Todo se dibuja en lienzos pequeños
// que el navegador agranda sin suavizar (image-rendering: pixelated).
(function(){
const R=Math.random;
// Semilla fija para que el paisaje sea siempre el mismo
let semilla=7; const azar=()=>{semilla=(semilla*16807)%2147483647;return (semilla-1)/2147483646};
const BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];

/* ---------- Paisaje ---------- */
function paisaje(c){
  const W=480,H=200; c.width=W; c.height=H; const x=c.getContext('2d');
  const px=(a,b,col)=>{x.fillStyle=col;x.fillRect(a,b,1,1)};
  const rect=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
  // Cielo en franjas con tramado
  const CIELO=['#0b1330','#101a40','#16234f','#1d2d63','#263978','#31468c','#3e55a0','#4d66b4','#5d76c4'];
  for(let y=0;y<H;y++){ const t=y/(H*0.78)*(CIELO.length-1), i=Math.min(CIELO.length-2,Math.floor(t)), f=t-i;
    for(let a=0;a<W;a++) px(a,y,f*16>BAYER[y&3][a&3]?CIELO[i+1]:CIELO[i]); }
  // Estrellas
  semilla=7;
  for(let i=0;i<120;i++){ const a=Math.floor(azar()*W), b=Math.floor(azar()*95), g=azar();
    px(a,b,g>.85?'#ffffff':g>.5?'#c9d6ff':'#7f93d6');
    if(g>.93){ px(a-1,b,'#7f93d6');px(a+1,b,'#7f93d6');px(a,b-1,'#7f93d6');px(a,b+1,'#7f93d6'); } }
  // Luna con halo tramado
  const LX=404,LY=38,LR=15;
  for(let y=LY-40;y<LY+40;y++)for(let a=LX-40;a<LX+40;a++){ const d=Math.hypot(a-LX,y-LY);
    if(d>LR&&d<LR+22){ const f=1-(d-LR)/22; if(f*f*16*0.6>BAYER[y&3][a&3]) px(a,y,'#33468f'); } }
  for(let y=-LR;y<=LR;y++)for(let a=-LR;a<=LR;a++){ const d=Math.hypot(a,y); if(d<=LR+.3) px(LX+a,LY+y,d>LR-1.4?'#f2e6bf':'#fff6dc'); }
  [[-5,-4,3],[4,3,2],[-2,6,2],[6,-6,1]].forEach(([a,b,r])=>{for(let y=-r;y<=r;y++)for(let k=-r;k<=r;k++)if(k*k+y*y<=r*r)px(LX+a+k,LY+b+y,'#eadcb0')});
  // Montañas: lejanas y cercanas
  function sierra(picos,col,sombra,nieve,base){
    for(let a=0;a<W;a++){
      let h=H; for(const [cx,cy,ancho] of picos){ const d=Math.abs(a-cx); h=Math.min(h,cy+d*(base/ancho)); }
      h=Math.round(h);
      for(let y=h;y<H;y++){
        const pico=picos.reduce((m,p)=>Math.abs(a-p[0])<Math.abs(a-m[0])?p:m);
        let col2=a>pico[0]?sombra:col;
        if(nieve&&y-h<5&&h<pico[1]+14+(a*7%5)) col2=a>pico[0]?'#b9c6ea':'#eef3fb';
        px(a,y,col2);
      }
    }
  }
  sierra([[40,108,80],[150,92,90],[260,104,84],[350,90,92],[455,102,80]],'#2a3f7c','#22346a',true,50);
  sierra([[-10,132,60],[95,124,66],[205,130,60],[300,122,70],[420,128,62],[500,124,60]],'#34508f','#2b447f',true,34);
  // Colinas nevadas
  for(let a=0;a<W;a++){ const h=Math.round(150+Math.sin(a/38)*5+Math.sin(a/17+1)*3);
    for(let y=h;y<H;y++) px(a,y,y-h<2?'#c3d0f0':'#a9bbe6'); }
  // Pinos
  function pino(cx,base,t){
    const capas=[[0,3],[t*.3,5],[t*.55,7],[t*.8,9]].map(([d,w],i)=>[Math.round(base-t+d),w+i*Math.round(t/10)]);
    for(const [y0,w] of capas){ const alto=Math.round(t*.42);
      for(let y=0;y<alto;y++){ const m=Math.round(w*(y+1)/alto);
        for(let a=-m;a<=m;a++){ let col=a>0?'#163f4c':'#1f5262'; if(y===alto-1||(y===alto-2&&Math.abs(a)>m-2)) col='#eef3fb'; if(y<2&&Math.abs(a)<2) col='#eef3fb'; px(cx+a,y0+y,col); } } }
    rect(cx-1,base,3,Math.round(t*.18),'#4a3226');
  }
  // Cabaña con ventanas encendidas y humo
  function cabana(a,b){
    for(let y=0;y<16;y++){ const m=Math.round(y*1.25); for(let k=-m;k<=m;k++) px(a+20+k,b-16+y,y<3||Math.abs(k)>m-2?'#eef3fb':'#7a3b3b'); }
    rect(a+2,b,36,22,'#5b3a2e'); rect(a+2,b,36,1,'#46291f');
    for(let y=0;y<22;y+=3) rect(a+2,b+y,36,1,'#4f3226');
    rect(a+8,b+6,7,6,'#ffd37a'); rect(a+25,b+6,7,6,'#ffd37a'); rect(a+11,b+6,1,6,'#c98a3a'); rect(a+28,b+6,1,6,'#c98a3a');
    rect(a+17,b+12,6,10,'#3a241b');
    rect(a+28,b-20,4,8,'#4a3226'); rect(a+27,b-21,6,2,'#eef3fb');
    [[0,-25],[2,-29],[-1,-33],[1,-38],[4,-42]].forEach(([k,y],i)=>rect(a+29+k,b+y,2+(i>2?1:0),2,i>2?'#8fa0cc':'#b4c0e2'));
    for(let y=0;y<10;y++)for(let k=-14;k<54;k++){ const d=Math.hypot((k-20)/2.2,y); if(d<12&&(12-d)*1.4>BAYER[y&3][k&3]+6) px(a+k,b+22+y,'#ffe9b0'); }
  }
  cabana(352,150);
  [[18,176,46],[52,184,34],[90,180,26],[300,176,22],[440,178,44],[470,186,34],[410,184,28]].forEach(([a,b,t])=>pino(a,b,t));
  // Nieve del frente
  for(let a=0;a<W;a++){ const h=Math.round(178+Math.sin(a/52+2)*4+Math.sin(a/19)*2);
    for(let y=h;y<H;y++) px(a,y,y-h<2?'#ffffff':(y-h<4&&(a+y)%3===0)?'#dce5f7':'#eef3fb'); }
}

/* ---------- Nieve en píxeles ---------- */
function nieve(c){
  const x=c.getContext('2d'), b=c.parentElement; let W,H,E; const f=[];
  const t=()=>{ E=Math.max(3,Math.round(b.clientWidth/480)); W=c.width=Math.ceil(b.clientWidth/E); H=c.height=Math.ceil(b.clientHeight/E); };
  t(); addEventListener('resize',t);
  for(let i=0;i<110;i++) f.push({x:R(),y:R(),g:R()<.25?2:1,v:R()*.0009+.0004,d:R()*6});
  let ant=0;
  (function paso(k){
    if(k-ant>40){ ant=k; x.clearRect(0,0,W,H);
      for(const p of f){ p.y+=p.v*2.4; if(p.y>1){p.y=0;p.x=R()}
        x.fillStyle=p.g>1?'#ffffff':'#dfe7ff'; x.globalAlpha=p.g>1?.95:.7;
        x.fillRect(Math.round((p.x+Math.sin(k/1800+p.d)*.01)*W),Math.round(p.y*H),p.g,p.g); }
      x.globalAlpha=1; }
    requestAnimationFrame(paso);
  })(0);
}

/* ---------- TV con pantalla dividida y móviles ---------- */
function escena(c){
  const W=240,H=178; c.width=W; c.height=H; const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  const rect=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(Math.round(a),Math.round(b),w,h)};
  const JUG=[
    {id:'zorri',col:'#ff8a3d',osc:'#c25a1c',cielo:'#ffcf9c'},
    {id:'pingo',col:'#4d8bff',osc:'#2a55b8',cielo:'#a9c8ff'},
    {id:'croac',col:'#4fd26a',osc:'#2b9442',cielo:'#b8f0b0'}];
  JUG.forEach((j,i)=>{ j.img=new Image(); if(window.PERSONAJES) j.img.src='data:image/svg+xml;utf8,'+encodeURIComponent(PERSONAJES.svg(j.id));
    j.pos=0; j.obj=0; j.izq=0; j.der=0; j.btn=0; j.tCambio=0; j.fase=i*7; j.bits=[]; j.cx=60+i*60; });
  const TV={x:24,y:4,w:192,h:110}, P={x:30,y:10,w:180,h:96};
  const CICLO=15000;
  function activos(t){ const s=t%CICLO; return s<3200?1:s<6800?2:3; }
  let antes=1, destello=0;
  function panel(i,n){ // rectángulo del jugador i cuando hay n jugadores
    const w=Math.floor((P.w-(n-1)*2)/n); return {x:P.x+i*(w+2),y:P.y,w:(i===n-1?P.w-i*(w+2):w),h:P.h};
  }
  function dibujarPanel(j,r,t){
    x.save(); x.beginPath(); x.rect(r.x,r.y,r.w,r.h); x.clip();
    const hz=r.y+Math.round(r.h*.38);
    rect(r.x,r.y,r.w,hz-r.y,j.cielo); rect(r.x,r.y+4,r.w,2,'#ffffff55');
    // montañitas
    for(let a=0;a<r.w;a++){ const h=Math.round(6+Math.abs(((a+j.fase*3)%24)-12)*.5); rect(r.x+a,hz-h,1,h,'#7d8fc4'); }
    rect(r.x,hz,r.w,r.y+r.h-hz,'#eef3fb');
    const curva=Math.sin(t/1400+j.fase)*.6;
    for(let y=hz;y<r.y+r.h;y++){
      const k=(y-hz)/(r.y+r.h-hz), ancho=2+k*r.w*.42, cx=r.x+r.w/2+curva*(1-k)*(1-k)*r.w*.35-j.pos*k*r.w*.18;
      const z=Math.floor(1/(k+.06)*3+t/90)%2;
      rect(cx-ancho,y,ancho*2,1,z?'#5a5f73':'#4c5064');
      rect(cx-ancho-1,y,2,1,z?'#e23b3b':'#ffffff'); rect(cx+ancho-1,y,2,1,z?'#e23b3b':'#ffffff');
      if(z&&k>.1) rect(cx,y,1,1,'#ffd43b');
    }
    // kart
    const kx=Math.round(r.x+r.w/2+j.pos*r.w*.22), ky=r.y+r.h-20, inc=j.izq?-1:j.der?1:0;
    rect(kx-9,ky+12,18,3,'#00000040');
    rect(kx-9,ky+9,4,4,'#1a1a22'); rect(kx+5,ky+9,4,4,'#1a1a22');
    rect(kx-7,ky+6,14,6,j.col); rect(kx-7,ky+11,14,1,j.osc); rect(kx-5,ky+6,10,1,'#ffffff66');
    if(j.img.complete&&j.img.naturalWidth) x.drawImage(j.img,kx-8+inc,ky-9,16,16);
    if(j.btn>0){ for(let s=0;s<3;s++) rect(kx-2+s*2-((t/40|0)%3),ky+13+s*2,2,2,s?'#ffd43b':'#ff8a3d'); }
    // etiqueta del jugador
    rect(r.x+3,r.y+3,13,7,'#00000088'); rect(r.x+4,r.y+4,3,5,j.col);
    x.fillStyle='#fff'; [[9,4],[9,5],[9,6],[9,7],[9,8],[10,4],[11,5],[10,6]].forEach(([a,b])=>x.fillRect(r.x+a,r.y+b,1,1)); // "P"
    rect(r.x+13,r.y+4,1,5,'#fff');
    x.restore();
  }
  function movil(j,activo,t){
    const mx=j.cx-15, my=150;
    // personaje sosteniendo el móvil
    if(j.img.complete&&j.img.naturalWidth){ x.globalAlpha=activo?1:.45; x.drawImage(j.img,j.cx-14,my-30,28,28); x.globalAlpha=1; }
    rect(mx-1,my-1,32,18,'#0d1018'); rect(mx,my,30,16,'#1b2130'); rect(mx+2,my+2,26,12,activo?'#2a3245':'#171b25');
    if(activo){
      // cruceta
      const c=j.izq?j.col:'#8a93a8', d=j.der?j.col:'#8a93a8';
      rect(mx+6,my+6,3,4,'#8a93a8'); rect(mx+3,my+7,3,2,c); rect(mx+9,my+7,3,2,d);
      // botones A / B
      rect(mx+20,my+5,3,3,j.btn>0?'#ffd43b':'#4fd26a'); rect(mx+23,my+8,3,3,'#e23b3b');
      rect(mx+2,my+2,26,1,j.col);
    } else { rect(mx+12,my+6,6,1,'#3a4258'); rect(mx+14,my+4,2,5,'#3a4258'); }
    rect(mx+12,my+16,6,1,'#00000055');
  }
  function paso(t){
    const n=activos(t);
    if(n!==antes){ if(n>antes){ destello=t; JUG[n-1].bits=[]; } antes=n; }
    // decide qué pulsa cada jugador
    JUG.forEach((j,i)=>{
      if(i>=n){ j.izq=j.der=0; j.btn=0; return; }
      if(t>j.tCambio){ const r=R(); j.obj=r<.33?-1:r<.66?1:0; j.tCambio=t+500+R()*900;
        if(R()<.3){ j.btn=1; setTimeout(()=>j.btn=0,350); j.bits.push({t,tipo:1}); } }
      j.izq=j.obj<j.pos-.1?1:0; j.der=j.obj>j.pos+.1?1:0;
      j.pos+=(j.obj-j.pos)*.06;
      if((j.izq||j.der)&&R()<.08) j.bits.push({t,tipo:0});
      j.bits=j.bits.filter(b=>t-b.t<700);
    });
    // fondo transparente
    x.clearRect(0,0,W,H);
    // TV
    rect(TV.x-2,TV.y-2,TV.w+4,TV.h+4,'#05070c'); rect(TV.x,TV.y,TV.w,TV.h,'#1a1f2e'); rect(TV.x,TV.y,TV.w,1,'#2c3447');
    rect(P.x-1,P.y-1,P.w+2,P.h+2,'#000');
    for(let i=0;i<n;i++) dibujarPanel(JUG[i],panel(i,n),t);
    for(let i=1;i<n;i++){ const r=panel(i,n); rect(r.x-2,P.y,2,P.h,'#05070d'); }
    if(t-destello<260){ x.globalAlpha=1-(t-destello)/260; rect(P.x,P.y,P.w,P.h,'#ffffff'); x.globalAlpha=1; }
    rect(TV.x+TV.w/2-12,TV.y+TV.h-3,24,1,'#2c3447'); rect(TV.x+TV.w-12,TV.y+TV.h-4,3,1,n?'#4fd26a':'#555');
    rect(110,TV.y+TV.h+2,20,8,'#151a26'); rect(92,TV.y+TV.h+10,56,3,'#1d2333');
    // señal de cada móvil a su parte de la pantalla
    JUG.forEach((j,i)=>{ if(i>=n) return; const r=panel(i,n), tx=r.x+r.w/2, ty=P.y+P.h+4;
      for(const b of j.bits){ const k=(t-b.t)/700, sx=j.cx, sy=148; const bx=sx+(tx-sx)*k, by=sy+(ty-sy)*k;
        rect(bx-1,by-1,b.tipo?3:2,b.tipo?3:2,b.tipo?'#ffd43b':j.col); } });
    JUG.forEach((j,i)=>movil(j,i<n,t));
    // aviso de que alguien se unió
    if(t-destello<1600&&n>1){ const j=JUG[n-1], y=118-Math.min(6,(t-destello)/80);
      rect(j.cx-11,y,22,9,'#ffffff'); rect(j.cx-2,y+9,4,2,'#ffffff');
      x.fillStyle=j.osc; // "+1"
      [[-6,4],[-5,4],[-4,4],[-5,3],[-5,5],[0,2],[1,2],[1,3],[1,4],[1,5],[1,6],[0,6],[2,6]].forEach(([a,b])=>x.fillRect(j.cx+a+1,y+b,1,1)); }
  }
  let ant=0;
  (function bucle(t){ if(t-ant>33){ ant=t; paso(t); } requestAnimationFrame(bucle); })(0);
}

const p=document.getElementById('bPaisaje'), n=document.getElementById('bNieve'), e=document.getElementById('bEscena');
if(p) paisaje(p); if(n) nieve(n); if(e) escena(e);
})();
