import{prefersReduced,openDlg as uiOpenDlg,wireDlg as uiWireDlg}from './ui-kit.js';
const c=document.getElementById('c');let g=c.getContext('2d');const mainCtx=g;
const W=960,H=600;
// small screens: the scene is shown zoomed and followed by a camera, so render it at a higher resolution
const MQ=matchMedia('(max-width:700px), (max-height:500px) and (orientation:landscape)');
// Quality levels: 0 full, 1 lite (30 fps, 0.75x resolution, no grain/glow sprites, half-rate sway, half the particles),
// 2 static (about 10 fps, no particle weather, no sway). Chosen from ?lite=0|1|2, a stored choice, hardware hints, or measured fps.
const BASE=MQ.matches&&devicePixelRatio>=2?1.5:1;
const QP=new URLSearchParams(location.search);
let stored=null;try{stored=localStorage.getItem('garden-quality');}catch(e){}
const FORCED=['0','1','2'].includes(QP.get('lite'))?+QP.get('lite'):['0','1','2'].includes(stored)?+stored:null;
const HINT=(navigator.hardwareConcurrency||8)<=2||(navigator.deviceMemory||8)<=2||matchMedia('(prefers-reduced-data: reduce)').matches;
let LV=FORCED!==null?FORCED:HINT?1:0,AUTO=FORCED===null,PM=[1,.5,0][LV],KRES=LV?Math.min(BASE,.75):BASE;
function setRes(k){KRES=k;c.width=W*k;c.height=H*k;g.scale(k,k);}
if(KRES!==1)setRes(KRES);
c.dataset.lv=LV;
const SEASONS={
 spring:{grass:'#8dc670',patch:'#7db863',patch2:'#a1d483',frame:['#1f4a33','#2b5e3c','#356b45'],leaf:['#5aa85f','#7cc576','#4a9455'],flowers:['#f58aa8','#fff2a8','#ffffff','#b79af0','#ff7a5c'],tint:'rgba(255,240,200,.06)',path:'#eadcb4',edge:'#c4b384',water:'#8cc9d8',pot:['#e8754a','#4f6fb8','#f0b93e','#2f9aa0','#d9577a'],glow:'rgba(255,248,200,.28)'},
 summer:{grass:'#74bc5a',patch:'#66ae4f',patch2:'#8ccd6b',frame:['#173d2b','#22513a','#2c6244'],leaf:['#46a653','#5fbd62','#38904a'],flowers:['#ffd54a','#ff6a55','#b58cf0','#ffffff','#ff9fb5'],tint:'rgba(255,214,110,.10)',path:'#f0dda6',edge:'#c9b278',water:'#6cc4e6',pot:['#e8754a','#4f6fb8','#f0b93e','#2f9aa0','#d9577a'],glow:'rgba(255,244,170,.34)'},
 autumn:{grass:'#a3b058',patch:'#92a24d',patch2:'#b8c568',frame:['#4a2630','#6e3028','#8d3f22'],leaf:['#d9442f','#f08a2e','#f2c23e'],flowers:['#d9442f','#f08a2e','#8f3b7a','#f2c23e'],tint:'rgba(255,160,70,.05)',path:'#ecd9ae',edge:'#b9a06c',water:'#7fb0c2',pot:['#c9572f','#4f6fb8','#e8b13e','#2f9aa0','#a8437a'],glow:'rgba(255,215,150,.18)'},
 winter:{grass:'#e9f0f6',patch:'#d9e5ef',patch2:'#f6fafd',frame:['#1c3b36','#27504a','#31605a'],leaf:['#4d7e68','#5f917a','#42705c'],flowers:[],tint:'rgba(140,170,255,.08)',path:'#d6dfe9',edge:'#b3c0d0',water:'#cfe6f2',pot:['#c9573f','#4f6fb8','#e8b13e','#2f9aa0','#d9577a'],glow:'rgba(220,235,255,.30)'},
};
SEASONS.spring.tuft='#5fa84a';SEASONS.summer.tuft='#4a9a3c';SEASONS.autumn.tuft='#8f8a3a';SEASONS.winter.tuft='#b8a86a';
// Vividness: every hex colour is boosted at fill time (canvas setters + gradient stops), so the
// palettes and the hard-coded drawing colours get the same treatment. rgba/rgb strings are untouched.
const VIVID=.5; // 0 = original colours; .5 = +50% HSL saturation
(()=>{const cache=new Map(),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
  function boost(h){let o=cache.get(h);if(o)return o;
    const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let l=(mx+mn)/2;
    // keep whites, snow and neutral greys as they are
    const k=VIVID*sm(.05,.16,d)*(1-sm(.84,.95,l));
    if(!(k>0))o=h;else{
      let s=d/(1-Math.abs(2*l-1)),hh=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;
      s=Math.min(1,s*(1+k));if(l>.3&&l<.8)l=Math.min(.85,l+.035*k/VIVID);
      const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(hh%2-1)),m=l-c/2,[R,G,B]=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(hh)%6];
      o='#'+[R,G,B].map(v=>Math.max(0,Math.min(255,Math.round((v+m)*255))).toString(16).padStart(2,'0')).join('');}
    cache.set(h,o);return o;}
  const isHex=v=>typeof v==='string'&&v.length===7&&v[0]==='#';
  const P=CanvasRenderingContext2D.prototype;
  for(const key of['fillStyle','strokeStyle']){const d=Object.getOwnPropertyDescriptor(P,key);Object.defineProperty(P,key,{get:d.get,set(v){d.set.call(this,isHex(v)?boost(v):v);}});}
  const stop=CanvasGradient.prototype.addColorStop;CanvasGradient.prototype.addColorStop=function(o,c){return stop.call(this,o,isHex(c)?boost(c):c);};
})();
let season='spring',weather='none',T=0;
const Q=new URLSearchParams(location.search);

// ---------- helpers ----------
function hex(c){return[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));}
function mix(a,b,t){const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
const dk=(c,t=.28)=>mix(c,'#1d2a2e',t), lt=(c,t=.3)=>mix(c,'#fffbe8',t);
function F(fn,col,edge=true,lw=2){g.beginPath();fn();g.fillStyle=col;g.fill();if(edge){g.strokeStyle=dk(col,.3);g.lineWidth=lw;g.lineJoin='round';g.stroke();}}
const ell=(x,y,rx,ry,col,edge=false,rot=0)=>F(()=>g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,7),col,edge);
const circ=(x,y,r,col,edge=false)=>ell(x,y,r,r,col,edge);
const rr=(x,y,w,h,r,col,edge=true)=>F(()=>g.roundRect(x,y,w,h,r),col,edge);
const shadow=(x,y,rx,ry)=>ell(x,y,rx,ry,'rgba(20,45,35,.22)');
function line(x1,y1,x2,y2,col,w){g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.stroke();}
function rng(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647;}
const snow=()=>season==='winter';
let TS=0; // time for the swaying animations: half rate in lite, frozen in static
const sway=(x,a=1)=>LV>1?0:Math.sin(TS/55+x*.045)*a;
// ---- snow that follows the shape underneath ----
// fn(dx,dy) must ADD a sub-path of the shape shifted by (dx,dy). Snow = shape minus the same shape pushed down, i.e. a cap hugging the top contour.
function snowTop(fn,t=5){
  g.save();g.beginPath();fn(0,0);g.clip();
  g.beginPath();g.rect(-5000,-5000,10000,10000);fn(0,t+2.5);g.fillStyle='#bcd3ea';g.fill('evenodd');
  g.beginPath();g.rect(-5000,-5000,10000,10000);fn(0,t);g.fillStyle='#ffffff';g.fill('evenodd');
  g.restore();
}
const shEll=(x,y,rx,ry)=>(dx,dy)=>{g.moveTo(x+rx+dx,y+dy);g.ellipse(x+dx,y+dy,rx,ry,0,0,7);};
const shRR=(x,y,w,h,r)=>(dx,dy)=>{g.roundRect(x+dx,y+dy,w,h,r);};
function blobPath(x,y,rx,ry,r,n=14){const p=[];for(let i=0;i<n;i++){const a=i/n*6.283,k=.72+r()*.4;p.push([x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k]);}
  g.moveTo((p[0][0]+p[n-1][0])/2,(p[0][1]+p[n-1][1])/2);for(let i=0;i<n;i++){const q=p[(i+1)%n];g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+q[0])/2,(p[i][1]+q[1])/2);}g.closePath();}
const MEMO=new Map();
const memo=(k,f)=>{let v=MEMO.get(k);if(!v)MEMO.set(k,v=f());return v;};
// unit outline of a lumpy blob; tuft adds a bump on every other point for leafy scalloped edges
function blobPts(r,n=11,lo=.85,hi=1.15,tuft=0){const p=[],o=r()*6.283;for(let i=0;i<n;i++){const a=o+(i+(r()-.5)*.5)/n*6.283,k=lo+r()*(hi-lo)+(i%2?tuft:0);p.push([Math.cos(a)*k,Math.sin(a)*k]);}return p;}
function addBlob(P,x,y,rx,ry,rot=0){const n=P.length,c=Math.cos(rot),s=Math.sin(rot),X=[],Y=[];for(let i=0;i<n;i++){const u=P[i][0]*rx,v=P[i][1]*ry;X.push(x+u*c-v*s);Y.push(y+u*s+v*c);}
  g.moveTo((X[0]+X[n-1])/2,(Y[0]+Y[n-1])/2);for(let i=0;i<n;i++){const j=(i+1)%n;g.quadraticCurveTo(X[i],Y[i],(X[i]+X[j])/2,(Y[i]+Y[j])/2);}g.closePath();}
const blob=(P,x,y,rx,ry,col,rot=0)=>F(()=>addBlob(P,x,y,rx,ry,rot),col,false);
const shBlob=(P,x,y,rx,ry,rot=0)=>(dx,dy)=>addBlob(P,x+dx,y+dy,rx,ry,rot);
// pointed leaf from (x,y) growing at angle (rad from straight up)
function leaf(x,y,len,wid,ang,col,sn){g.save();g.translate(x,y);g.rotate(ang);F(()=>{g.moveTo(0,0);g.quadraticCurveTo(wid,-len*.55,0,-len);g.quadraticCurveTo(-wid,-len*.55,0,0);},col,false);
  F(()=>{g.moveTo(0,0);g.quadraticCurveTo(wid*.9,-len*.55,0,-len);g.quadraticCurveTo(wid*.1,-len*.5,0,0);},lt(col,.18),false);line(0,-2,0,-len*.85,dk(col,.2),1.3);
  if(sn)snowTop((ox,oy)=>{const lx=oy*Math.sin(ang),ly=oy*Math.cos(ang);g.moveTo(lx,ly);g.quadraticCurveTo(wid+lx,-len*.55+ly,lx,-len+ly);g.quadraticCurveTo(-wid+lx,-len*.55+ly,lx,ly);},Math.max(2.5,wid*.6));
  g.restore();}

// ---------- layout ----------
// Paths are hand-placed wobbly curves (smoothed with a Catmull-Rom spline), not straight lines.
function smooth(p,step=7){
  const q=[p[0],...p,p[p.length-1]],out=[];
  for(let i=1;i<q.length-2;i++){const p0=q[i-1],p1=q[i],p2=q[i+1],p3=q[i+2];
    const n=Math.max(4,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
    for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;
      out.push([0,1].map(a=>.5*((2*p1[a])+(-p0[a]+p2[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t2+(-p0[a]+3*p1[a]-3*p2[a]+p3[a])*t3)));}}
  out.push(p[p.length-1]);return out;}
const EDGES={
  'A>M':[[480,560],[472,535],[485,512],[480,495]],
  'M>B':[[480,495],[466,462],[488,425],[472,388],[480,350]],
  'M>H':[[480,495],[512,483],[546,503],[585,495]],
  'B>C':[[480,350],[438,339],[394,358],[348,344],[298,356],[250,350]],
  'C>D':[[250,350],[261,315],[242,280],[258,245],[246,218],[250,196]],
  'C>E':[[250,350],[237,385],[258,420],[244,452],[250,470]],
  'B>F':[[480,350],[526,361],[570,342],[620,358],[664,345],[700,350]],
  'F>G':[[700,350],[712,385],[692,420],[706,450],[700,468]],
  'B>I':[[480,350],[493,320],[470,290],[488,255],[480,215]]
};
const STUBS=[[[480,596],[478,578],[480,560]],[[250,196],[252,186],[250,178]],[[700,468],[722,477],[742,466]]];
const POLY={};for(const k in EDGES)POLY[k]=smooth(EDGES[k]);
const STUBPOLY=STUBS.map(s=>smooth(s));
const SEGS=[];[...Object.values(POLY),...STUBPOLY].forEach(pl=>{for(let i=0;i<pl.length-1;i++)SEGS.push([pl[i][0],pl[i][1],pl[i+1][0],pl[i+1][1]]);});
function dPath(x,y){let m=1e9;for(const[a,b,c2,d]of SEGS){const dx=c2-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));m=Math.min(m,Math.hypot(x-a-dx*t,y-b-dy*t));}return m;}
const CLEAR=[[250,185,100],[182,215,62],[132,232,52],[210,470,125],[345,455,60],[765,472,92],[768,372,118],[590,495,45],[480,175,125],[480,350,55],[630,290,48],[428,528,32],[534,530,32]];
const MELT=[],LPILE=[];
function free(x,y,pad=0){if(x<72||x>888||y<128||y>548)return false;if(dPath(x,y)<30+pad)return false;if(season==='spring')for(const[a,b,r]of MELT)if(Math.hypot((x-a)*.8,(y-b)*1.3)<r+pad)return false;if(season==='autumn')for(const o of LPILE)if(o.s===0&&Math.hypot((x-o.x)*.8,(y-o.y)*1.3)<o.rx+pad)return false;for(const[a,b,r]of CLEAR)if(Math.hypot(x-a,y-b)<r+pad)return false;return true;}

// ---------- grain ----------
const grain=(()=>{const n=document.createElement('canvas');n.width=n.height=256;const x=n.getContext('2d'),d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}x.putImageData(d,0,0);return n;})();

// ---------- ground (cached) ----------
const cache={};
// winter: snow settles into the path gaps, drifts pile up with blue shadows, dry grass pokes through
function winterGround(S){
  const r=rng(55);
  for(let i=0;i<110;i++){const x=40+r()*880,y=90+r()*480,d=dPath(x,y);if(d>12&&d<40){const sd=Math.round(r()*999);
    g.fillStyle='#c3d6ea';g.beginPath();blobPath(x,y+2,10+r()*14,5+r()*6,rng(sd));g.fill();g.fillStyle='#fff';g.beginPath();blobPath(x,y,10+r()*14,5+r()*6,rng(sd));g.fill();}}
  let n=0,p=0;while(p<16&&n++<600){const x=60+r()*840,y=110+r()*450;if(!free(x,y,24))continue;const rx=34+r()*46,ry=9+r()*9,sd=Math.round(r()*999);
    g.fillStyle='#bfd3e8';g.beginPath();blobPath(x,y+5,rx,ry,rng(sd));g.fill();g.fillStyle='#fff';g.beginPath();blobPath(x,y,rx*.97,ry*.9,rng(sd));g.fill();
    g.fillStyle='rgba(255,255,255,.9)';for(let j=0;j<5;j++)ell(x+(r()-.5)*rx*1.6,y-ry*.2+(r()-.5)*ry,2,1.4,'#fff');
    // a few dry grass blades sticking out of the drift
    for(let j=0;j<3;j++){const gx=x+(r()-.5)*rx*1.2,gy=y+ry*.3;g.strokeStyle=S.tuft;g.lineWidth=2;g.lineCap='round';[-3,0,3].forEach(o=>{g.beginPath();g.moveTo(gx+o,gy);g.lineTo(gx+o*2.2,gy-7-r()*5);g.stroke();});}
    p++;}
}
// spring: half-melted patches of old snow (generated and drawn by the scenery section)
function springMelt(S){sceneryBakeSpring(S);}
function buildGround(S){
  const oc=document.createElement('canvas');oc.width=W*KRES;oc.height=H*KRES;g=oc.getContext('2d');g.scale(KRES,KRES);
  g.fillStyle=S.grass;g.fillRect(0,0,W,H);
  const r=rng(11);
  for(let i=0;i<70;i++){const x=r()*W,y=60+r()*540,rx=40+r()*110,ry=16+r()*40;g.fillStyle=i%2?S.patch:S.patch2;g.globalAlpha=.55;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();}
  g.globalAlpha=1;
  // brush dabs
  const rd=rng(4);for(let i=0;i<500;i++){const x=rd()*W,y=70+rd()*530;g.strokeStyle=rd()>.5?dk(S.grass,.12):lt(S.grass,.12);g.lineWidth=2+rd()*2;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+4+rd()*7,y-3-rd()*5);g.stroke();}
  // flagstone paths
  const rs=rng(8);
  const stone=(x,y)=>{const w=26+rs()*14,h=18+rs()*10,a=(rs()-.5)*.5;const col=mix(S.path,rs()>.5?'#ffffff':S.edge,rs()*.35);
    g.save();g.translate(x,y);g.rotate(a);g.fillStyle=S.edge;g.beginPath();g.roundRect(-w/2+1,-h/2+3,w,h,8);g.fill();g.fillStyle=col;g.beginPath();g.roundRect(-w/2,-h/2,w,h,8);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.roundRect(-w/2+3,-h/2+2,w*.5,h*.3,4);g.fill();if(season==='winter')snowTop(shRR(-w/2,-h/2,w,h,8),h*.6);g.restore();};
  // fill path area with a base then stones
  const solid=[...Object.entries(POLY).filter(e=>e[0]!=='B>I').map(e=>e[1]),...STUBPOLY];
  // soft, uneven path bed: overlapping blobs whose width wanders along the way
  const bed=(col,base)=>{g.fillStyle=col;solid.forEach((pl,pi)=>pl.forEach((p,i)=>{g.beginPath();g.arc(p[0],p[1],base+Math.sin(i*.45+pi*2)*2.8+(rs()-.5)*2.4,0,7);g.fill();}));};
  bed(S.edge,24.5);bed(mix(S.edge,S.grass,.35),19);
  // flagstones along each path, slightly irregular and off-centre
  solid.forEach(pl=>{let acc=0,next=0;for(let i=0;i<pl.length-1;i++){const a=pl[i],b=pl[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;const nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;
    while(next<=acc+L){const t=(next-acc)/L,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
      [-1,1].forEach(sd=>{const w=9+rs()*7;stone(x+nx*sd*w+(rs()-.5)*8,y+ny*sd*w+(rs()-.5)*8);});
      if(rs()<.12)stone(x+nx*(rs()-.5)*8,y+ny*(rs()-.5)*8);
      next+=29+rs()*12;}
    acc+=L;}});
  // stray pebbles beside the path
  for(let i=0;i<60;i++){const x=40+rs()*880,y=100+rs()*470,d=dPath(x,y);if(d>25&&d<44)ell(x,y,2+rs()*3,1.5+rs()*2,S.edge,false);}
  // wandering stepping stones to the shed
  {const pl=POLY['B>I'];let acc=0,next=36,k=0;for(let i=0;i<pl.length-1;i++){const a=pl[i],b=pl[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;while(next<=acc+L){const t=(next-acc)/L;stone(a[0]+(b[0]-a[0])*t+(k%2?10:-10)+(rs()-.5)*7,a[1]+(b[1]-a[1])*t+(rs()-.5)*5);k++;next+=29+rs()*6;}acc+=L;}}
  fence(S,true);
  if(season==='winter')winterGround(S);
  if(season==='spring')springMelt(S);
  if(season==='autumn')leafBake(S);
  const o=oc;g=mainCtx;return o;
}

// ---------- plant library ----------
function agave(x,y,s,col){const k=sway(x,.04);shadow(x,y+2,18*s,5*s);for(let i=-3;i<=3;i++)leaf(x,y,(30-Math.abs(i)*3)*s,6*s,i*.32+k,i%2?col:lt(col,.12),snow());}
function bigleaf(x,y,s,col){const k=sway(x,.05);shadow(x,y+2,16*s,5*s);[-.7,-.25,.25,.7].forEach((a,i)=>leaf(x,y,(34+i%2*10)*s,13*s,a+k,i%2?col:lt(col,.15),snow()));}
function lavender(x,y,s,col){shadow(x,y+2,12*s,4*s);const r=rng(Math.round(x*5+y*3)+9);for(let i=-1;i<=1;i++){const k=sway(x+i,.06),bx=x+i*8*s;g.beginPath();g.moveTo(bx,y);g.quadraticCurveTo(bx+k*30+i*4,y-24*s,bx+i*6+k*40,y-50*s);g.strokeStyle='#4f8f4a';g.lineWidth=2;g.stroke();for(let j=0;j<7;j++){const f=1-j*.05;ell(bx+i*6*j/6+k*40*j/6+(r()-.5)*3.4*s,y-22*s-j*4.6*s+(r()-.5)*2*s,(2.5+r()*1.7)*s*f,(3.6+r()*2.4)*s*f,j%2?col:lt(col,.2),false,(r()-.5)*1);}}leaf(x-6*s,y,16*s,4*s,-.9,'#5aa85f');leaf(x+6*s,y,16*s,4*s,.9,'#5aa85f');}
function hydrangea(x,y,s,col){const k=sway(x,.6);shadow(x,y+3,22*s,6*s);[-1,0,1].forEach(i=>leaf(x+i*8*s,y,22*s,10*s,i*.9,'#4a9455'));
  const H=memo('h'+x+','+y+col,()=>{const q=rng(Math.round(x*7+y)),ph=q()*6.28,ph2=q()*6.28,tint=['#6f8fe8','#e78ad0'],f=[];for(let i=0;i<26;i++){const a=i*2.3999+(q()-.5)*.7,R=18*(1+.2*Math.sin(a*2+ph)+.13*Math.sin(a*3+ph2)),d=Math.sqrt((i+.3+q()*.6)/26)*R,m=i%4;f.push({u:Math.cos(a)*d,v:Math.sin(a)*d*.82,rx:3.6+q()*3.4,ry:3.2+q()*2.6,rot:q()*3,P:blobPts(q,7,.8,1.15,.1),c:m===0?lt(col,.32):m===1?mix(col,tint[i>>2&1],.2):m===2?dk(col,.1):col});}f.sort((a,b)=>a.v-b.v);return{f,tilt:(q()-.5)*.5,ox:(q()-.5)*4,oy:(q()-.5)*3};});
  const ct=Math.cos(H.tilt),st=Math.sin(H.tilt);H.f.forEach(o=>blob(o.P,x+k+(H.ox+o.u*ct-o.v*st)*s,y-30*s+(H.oy+o.u*st+o.v*ct)*s,o.rx*s,o.ry*s,o.c,o.rot));}
function tulip(x,y,s,col){const k=sway(x,2),q=Math.round(x*3+y*7),tl=((q%11)/11-.5)*.35,wd=.9+(Math.round(x+y*5)%7)/7*.25;line(x,y,x+k,y-26*s,'#4f9f45',2.5);leaf(x,y,20*s,5*s,-.5,'#5aa85f');leaf(x,y,18*s,4*s,.5,'#4a9455');
  g.save();g.translate(x+k,y-27*s);g.rotate(tl);g.scale(s*wd,s);
  F(()=>{g.moveTo(-6,0);g.bezierCurveTo(-10,-6,-8.5,-14,-4.5,-18);g.bezierCurveTo(-3.5,-11,-2,-5,1,0);g.closePath();},dk(col,.14),false);
  F(()=>{g.moveTo(6,0);g.bezierCurveTo(10.5,-7,8,-13,5,-16.5);g.bezierCurveTo(3.5,-10,2.5,-5,-1,0);g.closePath();},dk(col,.08),false);
  F(()=>{g.moveTo(-5,0);g.bezierCurveTo(-7.5,-8,-3,-14,.5,-19);g.bezierCurveTo(3.5,-14,7,-8,5,0);g.quadraticCurveTo(0,3,-5,0);g.closePath();},col,false);
  F(()=>{g.moveTo(-2.5,-1);g.bezierCurveTo(-4,-7,-2,-11,0,-14);g.bezierCurveTo(-.5,-9,-.5,-5,-1,-1);g.closePath();},lt(col,.3),false);g.restore();}
function poppy(x,y,s,col){const k=sway(x,2);line(x,y,x+k,y-30*s,'#4f9f45',2.5);
  const D=memo('p'+x+','+y+col,()=>{const q=rng(Math.round(x*5+y*11)+3),pet=[];for(let i=0;i<5;i++)pet.push({a:i/5*6.283+(q()-.5)*.7,d:3+q()*1.3,rx:4.8+q()*2.2,ry:4+q()*1.9,rot:q()*6,P:blobPts(q,10,.82,1.1,.16)});
    const dots=[];for(let i=0;i<6;i++)dots.push([i/6*6.283+q()*.6,4+q()*1.2]);return{pet,dots,ox:(q()-.5)*3,oy:(q()-.5)*2.4,sq:.82+q()*.16,tilt:(q()-.5)*.6,cP:blobPts(q,7,.8,1.15)};});
  const hx=x+k+D.ox*s,hy=y-34*s+D.oy*s,pos=(o,m=1)=>[hx+Math.cos(o.a+D.tilt)*o.d*s*m,hy+Math.sin(o.a+D.tilt)*o.d*s*D.sq*m];
  D.pet.forEach(o=>{const[px,py]=pos(o);blob(o.P,px,py,o.rx*s,o.ry*s,dk(col,.14),o.rot);});
  D.pet.forEach(o=>{const[px,py]=pos(o,.85);blob(o.P,px,py-.6*s,o.rx*s*.86,o.ry*s*.84,col,o.rot+.4);});
  D.pet.forEach((o,i)=>{if(i%2===0){const[px,py]=pos(o,.7);blob(o.P,px-s,py-1.4*s,o.rx*s*.42,o.ry*s*.34,lt(col,.28),o.rot);}});
  blob(D.cP,hx,hy,3.1*s,2.7*s,'#2b2230',D.tilt);D.dots.forEach(([a,d])=>circ(hx+Math.cos(a)*d*s,hy+Math.sin(a)*d*s*D.sq,.9*s,'#2b2230'));}
function sunflower(x,y,s){const k=sway(x,2);line(x,y,x+k,y-60*s,'#4f9f45',4);leaf(x+1,y-20*s,22*s,6*s,1.15,'#5fb552');leaf(x,y-34*s,17*s,5*s,-1.1,'#5fb552');
  const D=memo('sf'+x+','+y,()=>{const q=rng(Math.round(x*3+y*13)+5),pet=[];for(let i=0;i<17;i++)pet.push({a:i/17*6.283+(q()-.5)*.24,L:8+q()*4,w:2+q()*1.4,r0:9+q()*2,bend:(q()-.5)*.8,row:i%2});
    const dots=[];for(let j=0;j<16;j++){const d=Math.sqrt((j+.6)/16)*7.4;dots.push([j*2.399,d,j%3]);}return{pet,dots,ox:(q()-.5)*3,oy:(q()-.5)*2,tilt:(q()-.5)*.7,sq:.88+q()*.1,dP:blobPts(q,11,.9,1.08)};});
  const hx=x+k+D.ox*s,hy=y-64*s+D.oy*s,U=a=>[Math.cos(a+D.tilt),Math.sin(a+D.tilt)*D.sq];
  [1,0].forEach(row=>D.pet.forEach(o=>{if(o.row!==row)return;const[ux,uy]=U(o.a),nx=-uy,ny=ux,m=(o.r0+o.L*.5)*s,bx=hx+ux*o.r0*s,by=hy+uy*o.r0*s,tx=hx+ux*(o.r0+o.L)*s+nx*o.bend*o.L*s*.4,ty=hy+uy*(o.r0+o.L)*s+ny*o.bend*o.L*s*.4,mx=hx+ux*m,my=hy+uy*m;
    F(()=>{g.moveTo(bx,by);g.quadraticCurveTo(mx+nx*o.w*2*s,my+ny*o.w*2*s,tx,ty);g.quadraticCurveTo(mx-nx*o.w*2*s,my-ny*o.w*2*s,bx,by);},row?'#f7c02e':'#ffd54a',false);}));
  blob(D.dP,hx,hy,10.4*s,9.6*s,'#7a4a24',D.tilt);blob(D.dP,hx+.3*s,hy,7.2*s,6.6*s,'#5e3818',D.tilt+.5);
  D.dots.forEach(([a,d,c])=>circ(hx+Math.cos(a)*d*s,hy+Math.sin(a)*d*s*.92,.95*s,c?'#c79a4a':'#2f1c0c'));}
function shrub(x,y,s,S){shadow(x+4,y+3,30*s,8*s);const r=rng(Math.round(x+y*3));
  const D=memo('s'+x+','+y,()=>{const q=rng(Math.round(x*3+y*5)+17),sd=q()<.5?-1:1;return[[sd*21,-5,11],[-sd*8,-28,10],[-14,-12,17],[14,-12,17],[0,-20,19],[-4,-8,16]].map(([dx,dy,rd])=>({dx:dx+(q()-.5)*6,dy:dy+(q()-.5)*5,rx:rd*(.98+q()*.2),ry:rd*(.8+q()*.18),rot:(q()-.5)*.6,P:blobPts(q,14,.85,1.08,.16)}));});
  D.forEach((b,i)=>{const cx=x+b.dx*s,cy=y+b.dy*s;blob(b.P,cx,cy,b.rx*s,b.ry*s,S.leaf[i%3],b.rot);if(snow())snowTop(shBlob(b.P,cx,cy,b.rx*s,b.ry*s,b.rot),6*s);});
  for(let i=0;i<(snow()?0:10);i++)ell(x+(r()-.5)*40*s,y-8*s-r()*26*s,5*s,2.6*s,r()>.5?lt(S.leaf[0],.25):dk(S.leaf[2],.15),false,r()*3);
  if(season==='spring')for(let i=0;i<6;i++)ell(x+(r()-.5)*40*s,y-8*s-r()*28*s,2.4+r()*1.8,2+r()*1.2,'#f7b6cf',false,r()*3);
  if(season==='autumn')for(let i=0;i<5;i++)ell(x+(r()-.5)*40*s,y-8*s-r()*28*s,2.4+r()*1.6,2.2+r()*1.2,'#cf5a30',false,r()*3);}
function grass(x,y,s){const col='#c9b46a';for(let i=-3;i<=3;i++){const k=sway(x+i,.12);g.beginPath();g.moveTo(x+i*3,y);g.quadraticCurveTo(x+i*5+k*14,y-18*s,x+i*8+k*26,y-34*s-Math.abs(i)*3);g.strokeStyle=col;g.lineWidth=2;g.stroke();}}
function mush(x,y,s){[[0,0,1],[12,4,.7]].forEach(([dx,dy,m])=>{rr(x+dx-3*m*s,y+dy-9*m*s,6*m*s,10*m*s,2,'#fbf3dc',false);ell(x+dx,y+dy-10*m*s,10*m*s,7*m*s,'#d9573f');circ(x+dx-3*m*s,y+dy-12*m*s,1.6*m*s,'#fff');});}
function pumpFace(x,y,s,col){
  y+=2.5*s;s*=1.25;
  [-1,1].forEach(k=>F(()=>{g.moveTo(x+k*8*s,y-10.5*s);g.lineTo(x+k*2.6*s,y-10.5*s);g.lineTo(x+k*5.3*s,y-16*s);g.closePath();},col,false));
  F(()=>{g.moveTo(x-9*s,y-8*s);g.lineTo(x-6*s,y-4.4*s);g.lineTo(x-3.4*s,y-6.4*s);g.lineTo(x,y-3.8*s);g.lineTo(x+3.4*s,y-6.4*s);g.lineTo(x+6*s,y-4.4*s);g.lineTo(x+9*s,y-8*s);g.quadraticCurveTo(x,y-10.5*s,x-9*s,y-8*s);g.closePath();},col,false);
}
function pumpkin(x,y,s=1,P=null){
  const pe=P?(NOW-P.t0)/1000:9,pop=pe<.5?Math.exp(-pe*8)*Math.sin(pe*30)*(REDUCED?.3:1.9):0;
  if(pop){g.save();g.translate(x,y);g.scale(1+.1*pop,1-.14*pop);g.translate(-x,-y);}
  shadow(x,y+2,17*s,5*s);ell(x-6*s,y-9*s,10*s,10*s,'#e8892f');ell(x+6*s,y-9*s,10*s,10*s,'#e8892f');ell(x,y-9*s,9*s,11*s,'#f09a3e');
  if(P&&P.f>.01){const col='#2a1004',a=g.globalAlpha;g.globalAlpha=a*P.f;
    pumpFace(x,y,s,col);g.globalAlpha=a;}
  rr(x-2*s,y-24*s,4*s,6*s,1,'#6a8a3a',false);
  if(pop)g.restore();
}
function pot(x,y,w,h,col,kind=0){shadow(x,y+2,w*1.1,5);F(()=>{g.moveTo(x-w*.6,y);g.quadraticCurveTo(x-w*1.1,y-h*.5,x-w*.7,y-h);g.lineTo(x+w*.7,y-h);g.quadraticCurveTo(x+w*1.1,y-h*.5,x+w*.6,y);g.closePath();},col,true);ell(x,y-h,w*.7,4.5,dk(col,.45));rr(x-w*.78,y-h-3,w*1.56,6,3,lt(col,.1),true);
  g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(x-w*.35,y-h*.5,3,h*.28,0,0,7);g.fill();
  if(kind===1){for(let i=-2;i<=2;i++)circ(x+i*w*.28,y-h*.45,2.2,lt(col,.5));}if(kind===2){line(x-w*.9,y-h*.4,x+w*.9,y-h*.4,lt(col,.45),3);line(x-w*.8,y-h*.7,x+w*.8,y-h*.7,dk(col,.2),3);}}
function potPlant(x,y,w,h,col,kind,S,type){pot(x,y,w,h,col,kind);const py=y-h;if(type===0)agave(x,py+2,w/16,S.leaf[1]);else if(type===1)bigleaf(x,py+2,w/17,S.leaf[2]);else if(type===2)lavender(x,py+2,w/15,'#8c6bd8');else if(S.flowers.length){[-8,0,8].forEach((dx,i)=>poppy(x+dx*w/14,py+2,w/18,S.flowers[(i+type)%S.flowers.length]));}else agave(x,py+2,w/16,S.leaf[0]);}

// cloudberry: low plant, crinkled leaves, one big amber-orange berry made of little drupes
function cloudberry(x,y,s){
  const k=sway(x,1.2);shadow(x,y+2,20*s,5*s);
  // big, rounded, bright green leaves with veins and a slightly scalloped edge
  const bigLeaf=(dx,ang,L,col)=>{g.save();g.translate(x+dx*s,y);g.rotate(ang+k*.03);
    F(()=>{g.moveTo(0,0);g.bezierCurveTo(-L*.62,-L*.2,-L*.7,-L*.78,-L*.2,-L*.98);g.bezierCurveTo(-L*.08,-L*1.04,L*.12,-L*1.04,L*.22,-L*.96);g.bezierCurveTo(L*.72,-L*.74,L*.62,-L*.18,0,0);},col,false);
    F(()=>{g.moveTo(0,0);g.bezierCurveTo(-L*.5,-L*.18,-L*.55,-L*.7,-L*.2,-L*.9);g.bezierCurveTo(-L*.02,-L*.6,-L*.05,-L*.3,0,0);},lt(col,.2),false);
    line(0,-2,0,-L*.9,dk(col,.2),1.4);[.3,.5,.7].forEach(t=>{line(0,-L*t,-L*.28,-L*(t+.14),dk(col,.15),1);line(0,-L*t,L*.28,-L*(t+.14),dk(col,.15),1);});g.restore();};
  bigLeaf(-12,-.9,30*s,'#4f9f50');bigLeaf(13,.85,28*s,'#5fb05a');bigLeaf(-2,-.1,26*s,'#6bbf63');
  // berry on a stem: ring of plump peach-orange drupes with glossy highlights and green sepals
  const berry=(bx,by,r)=>{
    [-1,0,1].forEach(d=>ell(bx+d*r*.7,by+r*.1,r*.55,r*.28,'#7fb35a',false,d*.7));
    [[-.55,.2],[.55,.2],[0,.35],[-.8,-.35],[.8,-.35],[-.28,-.5],[.28,-.5],[0,-.85],[-.55,-.85],[.55,-.85]].forEach(([dx,dy],i)=>{const cx=bx+dx*r,cy=by+dy*r,rd=r*.48,gr=g.createRadialGradient(cx-rd*.3,cy-rd*.35,rd*.1,cx,cy,rd);gr.addColorStop(0,'#ffd6a0');gr.addColorStop(.55,i%2?'#f7a05a':'#f48c4a');gr.addColorStop(1,'#e2603a');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,rd,0,7);g.fill();ell(cx-rd*.3,cy-rd*.4,rd*.32,rd*.18,'rgba(255,250,235,.85)',false,-.6);});
  };
  // 1–3 berries per plant, on branching stems at different heights (like a little branch of berries)
  const r=rng(Math.round(x*13+y*7)),n=1+Math.floor(r()*3.2);
  const spots=[[4,-36,10],[-14,-26,9],[20,-20,8.5]];
  for(let i=0;i<n;i++){const[dx,dy,rad]=spots[i],sx=(i===1?-5:i===2?7:2)*s;
    g.beginPath();g.moveTo(x+sx,y-3*s);g.quadraticCurveTo(x+sx+dx*.2*s,y+dy*.6*s,x+dx*s+k,y+(dy+8)*s);g.strokeStyle='#7a6a3a';g.lineWidth=2;g.stroke();
    berry(x+dx*s+k,y+dy*s,rad*s);}
}
// strawberry: low plant, trifoliate leaves, white flower, plump red berries with seeds
function strawberry(x,y,s){
  const k=sway(x,1);shadow(x,y+2,22*s,5*s);
  const tri=(dx,ang,L)=>[-.6,0,.6].forEach((a,i)=>leaf(x+dx*s,y,L*s*(i===1?1.15:.95),L*.34*s,ang+a*.75+k*.03,i===1?'#4aa24f':i?'#5db85a':'#56ad55'));
  tri(-13,-.6,22);tri(13,.6,22);tri(0,0,21);
  const fx=x-6*s+k,fy=y-24*s;line(x-3*s,y-2*s,fx,fy+2,'#5a8a3a',1.6);
  for(let i=0;i<5;i++){const a=i*1.256+(i%2?.12:-.1);ell(fx+Math.cos(a)*3.8*s,fy+Math.sin(a)*3.8*s,3.5*s,2.5*s,'#fff',false,a);}circ(fx,fy,1.9*s,'#f2cc5a');
  const r=rng(Math.round(x*11+y)),n=2+Math.floor(r()*3);
  const sp=[[12,-14],[-18,-8],[20,-3],[3,-5]];
  for(let i=0;i<n;i++){const[dx,dy]=sp[i],bx=x+dx*s+k*.5,by=y+dy*s,rd=(i===0?7.6:6.6)*s;
    g.beginPath();g.moveTo(x+dx*.3*s,y-3*s);g.quadraticCurveTo(bx-2,by-12*s,bx,by-rd*.7);g.strokeStyle='#5a8a3a';g.lineWidth=1.6;g.stroke();
    F(()=>{g.moveTo(bx,by+rd*1.15);g.bezierCurveTo(bx-rd*1.35,by+rd*.15,bx-rd*1.1,by-rd*.95,bx,by-rd*.55);g.bezierCurveTo(bx+rd*1.1,by-rd*.95,bx+rd*1.35,by+rd*.15,bx,by+rd*1.15);},'#dc2f3c',false);
    ell(bx+rd*.35,by+rd*.45,rd*.5,rd*.45,'rgba(150,20,40,.35)');ell(bx-rd*.45,by-rd*.25,rd*.3,rd*.5,'rgba(255,205,200,.75)',false,.5);
    [[-.4,-.1],[.35,-.15],[0,.2],[-.5,.45],[.45,.4],[0,.7],[0,-.35]].forEach(([ox,oy])=>ell(bx+ox*rd,by+oy*rd,.7*s+.3,1.1*s+.3,'#f6e08a'));
    [-1.1,-.4,.4,1.1].forEach(a=>leaf(bx,by-rd*.55,rd*.85,rd*.3,a,'#5db85a'));}
}
// blueberry: twiggy bush with reddish-olive leaves and dusty blue berries
function blueberry(x,y,s){
  const k=sway(x,.04);shadow(x,y+3,26*s,7*s);
  const lc=['#b88a44','#c9673f','#8f8f48','#d09a4a'];
  const twig=(a,len)=>{const ex=x+Math.sin(a+k)*len*s,ey=y-Math.cos(a)*len*s;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(a)*len*.3*s,y-len*.7*s,ex,ey);g.strokeStyle='#6a4a35';g.lineWidth=2;g.stroke();return[ex,ey];};
  [[-.8,34],[-.35,46],[.1,52],[.5,44],[.9,32]].forEach(([a,len],i)=>{
    const[ex,ey]=twig(a,len);
    for(let j=0;j<4;j++){const t=.4+j*.2,lx=x+(ex-x)*t,ly=y+(ey-y)*t;leaf(lx,ly,15*s,5.5*s,(j%2?1:-1)*(1.0+j*.08)+a*.5,lc[(i+j)%4]);}
    leaf(ex,ey,14*s,5*s,a*.6,lc[(i+1)%4]);
    const r=rng(i*31+Math.round(x));for(let j=0;j<3;j++){const t=.5+r()*.45,bx=x+(ex-x)*t+(r()-.5)*10*s,by=y+(ey-y)*t+4*s+r()*6*s;ell(bx,by,(4.7+r()*1.1)*s,(4.5+r()*.9)*s,j%2?'#5a62c4':'#6f78d4',false,r()*3);circ(bx-1.6*s,by-1.8*s,1.6*s,'rgba(255,255,255,.55)');circ(bx+1*s,by+1.5*s,1.3*s,'#2a2f6a');}
  });
}
// Plants are drawn into small cached sprites that are refreshed every few frames (their sway moves well under a pixel
// in that time), and skipped when outside the camera view on small screens.
let spriteGen=0,visRect=null;
function plantSprite(px,py,dr,SW=140,SH=130,ax=70,ay=110){
  const id=Math.round(px*7+py),ox0=px-ax,oy0=py-ay;let cv=null,cx=null,last=0,gen=-1,k=1,ox=0,oy=0;
  return(force)=>{
    if(visRect&&(ox0+SW<visRect[0]||ox0>visRect[2]||oy0+SH<visRect[1]||oy0>visRect[3]))return;
    const every=dr.hot?1:LV?6:4;
    if(!cv||gen!==spriteGen||k!==KRES){k=KRES;gen=spriteGen;cv=document.createElement('canvas');cv.width=Math.ceil(SW*k);cv.height=Math.ceil(SH*k);cx=cv.getContext('2d');ox=Math.floor(ox0*k)/k;oy=Math.floor(oy0*k)/k;last=T-every-(id%every);}
    if(force||T-last>=every){last=T;const sg=g;g=cx;cx.setTransform(k,0,0,k,-ox*k,-oy*k);cx.clearRect(ox,oy,SW+2,SH+2);dr();g=sg;}
    g.drawImage(cv,ox,oy,cv.width/k,cv.height/k);
  };
}
const PL=[]; // plant list per season
function populate(S){
  PL.length=0;ixDrop('pump');PUMPS.length=0;pollClear();if(season==='autumn')SP.forEach(addPump);const r=rng(77);
  const bed={spring:['tulip','tulip','lav','big','poppy'],summer:['straw','straw','poppy','lav','straw'],autumn:['cloud','blue','cloud','blue','poppy'],winter:['shrub','agave','shrub','big','agave']}[season];
  const one={spring:['tulip','tulip','tulip','lav','hyd','agave','big','shrub'],summer:['sun','lav','lav','hyd','hyd','poppy','poppy','straw','straw','straw','agave','shrub'],autumn:['poppy','poppy','cloud','cloud','cloud','blue','blue','blue','agave','mush'],winter:['shrub','shrub','shrub','agave','grass','big']}[season];
  const hy=['#8c6bd8','#b79af0','#d977b5','#6b8ae0'];
  const big=k=>k==='blue'||k==='hyd'||k==='shrub'||k==='sun',bry=k=>k==='cloud'||k==='blue'||k==='straw',dd=k=>bry(k)?42:big(k)?34:30;
  const placed=[[590,122,70,0],[72,392,60,0],[95,525,60,0],[872,285,60,0],[72,332,64,0],[95,465,64,0],[872,225,64,0],[345,520,64,0],[590,440,56,0]].map(([x,y,d])=>({x,y,d,g:0}));
  if(season==='autumn')SP.forEach(p=>placed.push({x:p.x,y:p.y,d:44,g:0}));
  const ok=(x,y,k,gp)=>{if(!free(x,y,12))return false;
    if((Math.hypot((x-510)/150,(y-500)/75)<1||(x>680&&y<310))&&r()<.85)return false;
    const d0=dd(k);
    return !placed.some(q=>Math.hypot(q.x-x,(q.y-y)*1.2)<(gp&&q.g===gp?(bry(k)||big(k)?30:22):Math.max(d0,q.d)));};
  const add=(k,px,py,s,fl,gp)=>{
    placed.push({x:px,y:py,d:dd(k),g:gp});
    const dr={tulip:()=>tulip(px,py,s,fl),lav:()=>lavender(px,py,s,hy[Math.floor(px)%4]),hyd:()=>hydrangea(px,py,s,hy[Math.floor(px)%4]),agave:()=>agave(px,py,s*1.1,season==='autumn'?'#4f8a78':S.leaf[1]),big:()=>bigleaf(px,py,s,S.leaf[Math.floor(px)%3]),shrub:()=>shrub(px,py,s,S),sun:()=>sunflower(px,py,s),poppy:()=>poppy(px,py,s,fl),grass:()=>grass(px,py,s),mush:()=>mush(px,py,s),cloud:()=>cloudberry(px,py,s*.62),straw:()=>strawberry(px,py,s*.72),blue:()=>blueberry(px,py,s*.9)}[k];
    const spr=plantSprite(px,py,pollWrap(k,px,py,s,dr));PL.push([py,spr]);};
  const sc=()=>.85+r()*.6,flo=()=>S.flowers.length?S.flowers[Math.floor(r()*S.flowers.length)]:'#fff';
  // a few "beds" of 2-3 of one kind, the rest are loose singles
  let n=0,gid=0;
  for(let b=0;b<5;b++){const k=bed[b],m=2+(r()<.45?1:0),fl=flo(),s=sc();gid++;
    let cx=0,cy=0,t=0;while(t++<80){cx=60+r()*840;cy=120+r()*440;if(ok(cx,cy,k,0))break;}if(t>80)continue;
    add(k,cx,cy,s,fl,gid);
    for(let i=1,tr=0;i<m&&tr<40;tr++){const px=cx+(r()-.5)*84,py=cy+(r()-.5)*30;if(ok(px,py,k,gid)){add(k,px,py,s*(.9+r()*.2),fl,gid);i++;}}}
  while(PL.length<64&&n++<4000){const x=48+r()*864,y=100+r()*470,k=one[Math.floor(r()*one.length)];if(!ok(x,y,k,0))continue;
    add(k,x,y,sc(),flo(),0);}
}

// ---------- trees ----------
function tree(x,y,s,S,k=0){
  const sw=sway(x,3)*s;shadow(x+12*s,y+3,48*s,12*s);
  F(()=>{g.moveTo(x-9*s,y+4);g.quadraticCurveTo(x-6*s,y-30*s,x-10*s,y-60*s);g.lineTo(x+10*s,y-60*s);g.quadraticCurveTo(x+6*s,y-30*s,x+9*s,y+4);},'#8a6244',false);ell(x-3*s,y-34*s,2*s,26*s,'rgba(255,255,255,.14)');
  const D=memo('t'+season+k+','+x+','+y,()=>{const q=rng(Math.round(x*7+y*13)+k*131),side=q()<.5?-1:1,lf=S.leaf;
    const main=[[0,-96,36],[-30,-70,30],[30,-72,31],[0,-64,30],[-16,-112,24],[18,-110,24]].map(([dx,dy,rd],i)=>{const f=dx*side>0?1.12:dx*side<0?.88:1;return{dx:dx+(q()-.5)*9+side*3,dy:dy+(q()-.5)*9,rx:rd*f*(.95+q()*.2),ry:rd*f*(.82+q()*.2),rot:(q()-.5)*.7,P:blobPts(q,13,.9,1.18),lo:lt(lf[i%3],.28),hi:dk(lf[i%3],.22)};}).sort((a,b)=>b.dy-a.dy);
    const bumps=[];for(let i=0;i<12;i++){const a=(i+q()*.8)/12*6.283,up=Math.sin(a)<0,f=.84+q()*.2+(Math.cos(a)*side>0?.1:-.03),c=lf[Math.floor(q()*3)],rd=(7+q()*8)*(Math.cos(a)*side>0?1.15:.95);
      bumps.push({dx:Math.cos(a)*40*f,dy:-86+Math.sin(a)*37*f,rx:rd*1.1,ry:rd*.9,rot:q()*3,up,P:blobPts(q,9,.85,1.15,.12),col:up?lt(c,.16):dk(c,.18)});}
    const under=[];for(let i=0;i<5;i++)under.push({dx:-34+i*15+(q()-.5)*10+side*4,dy:-44+q()*8,rx:12+q()*7,ry:7+q()*4,P:blobPts(q,9,.85,1.15,.1),col:dk(lf[2],.38)});
    const hl=main.filter((m,i)=>i!==3).map(m=>({dx:m.dx-m.rx*.28,dy:m.dy-m.ry*.34,rx:m.rx*(.4+q()*.2),ry:m.ry*(.3+q()*.15),rot:m.rot,P:blobPts(q,9,.85,1.15,.1),col:lt(lf[1],.3)}));
    return{main,bumps,under,hl};});
  D.main.forEach((m,i)=>{const cx=x+m.dx*s+sw*(1+i*.15),cy=y+m.dy*s,R=Math.max(m.rx,m.ry)*s,gr=g.createRadialGradient(cx-R*.3,cy-R*.35,R*.1,cx,cy,R);gr.addColorStop(0,m.lo);gr.addColorStop(1,m.hi);g.fillStyle=gr;g.beginPath();addBlob(m.P,cx,cy,m.rx*s,m.ry*s,m.rot);g.fill();if(snow())snowTop(shBlob(m.P,cx,cy,m.rx*s,m.ry*s,m.rot),9*s);});
  D.bumps.forEach(b=>{const cx=x+b.dx*s+sw*1.5,cy=y+b.dy*s;blob(b.P,cx,cy,b.rx*s,b.ry*s,b.col,b.rot);if(snow()&&b.up)snowTop(shBlob(b.P,cx,cy,b.rx*s,b.ry*s,b.rot),5*s);});
  g.globalAlpha=.55;D.under.forEach(b=>blob(b.P,x+b.dx*s+sw*1.2,y+b.dy*s,b.rx*s,b.ry*s,b.col));g.globalAlpha=1;
  if(!snow()){g.globalAlpha=.4;D.hl.forEach(b=>blob(b.P,x+b.dx*s+sw*1.4,y+b.dy*s,b.rx*s,b.ry*s,b.col,b.rot));g.globalAlpha=1;}
  const r=rng(k*13+5);for(let i=0;i<(snow()?0:26);i++){const a=r()*6.28,d=r()*46*s;ell(x+Math.cos(a)*d+sw,y-84*s+Math.sin(a)*d*.8,6*s,3*s,r()>.5?lt(S.leaf[1],.3):dk(S.leaf[0],.2),false,r()*3);}
  if(season==='spring')for(let i=0;i<22;i++){const a=r()*6.28,d=r()*46*s;ell(x+Math.cos(a)*d+sw,y-84*s+Math.sin(a)*d*.8,2.8+r()*1.6,2.3+r()*1.2,'#f7b6cf',false,r()*3);}
  if(season==='summer')for(let i=0;i<5;i++)ell(x+(r()-.5)*70*s+sw,y-80*s+(r()-.3)*40*s,4.6+r()*.8,4+r()*.8,'#ff6b5e',false,r()*3);
}

const TREESP={};
function cachedTree(x,y,s,S,k){const id=season+k;squirrelBehind(k,x,y);const a=shakeAng(k,x,y,s);if(a!==null){g.save();g.translate(x,y);g.rotate(a);g.translate(-x,-y);tree(x,y,s,S,k);g.restore();return;}return(TREESP[id]||(TREESP[id]=plantSprite(x,y,()=>tree(x,y,s,S,k),210,210,105,185)))();}

// ---------- landmarks ----------
function mailbox(x,y,S){
  shadow(x,y+3,28,7);
  if(snow()){ell(x,y,37,10.5,'#bcd3ea');ell(x,y-2,36,9.5,'#fff');ell(x-8,y-4,9,3,'#f4f9fd');
    [[-22,3],[24,2]].forEach(([dx,d])=>[-3,0,3].forEach(o=>line(x+dx+o,y-1,x+dx+o*2.2,y-9-d,S.tuft,1.8)));}
  else{ell(x,y-2,36,10,'#7a5a3e');if(S.flowers.length)[-22,-9,9,22].forEach((dx,i)=>tulip(x+dx,y-2,.55,S.flowers[i%S.flowers.length]));}
  rr(x-4,y-58,8,60,3,'#8a6244');
  // vine
  g.beginPath();g.moveTo(x,y-4);g.bezierCurveTo(x-10,y-20,x+8,y-34,x-2,y-50);g.strokeStyle=snow()?'#8a7048':'#4f9f45';g.lineWidth=2;g.stroke();if(!snow())[-8,6,-4].forEach((dx,i)=>leaf(x+dx*.3,y-14-i*14,9,4,(i-1)*1.2,'#6bbf63'));
  [[-10,-2,-.22,'#fffbea'],[4,-5,.18,'#f7e1b0'],[14,-1,.35,'#e6f4ff']].forEach(([dx,dy,a,col])=>{g.save();g.translate(x+dx,y-84+dy);g.rotate(a);rr(-9,-18,18,26,2,col);line(-5,-10,5,-10,'#9aa6c9',1.5);line(-5,-5,3,-5,'#9aa6c9',1.5);g.restore();});
  rr(x-27,y-88,54,36,[18,18,5,5],'#4f86c6');rr(x-22,y-84,14,24,[9,3,3,3],'rgba(255,255,255,.3)',false);rr(x-12,y-68,24,6,3,'#2f5a94',false);
  const fl=Math.sin(T/30)*2;rr(x+27,y-94+fl,5,36,2,'#8a6244',false);rr(x+32,y-94+fl,20,11,2,'#e85d4a',false);
  if(snow())snowTop(shRR(x-27,y-88,54,36,[18,18,5,5]),7);
}
function stump(x,y,S){
  shadow(x,y+5,56,14);
  ell(x,y-2,42,18,'#9a6e48');rr(x-42,y-26,84,24,[8,8,18,18],'#9a6e48',false);ell(x,y-26,42,17,'#d6aa76');ell(x,y-26,30,11,'#c99a62');ell(x,y-26,18,6,'#d6aa76');ell(x,y-26,8,3,'#c99a62');
  g.save();g.translate(x-6,y-36);g.rotate(-.08);rr(-27,-14,54,32,3,'#fbf3dc');rr(-27,-14,6,32,2,'#e85d4a',false);line(0,-14,0,18,'#c9bfa4',1.5);
  for(let i=0;i<4;i++){line(-17,-6+i*6,-4,-6+i*6,'#9aa6c9',1.5);}for(let i=0;i<5;i++)circ(8+i*2.5,-4+((i*7)%11),.9,'#3b2a28');ell(12,10,5,3,'#f7b6cf');g.restore();
  rr(x+24,y-48,13,13,3,'#fff');g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x+38,y-42,4.5,-1.5,1.5);g.stroke();
  for(let i=0;i<2;i++){g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();g.moveTo(x+29+i*5,y-52);g.bezierCurveTo(x+25+i*5,y-60-Math.sin(T/20+i)*2,x+35+i*5,y-64,x+29+i*5,y-72);g.stroke();}
  [[-54,3],[52,7]].forEach(([dx,dy],i)=>{[-.6,0,.6].forEach(a=>leaf(x+dx,y+dy,14,5,a,'#8ad66e'));});
  rr(x+62,y-76,6,78,2,'#5d4a3a',false);rr(x+55,y-96,20,22,5,'#fff3b0');rr(x+55,y-96,20,5,2,'#5d4a3a',false);g.fillStyle=`rgba(255,235,150,${.2+.06*Math.sin(T/15)})`;g.beginPath();g.arc(x+65,y-85,30,0,7);g.fill();
  rr(x-124,y-22,58,10,3,'#b8864f');rr(x-124,y-42,58,8,3,'#b8864f');rr(x-120,y-12,6,16,2,'#8a6244',false);rr(x-76,y-12,6,16,2,'#8a6244',false);
  if(snow()){snowTop(shRR(x-124,y-22,58,10,3),4);snowTop(shRR(x-124,y-42,58,8,3),4);snowTop(shRR(x+55,y-96,20,22,5),5);}
}
function cat(x,y){const b=Math.sin(T/40)*1.2;shadow(x,y+2,19,5);ell(x,y-9+b,18,10-b*.3,'#f0a860');circ(x+15,y-8,9,'#f0a860');F(()=>{g.moveTo(x+9,y-14);g.lineTo(x+10,y-23);g.lineTo(x+15,y-16);},'#f0a860',false);F(()=>{g.moveTo(x+16,y-16);g.lineTo(x+20,y-23);g.lineTo(x+21,y-12);},'#f0a860',false);line(x-15,y-8,x-26,y-16+Math.sin(T/25)*3,'#f0a860',5);line(x+12,y-8,x+14,y-8,'#3b2a28',1.5);line(x+16,y-8,x+19,y-8,'#3b2a28',1.5);ell(x-4,y-12,5,3,'#e08a3c');}
function easel(x,y,S){
  // (no easel any more: just the little paint table)
  shadow(x,y+3,44,8);
  const tx=x-36;rr(tx-4,y-34,72,8,3,'#b8864f');rr(tx,y-26,6,28,2,'#8a6244',false);rr(tx+56,y-26,6,28,2,'#8a6244',false);
  ell(tx+18,y-40,19,7,'#fffdf3');[['#e85d4a',-9],['#f2cc5a',-1],['#5ab0e0',7],['#8bd17a',14]].forEach(([col,dx])=>circ(tx+18+dx,y-41,3,col));
  rr(tx+44,y-58,16,24,4,'#d9f0f7');rr(tx+45,y-48,14,14,3,'#8fd0e8',false);[[-4,'#7a5233'],[1,'#e85d4a'],[6,'#5ab0e0']].forEach(([dx,col])=>line(tx+52+dx,y-58,tx+49+dx*1.5,y-78,col,3));
  [[-48,16],[54,-96+90]].forEach(()=>{});
}
function clothesline(S){
  const x1=655,x2=880,y0=326,lb=clBounce();
  for(const x of[x1,x2]){shadow(x,y0+72,12,4);rr(x-5,y0-6,10,78,3,'#8a6244',false);circ(x,y0-8,6,'#b8864f');}
  g.beginPath();g.moveTo(x1,y0);g.quadraticCurveTo((x1+x2)/2,y0+24+lb,x2,y0);g.strokeStyle='#efe6d0';g.lineWidth=3;g.stroke();
  const washes=[['#f4a6a0','#fbd5a0','#ffe9c8'],['#a6d6e8','#d8f0c8','#bfe3f2'],['#c9b3f0','#f7d0e4','#e8ddff'],['#f2d27a','#e8a07a','#fbe6b0'],['#9bd6b8','#a6d6e8','#d5f0e0']];
  washes.forEach((w,i)=>{const t=(i+.5)/washes.length,px=x1+(x2-x1)*t,py=y0+(24+lb)*2*t*(1-t)+1;
    g.save();g.translate(px,py);g.rotate(sway(i*9,.08)+clSwing(i));rr(-18,2,36,46,2,'#fffdf3');g.fillStyle=w[2];g.fillRect(-15,5,30,40);g.globalAlpha=.8;ell(-3,17,13,9,w[0]);ell(5,32,14,10,w[1]);g.globalAlpha=1;rr(-9,-3,5,10,1,'#e8705a',false);rr(4,-3,5,10,1,'#e8705a',false);g.restore();
    if(weather==='none'||weather==='sun'){const dy=(T*0.6+i*17)%40;if(dy<24)circ(px+Math.sin(i)*8,py+48+dy,1.7,'rgba(143,208,232,'+(1-dy/24)+')');}});
  clSock();
}
// ceramics glasshouse
function gardenLamp(x,y){
  ell(x,y+1,6,2.2,'rgba(40,30,40,.2)');
  rr(x-3.5,y-3,7,3,1.5,'#3f4452',false);rr(x-1.2,y-50,2.4,48,1.2,'#4a5060',false);
  rr(x-8,y-53,16,2.6,1.3,'#4a5060',false);
  rr(x-6,y-68,12,16,3,'rgba(236,244,236,.82)',false);circ(x,y-60,2.2,'rgba(255,238,190,.9)');
  rr(x-6.6,y-69.5,13.2,2.4,1.2,'#4a5060',false);
  F(()=>{g.moveTo(x-7,y-70);g.lineTo(x,y-77);g.lineTo(x+7,y-70);g.closePath();},'#4a5060',false);
  if(snow())ell(x,y-76,6,2.4,'#fff');
}
function glasshouse(x,y,S){
  const w=170,h=84,gc='#2f6a52',gd='#1f4a3a';
  shadow(x+8,y+6,w*.62,14);
  // interior
  rr(x-w/2,y-h,w,h,2,'#5b7d62',false);rr(x-w/2,y-h,w,h,2,'#3d5a46',false);
  // inner shelves and pots
  [y-h+34,y-h+68].forEach(sy=>rr(x-w/2+6,sy,w-12,5,2,'#a77b4a',false));
  const ip=(px,py,pw,ph,col)=>{F(()=>{g.moveTo(px-pw*.6,py);g.quadraticCurveTo(px-pw*1.1,py-ph*.5,px-pw*.7,py-ph);g.lineTo(px+pw*.7,py-ph);g.quadraticCurveTo(px+pw*1.1,py-ph*.5,px+pw*.6,py);g.closePath();},col,false);};
  [[-58,'#5a8fb8',16,12],[-36,'#e0a07a',13,15],[-14,'#c9573f',11,18],[10,'#f2d27a',13,12],[36,'#8fb89a',12,15],[58,'#b58cf0',13,13]].forEach(([dx,col,ph,pw])=>ip(x+dx,y-h+34,pw,ph,col));
  [[-52,'#e8705a'],[-20,'#f2d27a'],[16,'#5a8fb8'],[50,'#c9573f']].forEach(([dx,col])=>{ip(x+dx,y-h+68,10,13,col);});
  bigleaf(x-w/2+26,y-8,.9,S.leaf[0]);agave(x+w/2-30,y-6,1,S.leaf[1]);
  // roof (pitched, glass)
  F(()=>{g.moveTo(x-w/2-8,y-h);g.lineTo(x,y-h-58);g.lineTo(x+w/2+8,y-h);g.closePath();},'rgba(205,238,232,.55)',false);
  F(()=>{g.moveTo(x-w/2-8,y-h);g.lineTo(x,y-h-58);g.lineTo(x+w/2+8,y-h);},null,false);
  g.strokeStyle=gc;g.lineWidth=4;g.beginPath();g.moveTo(x-w/2-8,y-h);g.lineTo(x,y-h-58);g.lineTo(x+w/2+8,y-h);g.stroke();
  g.lineWidth=2;for(let i=1;i<5;i++){const t=i/5;line(x-w/2-8+(w/2+8)*t,y-h-58*t,x-w/2-8+(w/2+8)*t,y-h,gc,2);line(x+w/2+8-(w/2+8)*t,y-h-58*t,x+w/2+8-(w/2+8)*t,y-h,gc,2);}
  circ(x,y-h-62,4,gc);line(x,y-h-66,x,y-h-76,gc,2);
  if(snow())F(()=>{g.moveTo(x-w/2-10,y-h+2);g.lineTo(x,y-h-60);g.lineTo(x+w/2+10,y-h+2);g.lineTo(x+w/2-4,y-h+2);g.lineTo(x,y-h-44);g.lineTo(x-w/2+4,y-h+2);g.closePath();},'#fff',false);
  // glass walls with frame
  rr(x-w/2,y-h,w,h,2,'rgba(210,240,236,.22)',false);
  line(x-w/2,y,x+w/2,y,gd,5);line(x-w/2,y-h,x+w/2,y-h,gc,5);
  [-w/2,-w/4,0,w/4,w/2-40].forEach(dx=>line(x+dx,y-h,x+dx,y,gc,3));
  line(x-w/2,y-h/2,x+w/2-40,y-h/2,gc,2);
  // arched door on right (green)
  const dx=x+w/2-38;F(()=>{g.moveTo(dx,y);g.lineTo(dx,y-58);g.quadraticCurveTo(dx+19,y-84,dx+38,y-58);g.lineTo(dx+38,y);g.closePath();},'rgba(80,140,110,.75)',false);
  g.strokeStyle='#2f6a52';g.lineWidth=5;g.beginPath();g.moveTo(dx,y);g.lineTo(dx,y-58);g.quadraticCurveTo(dx+19,y-84,dx+38,y-58);g.lineTo(dx+38,y);g.stroke();line(dx+19,y-78,dx+19,y,'#2f6a52',2);line(dx,y-40,dx+38,y-40,'#2f6a52',2);circ(dx+31,y-30,2.4,'#f2cc5a');
  rr(dx-8,y,54,10,3,'#cdbd96',false);rr(dx-14,y+8,66,8,3,'#bdad86',false);
  // pots outside with plants
  potPlant(x-w/2-22,y+14,14,22,S.pot[0],1,S,0);potPlant(x-w/2+8,y+34,12,18,S.pot[1],2,S,3);
  // wheel
  const wx=x-24,wy=y+64;shadow(wx,wy+4,40,9);rr(wx-24,wy-30,6,32,2,'#8a6244',false);rr(wx+18,wy-30,6,32,2,'#8a6244',false);rr(wx-30,wy-38,60,10,4,'#b8864f');ell(wx,wy-40,24,8,'#8c8c9c');ell(wx,wy-43,24,8,'#b3b3c4');
  F(()=>{g.moveTo(wx-10,wy-44);g.bezierCurveTo(wx-18,wy-62,wx-4,wy-70,wx-6,wy-80);g.lineTo(wx+6,wy-80);g.bezierCurveTo(wx+4,wy-70,wx+18,wy-62,wx+10,wy-44);g.closePath();},'#e0a07a',false);
}
// ---------- fence all the way around (back + sides are cached in the ground, the front is drawn over everything) ----------
function fence(S,back){
  const wood='#c9975f',dark='#a2733f',L=48,Rr=912,Tp=102,B=568;
  const post=(x,y,h)=>{rr(x-6,y-h,12,h,[6,6,2,2],wood,false);rr(x+1,y-h+3,5,h-4,[3,3,1,1],dark,false);rr(x-5,y-h+3,3,h-8,2,'rgba(255,255,255,.25)',false);if(snow())snowTop(shRR(x-6,y-h,12,h,[6,6,2,2]),4);};
  const rail=(x1,x2,y)=>{rr(x1,y,x2-x1,8,3,wood,false);rr(x1,y+5,x2-x1,3,2,dark,false);rr(x1,y+1,x2-x1,2,1,'rgba(255,255,255,.25)',false);if(snow())snowTop(shRR(x1,y,x2-x1,8,3),3.5);};
  if(back){
    rail(L,Rr,Tp-38);rail(L,Rr,Tp-20);
    for(let x=L;x<=Rr;x+=40)post(x,Tp,48);
    for(const x of[L,Rr]){rr(x-4,Tp-40,8,B-Tp+40,2,wood,false);rr(x+1,Tp-40,3,B-Tp+40,1,dark,false);for(let y=Tp+34;y<B;y+=46)post(x,y,38);}
  }else{
    rail(L,446,B-38);rail(L,446,B-20);rail(514,Rr,B-38);rail(514,Rr,B-20);
    for(let x=L;x<=Rr;x+=40){if(x>436&&x<524)continue;post(x,B+4,48);}
    for(const x of[450,510]){rr(x-8,B-70,16,76,5,'#b0804b',false);rr(x+2,B-68,6,72,3,dark,false);ell(x,B-70,9,5,'#c9975f');if(snow())snowTop(shRR(x-8,B-70,16,76,5),5);}
  }
}
// mountain bike leaning on the front fence right of the gate; origin is the front tyre's ground contact, facing left
function bike(x,yb,S){
  g.save();g.translate(x,yb);g.transform(1,0,-.07,1,0,0);g.scale(1.55,1.55);
  ell(0,.6,11,2.4,'rgba(0,0,0,.3)');ell(46,.6,11,2.4,'rgba(0,0,0,.3)');
  const fr='#4d535c',wheel=cx=>{g.beginPath();g.arc(cx,-15,14.5,0,7);g.strokeStyle='#202226';g.lineWidth=3.4;g.stroke();g.beginPath();g.arc(cx,-15,12,0,7);g.strokeStyle='#8f959d';g.lineWidth=.9;g.stroke();
    for(let i=0;i<8;i++){const a=i*.785;line(cx,-15,cx+Math.cos(a)*12,-15+Math.sin(a)*12,'rgba(60,64,70,.55)',.6);}circ(cx,-15,2,'#2a2c30');};
  wheel(0);wheel(46);
  circ(0,-15,4.6,'#c3c9cf');circ(0,-15,2,'#7a8088');circ(46,-15,4.6,'#c3c9cf');circ(46,-15,2,'#7a8088');
  line(0,-15,12,-29,'#23252a',2.6);
  line(46,-15,28,-11,fr,2.2);line(46,-15,37,-27,fr,2);
  line(12,-29,28,-11,fr,2.8);line(15,-24,26,-12.5,'#d9382f',1.6);
  line(12,-29,37,-27,fr,2.8);line(28,-11,37,-28,fr,2.6);
  line(37,-27,38.5,-34,'#23252a',1.8);rr(33,-37.5,11,2.8,1.4,'#1c1d20',false);
  line(12,-29,11,-36,'#23252a',2);line(7,-37.5,14,-37.5,'#23252a',1.8);circ(6.5,-37.5,2,'#d9382f');
  F(()=>{g.moveTo(17,-27.6);g.lineTo(33,-26.4);g.lineTo(30,-17.5);g.lineTo(23.4,-20);g.closePath();},'#f2c23e',true,1.2);
  line(20,-25,31,-24.2,'rgba(120,80,0,.45)',.9);
  circ(27,-12,3.2,'#2a2c30');line(27,-12,25,-5,'#2a2c30',1.6);rr(22.5,-5.2,5,1.6,.8,'#2a2c30',false);
  if(snow())ell(38.5,-38.3,6,1.6,'#fff');
  g.restore();
}
// ---------- the little yellow house at the top (only the lower part is visible) ----------
function house(x,yb,S){
  const hw=105,top=-30;
  shadow(x,yb+4,hw+8,10);
  g.fillStyle='#f0c94f';g.fillRect(x-hw,top,hw*2,yb-top);
  const r=rng(5);for(let i=0;i<90;i++){const px=x-hw+r()*hw*2,py=top+r()*(yb-top);g.strokeStyle=r()>.5?'rgba(255,255,255,.2)':'rgba(160,110,20,.13)';g.lineWidth=2+r()*2;g.lineCap='round';g.beginPath();g.moveTo(px,py);g.lineTo(px+r()*6-3,py+10+r()*16);g.stroke();}
  g.fillStyle='rgba(180,120,20,.14)';g.fillRect(x-hw,top,5,yb-top);g.fillRect(x+hw-5,top,5,yb-top);
  // foundation stones
  g.fillStyle='#bfae8c';g.fillRect(x-hw,yb-14,hw*2,14);for(let i=0;i<10;i++){g.fillStyle=i%2?'#cdbd9b':'#b3a27f';g.beginPath();g.roundRect(x-hw+i*21+2,yb-12,18,10,3);g.fill();}
  // roof eave at the very top, cropped by the edge of the picture
  rr(x-hw-14,-14,hw*2+28,30,[0,0,7,7],'#9a4a38',false);for(let i=0;i<14;i++)line(x-hw-10+i*17,-12,x-hw-10+i*17,12,'rgba(60,20,15,.25)',2);rr(x-hw-14,12,hw*2+28,5,2,'#7d3a2c',false);
  const gr=g.createLinearGradient(0,17,0,44);gr.addColorStop(0,'rgba(80,50,10,.25)');gr.addColorStop(1,'rgba(80,50,10,0)');g.fillStyle=gr;g.fillRect(x-hw,17,hw*2,27);
  if(snow())snowTop(shRR(x-hw-14,-14,hw*2+28,30,[0,0,7,7]),8);
  // windows with shutters and flower boxes
  const win=(wx,wy)=>{
    rr(wx-36,wy+2,12,46,2,'#4f9f78',false);rr(wx+24,wy+2,12,46,2,'#4f9f78',false);for(let i=0;i<4;i++){line(wx-34,wy+8+i*10,wx-26,wy+8+i*10,'rgba(0,0,0,.18)',1.5);line(wx+26,wy+8+i*10,wx+34,wy+8+i*10,'rgba(0,0,0,.18)',1.5);}
    rr(wx-22,wy,44,52,3,'#fff7e6',false);const gg=g.createLinearGradient(wx,wy,wx+20,wy+52);gg.addColorStop(0,'#a9dce6');gg.addColorStop(1,'#7fb8c8');rr(wx-18,wy+4,36,44,2,gg,false);
    line(wx,wy+4,wx,wy+48,'#fff7e6',3);line(wx-18,wy+26,wx+18,wy+26,'#fff7e6',3);ell(wx-9,wy+14,3,8,'rgba(255,255,255,.4)',false,.3);
    rr(wx-27,wy+52,54,6,2,'#fff7e6',false);rr(wx-25,wy+55,50,12,3,'#8a6244',false);rr(wx-25,wy+55,50,3,2,'rgba(255,255,255,.18)',false);
    if(S.flowers.length){for(let i=0;i<6;i++){const fx=wx-20+i*8;leaf(fx,wy+56,10,3.5,(i%2?1:-1)*.5,'#5db85a');circ(fx,wy+50,3.6,S.flowers[i%S.flowers.length]);}leaf(wx-24,wy+62,12,3,2.4,'#5db85a');leaf(wx+24,wy+62,12,3,-2.4,'#5db85a');}
    else{for(let i=0;i<5;i++)leaf(wx-18+i*9,wy+56,12,3.5,(i-2)*.35,S.leaf[i%3],true);}
    if(snow())snowTop(shRR(wx-27,wy+52,54,6,2),3);
  };
  win(x-68,yb-100);win(x+68,yb-100);
  // arched door with awning
  rr(x-26,yb-84,52,84,[26,26,2,2],'#fff7e6',false);
  const open=hd.p>.003;
  if(open){
    g.save();g.beginPath();g.roundRect(x-21,yb-79,42,79,[21,21,2,2]);g.clip();
    const wl=g.createLinearGradient(0,yb-79,0,yb);wl.addColorStop(0,'#f6dfa8');wl.addColorStop(1,'#e2b86e');g.fillStyle=wl;g.fillRect(x-21,yb-79,42,79);
    rr(x-21,yb-12,42,12,0,'#8a6244',false);line(x-21,yb-12,x+21,yb-12,'rgba(60,35,15,.35)',1.5);
    ell(x+3,yb-5,17,3,'#c8683f');ell(x+3,yb-5,11,1.6,'#e8b13e');
    rr(x-13,yb-50,11,38,1,'#8a6244',false);rr(x-12,yb-49,9,36,.5,'#6b4e33',false);
    [[-37,['#c8683f','#6fa8a0','#e8b13e']],[-24,['#4f6fb8','#d9573f','#6fa8a0']]].forEach(([dy,cs])=>{cs.forEach((c,i)=>rr(x-11.5+i*2.9,yb+dy-8,2.5,8+(i%2),.4,c,false));rr(x-12,yb+dy,9,1.4,.3,'#b3824f',false);});
    rr(x-11.5,yb-17,3,4,.4,'#e8b13e',false);rr(x-8,yb-16,3,3,.4,'#4f6fb8',false);
    miniPot(x-7.5,yb-50,6,5,'#c8683f');leaf(x-7.5,yb-54,7,2.2,-.8,'#5db85a');leaf(x-7.5,yb-54,7,2.2,.8,'#4a9455');leaf(x-7.5,yb-54,6,2,0,'#5db85a');
    rr(x+3,yb-70,11,9,1,'#fff7e6',false);rr(x+4.4,yb-68.6,8.2,6.2,.5,'#a9dce6',false);F(()=>{g.moveTo(x+4.4,yb-62.4);g.lineTo(x+7.5,yb-67);g.lineTo(x+10,yb-64.5);g.lineTo(x+11.5,yb-66);g.lineTo(x+12.6,yb-62.4);g.closePath();},'#6fa04a',false);
    rr(x-5,yb-72,6,7,1,'#fff7e6',false);rr(x-3.8,yb-70.8,3.6,4.6,.4,'#f0a860',false);
    const fl=REDUCED?0:Math.sin(T/5)*.06+Math.sin(T/13)*.04;g.globalAlpha=Math.max(0,.2+.35*light.dark+fl);circ(x+16,yb-52,13,'#ffe39a');g.globalAlpha=1;
    line(x+16,yb-79,x+16,yb-62,'#5d4a3a',1);F(()=>{g.moveTo(x+11.5,yb-56);g.lineTo(x+14,yb-63);g.lineTo(x+18,yb-63);g.lineTo(x+20.5,yb-56);g.closePath();},'#e07a4a',false);circ(x+16,yb-55.5,1.5,'#fff3c4');
    rr(x-1,yb-26,26,3,1,'#b3824f',false);line(x+2,yb-23,x+2,yb-12,'#8a6244',2);line(x+21,yb-23,x+21,yb-12,'#8a6244',2);
    g.globalAlpha=.15+.3*light.dark;circ(x+10,yb-34,16,'#b5e08a');g.globalAlpha=1;
    rr(x+2,yb-42,16,16,2,'#d9cfb4',false);rr(x+3.8,yb-40.2,12.4,11,1,'#2c4a2e',false);rr(x+5,yb-38.5,2.6,2.6,.4,'#9bd17a',false);rr(x+9,yb-38.5,2.6,2.6,.4,'#9bd17a',false);rr(x+9,yb-34,6,2,.4,'#9bd17a',false);rr(x+5,yb-26,8,1.4,.4,'#c3b898',false);rr(x+19,yb-30,3,4,.6,'#f4ead2',false);line(x+22,yb-29,x+23,yb-28,'#f4ead2',.9);
    const a=smoothStep(hd.p)*1.4,w=42*Math.cos(a),sh=7*Math.sin(a),xh=x-21;
    F(()=>{g.moveTo(xh,yb-79);g.lineTo(xh+w,yb-79+sh);g.lineTo(xh+w,yb-sh);g.lineTo(xh,yb);g.closePath();},mix('#d9573f','#3a1a10',.4*Math.sin(a)),false);
    line(xh+w,yb-79+sh,xh+w,yb-sh,'rgba(70,20,10,.6)',1.5);
    g.restore();
    g.globalAlpha=smoothStep(hd.p)*(.18+.4*light.dark);ell(x,yb+6,40,9,'#ffd98a');g.globalAlpha=1;
  }else{
  rr(x-21,yb-79,42,79,[21,21,2,2],'#d9573f',false);for(let i=-1;i<=1;i++)line(x+i*10,yb-60,x+i*10,yb-2,'rgba(90,25,15,.25)',1.5);
  rr(x-21,yb-79,12,79,[12,2,2,2],'rgba(255,255,255,.12)',false);
  circ(x,yb-58,8,'#a9dce6');circ(x,yb-58,8,null);g.strokeStyle='#fff7e6';g.lineWidth=2.5;g.beginPath();g.arc(x,yb-58,8,0,7);g.stroke();
  circ(x+12,yb-34,2.6,'#f2cc5a');
  }
  F(()=>{g.moveTo(x-34,yb-88);g.lineTo(x+34,yb-88);g.lineTo(x+42,yb-106);g.lineTo(x-42,yb-106);g.closePath();},'#8a4a38',false);for(let i=-3;i<=3;i++)line(x+i*11,yb-88,x+i*13,yb-106,'rgba(60,20,15,.3)',2);rr(x-34,yb-90,68,4,2,'#6d3628',false);
  if(snow())snowTop((dx,dy)=>{g.moveTo(x-34+dx,yb-88+dy);g.lineTo(x+34+dx,yb-88+dy);g.lineTo(x+42+dx,yb-106+dy);g.lineTo(x-42+dx,yb-106+dy);g.closePath();},7);
  // doorstep
  rr(x-32,yb,64,8,3,'#cdbd96',false);rr(x-38,yb+7,76,7,3,'#bdad86',false);if(snow()){snowTop(shRR(x-32,yb,64,8,3),4);snowTop(shRR(x-38,yb+7,76,7,3),3);}
  // pots by the door, ivy up the corner, lantern on the wall
  potPlant(x-52,yb+6,10,16,S.pot[2],1,S,0);potPlant(x+54,yb+6,9,14,S.pot[3],2,S,2);
  for(let i=0;i<9;i++){const vy=yb-6-i*17,vx=x-hw+6+Math.sin(i*1.3)*5;leaf(vx,vy,16,6,(i%2?1:-1)*1.1,S.leaf[i%3],snow());}
  for(let i=0;i<5;i++){const vy=yb-10-i*20,vx=x+hw-7+Math.sin(i*1.7)*4;leaf(vx,vy,14,5,(i%2?1:-1)*1.1,S.leaf[(i+1)%3],snow());}
  rr(x+38,yb-78,3,10,1,'#5d4a3a',false);rr(x+34,yb-70,12,17,3,'#fff3b0',false);rr(x+34,yb-72,12,4,2,'#5d4a3a',false);g.fillStyle=`rgba(255,235,150,${(.2+.06*Math.sin(T/15))*LT.house.dim})`;g.beginPath();g.arc(x+40,yb-62,26,0,7);g.fill();
}
// ---------- little cafe table with notebook + coffee, and a chair ----------
function table(x,y,S){
  shadow(x+2,y+3,36,8);
  rr(x-3,y-34,6,36,2,'#8a6244',false);ell(x,y+1,17,5,'#7a5a3e');
  ell(x,y-35,33,12,'#7a5a3e');ell(x,y-38,33,12,'#d2a96f');ell(x,y-39,26,8,'rgba(255,255,255,.14)');
  // open notebook with a pen
  g.save();g.translate(x-7,y-41);g.rotate(-.1);rr(-19,-10,38,20,2,'#fbf3dc',false);rr(-19,-10,4,20,1,'#e85d4a',false);line(0,-10,0,10,'#c9bfa4',1.4);
  for(let i=0;i<4;i++){line(-12,-5+i*4.5,-3,-5+i*4.5,'#9aa6c9',1.3);line(4,-5+i*4.5,14,-5+i*4.5,'#9aa6c9',1.3);}circ(10,5,2,'#f7b6cf');line(14,7,24,2,'#2b3a6a',2.2);g.restore();
  // coffee cup + saucer + steam
  ell(x+20,y-38,10,3.8,'#fff');rr(x+14.5,y-50,11,11,[2,2,5,5],'#fff',false);rr(x+14.5,y-50,11,3,2,'#e85d4a',false);ell(x+20,y-49.5,5,1.8,'#5a3420',false);
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x+27,y-44,3.4,-1.4,1.4);g.stroke();
  for(let i=0;i<2;i++){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2;g.beginPath();g.moveTo(x+18+i*4,y-54);g.bezierCurveTo(x+14+i*4,y-62-Math.sin(T/20+i)*2,x+24+i*4,y-66,x+18+i*4,y-74);g.stroke();}
  // tiny jar with a flower
  rr(x-28,y-47,7,9,2,'#d9f0f7',false);if(S.flowers.length)tulip(x-24.5,y-47,.45,S.flowers[0]);else leaf(x-24.5,y-47,10,3,0,S.leaf[0]);
}
function chair(x,y,S){
  shadow(x,y+3,20,5);
  rr(x-13,y-28,4,30,1,'#7a5a3e',false);rr(x+9,y-26,4,28,1,'#7a5a3e',false);
  rr(x-17,y-68,6,44,2,'#a9784a',false);[-60,-48,-36].forEach(dy=>rr(x-17,y+dy,6,6,1,'#c9975f',false));
  rr(x-14,y-30,31,8,3,'#c9975f',false);rr(x-12,y-37,27,9,4,S.pot[0],false);rr(x-10,y-36,10,3,2,'rgba(255,255,255,.3)',false);
  if(snow())snowTop(shRR(x-12,y-37,27,9,4),4);
}
// ---------- the gear shed, with seasonal sports gear around it ----------
// Side-view shoes, toe pointing right (d=-1 flips them). Drawn with simple, readable silhouettes.
function shoe(x,y,d,col,acc){
  g.save();g.translate(x,y);g.scale(d*.8,.8);
  // chunky white midsole with a springy toe, dark outsole line, coloured band
  F(()=>{g.moveTo(-23,-2);g.lineTo(-23,-9);g.quadraticCurveTo(-4,-6,20,-10);g.quadraticCurveTo(27,-9,27,-4);g.quadraticCurveTo(26,1,19,1);g.lineTo(-19,1);g.quadraticCurveTo(-23,1,-23,-2);g.closePath();},'#fbfaf4',true,1.3);
  line(-20,.1,19,.1,'#4b4b55',2.2);
  g.beginPath();g.moveTo(-22,-5.5);g.quadraticCurveTo(-4,-2.5,24,-6.5);g.strokeStyle=acc;g.lineWidth=2;g.lineCap='round';g.stroke();
  // upper: heel, low collar, laces slope, rounded toe box
  F(()=>{g.moveTo(-23,-9);g.quadraticCurveTo(-26,-23,-17,-26);g.quadraticCurveTo(-11,-26.5,-8,-21);g.quadraticCurveTo(-3,-18.5,3,-16.5);g.quadraticCurveTo(14,-15,21,-11.5);g.quadraticCurveTo(26,-10,26,-8);g.quadraticCurveTo(0,-5.5,-23,-9);g.closePath();},col,true,1.3);
  // heel counter (darker) and toe cap (lighter)
  F(()=>{g.moveTo(-23,-9);g.quadraticCurveTo(-26,-23,-17,-26);g.lineTo(-13,-25);g.quadraticCurveTo(-17,-18,-14,-8);g.closePath();},dk(col,.2),false);
  F(()=>{g.moveTo(14,-14.5);g.quadraticCurveTo(21,-12.8,25,-10.5);g.quadraticCurveTo(26,-8.5,25,-8.2);g.quadraticCurveTo(18,-7.4,13,-8.8);g.closePath();},lt(col,.35),false);
  // side stripe
  g.beginPath();g.moveTo(-13,-11.5);g.quadraticCurveTo(-2,-19,12,-13.5);g.strokeStyle=acc;g.lineWidth=3.2;g.lineCap='round';g.stroke();
  // collar, tongue, laces, heel tab
  ell(-12,-24,5,1.8,dk(col,.35),false,-.3);
  F(()=>{g.moveTo(-7,-21);g.quadraticCurveTo(-4,-27.5,0,-23);g.lineTo(2,-17.5);g.lineTo(-4,-18.5);g.closePath();},lt(col,.22),true,1);
  [-6,-2.5,1].forEach((o,i)=>line(o-1.5,-19.5+i*1.3,o+3.5,-14.5+i*1.2,'#fff',1.7));
  rr(-27,-24,4.5,5.5,1.5,acc,false);
  g.restore();
}
function boot(x,y,d,col){
  g.save();g.translate(x,y);g.scale(d*.75,.75);
  // lug sole
  F(()=>{g.moveTo(-22,1);g.lineTo(-22,-9);g.lineTo(26,-9);g.quadraticCurveTo(29,-8,28,-3);g.quadraticCurveTo(27,1,22,1);g.closePath();},'#3b3029',true,1.2);
  for(let i=0;i<9;i++)rr(-20+i*5.2,.5,3.4,2.6,1,'#2a211c',false);
  line(-21,-9.5,27,-9.5,'#d9c9a0',2);
  // leather upper with tall ankle shaft
  F(()=>{g.moveTo(-21,-10);g.lineTo(-22,-40);g.quadraticCurveTo(-10,-44,0,-39);g.lineTo(5,-22);g.quadraticCurveTo(16,-20,24,-15);g.quadraticCurveTo(29,-13,28,-10);g.closePath();},col,true,1.3);
  F(()=>{g.moveTo(-21,-10);g.lineTo(-22,-26);g.lineTo(-13,-27);g.lineTo(-12,-10);g.closePath();},dk(col,.22),false);
  F(()=>{g.moveTo(13,-19);g.quadraticCurveTo(22,-16.5,27,-13.5);g.quadraticCurveTo(28,-11,27,-10.5);g.lineTo(11,-10.5);g.closePath();},lt(col,.3),false);
  // padded cuff, tongue and criss-cross red laces
  F(()=>{g.moveTo(-22,-40);g.quadraticCurveTo(-10,-44,0,-39);g.lineTo(-1,-34);g.quadraticCurveTo(-10,-38,-21,-34);g.closePath();},'#c9a06a',true,1);
  F(()=>{g.moveTo(-5,-40);g.quadraticCurveTo(2,-46,5,-38);g.lineTo(8,-23);g.lineTo(1,-26);g.closePath();},lt(col,.18),true,1);
  [.1,.35,.6,.85].forEach(t=>{const cx=-1.5+t*10,cy=-34+t*17;line(cx-3.5,cy-2.5,cx+4,cy+3.5,'#d9573f',1.8);line(cx+4,cy-2.5,cx-3.5,cy+3.5,'#d9573f',1.8);circ(cx-4,cy,1,'#e9e9ee');circ(cx+4.5,cy+1,1,'#e9e9ee');});
  g.restore();
}
function skiBoot(x,y,d,col,acc){
  g.save();g.translate(x,y);g.scale(d*.76,.76);
  // flat sole with a heel and toe lip
  F(()=>{g.moveTo(-22,1);g.lineTo(-22,-7);g.lineTo(27,-7);g.quadraticCurveTo(30,-6,29,-2);g.lineTo(28,1);g.closePath();},'#2b2d36',true,1.2);
  // plastic shell, tall at the back, low over the toes
  F(()=>{g.moveTo(-20,-7);g.lineTo(-22,-46);g.quadraticCurveTo(-8,-49,2,-44);g.lineTo(5,-25);g.quadraticCurveTo(16,-22,25,-15);g.quadraticCurveTo(29,-12,28,-7);g.closePath();},col,true,1.3);
  // overlapping cuff in the accent colour, white liner showing at the top
  F(()=>{g.moveTo(-22,-46);g.quadraticCurveTo(-8,-49,2,-44);g.lineTo(3,-31);g.lineTo(-22,-30);g.closePath();},acc,true,1.2);
  ell(-10,-47,10,2.4,'#f4ead2',false,-.1);
  line(-16,-20,-5,-20,lt(col,.35),3);
  // metal buckles with little levers
  [[-2,-39],[0,-31],[6,-22]].forEach(([bx,by],i)=>{rr(bx-3,by,11,4,1.5,'#d9dce4',true,1);rr(bx-5,by+.5,3,3,1,'#9aa0ae',false);circ(bx+9,by+2,1.2,'#7a808e');});
  g.restore();
}
function ski(x,y,len,col,ang){
  g.save();g.translate(x,y);g.rotate(ang);
  rr(-3.5,-len,7,len,[4,4,2,2],col,false);ell(0,-len+1,3.5,7,col);rr(-1.2,-len+8,2.4,len-14,1,'rgba(255,255,255,.55)',false);
  rr(-5,-len*.42,10,11,2,'#2b2b33',false);rr(-4,-len*.42-7,8,5,2,'#c9ccd6',false);
  g.restore();
}
function pole(x,y,h,ang,grip){
  g.save();g.translate(x,y);g.rotate(ang);line(0,0,0,-h,'#aeb4c0',2.4);rr(-2.4,-h-2,4.8,13,2,grip,false);ell(0,-5,5,1.8,'#7a7f8c');g.restore();
}
function gear(x,yb,S){
  const k=sway(x,.05);
  if(season==='spring'){
    // wetsuit drying on a hook post, dripping
    const px=x-80,hx=px-26;
    shadow(px,yb+3,10,3);rr(px-3,yb-106,6,106,2,'#8a6244',false);rr(px-26,yb-108,29,5,2,'#8a6244',false);line(hx,yb-104,hx,yb-96,'#6a4a32',1.8);
    g.save();g.translate(hx,yb-96);g.rotate(sway(hx,.05));
    line(-14,7,0,0,'#d9c9a0',2.4);line(0,0,14,7,'#d9c9a0',2.4);line(-14,7,14,7,'#d9c9a0',2.4);
    rr(-21,7,9,40,4,'#2f3b52',false);rr(12,7,9,40,4,'#2f3b52',false);
    F(()=>{g.moveTo(-13,6);g.quadraticCurveTo(0,1,13,6);g.lineTo(12,38);g.lineTo(-12,38);g.closePath();},'#2f3b52',false);
    rr(-12,36,12,46,4,'#2f3b52',false);rr(0,36,12,46,4,'#2f3b52',false);
    rr(-13,7,26,6,3,'#2fb5b0',false);rr(-12,22,24,4,1,'#e8705a',false);ell(-6,62,4,5,'#2fb5b0');ell(6,62,4,5,'#2fb5b0');
    rr(-21,34,9,4,2,'#2fb5b0',false);rr(12,34,9,4,2,'#2fb5b0',false);
    line(0,5,0,36,'#c9d2e0',1.5);rr(-11,8,3,60,1,'rgba(255,255,255,.14)',false);
    g.restore();
    for(let i=0;i<3;i++){const dy=(T*.7+i*13)%34,xs=[-6,6,-1][i];if(dy<26)ell(hx+xs,yb-18+dy,1.8,2.6,'rgba(143,208,232,'+(1-dy/26)+')',false);}
    ell(hx,yb+2,18,4,'rgba(143,208,232,.7)');ell(hx-4,yb+1,6,1.4,'rgba(255,255,255,.6)');
    // inflatable wing leaning on the shed wall
    g.save();g.translate(x+92,yb);g.rotate(-.1);
    F(()=>{g.moveTo(0,0);g.bezierCurveTo(-30,-14,-30,-56,0,-82);g.bezierCurveTo(-13,-56,-13,-20,0,0);},'#35b5b8',false);
    g.strokeStyle='#f2873a';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(0,-82);g.bezierCurveTo(-30,-56,-30,-14,0,0);g.stroke();
    line(-23,-42,-9,-40,'#f2873a',2.5);line(-18,-60,-7,-55,'#f2873a',2.5);line(-18,-22,-7,-26,'#f2873a',2.5);rr(-4,-40,10,3,1,'#2b2b33',false);
    g.restore();
  }
  if(season==='summer'){
    // running shoes on a little crate, plus a water bottle
    const cx=x-92;shadow(cx,yb+3,28,5);
    rr(cx-24,yb-18,48,18,3,'#b8864f',false);for(let i=0;i<3;i++)line(cx-22,yb-12+i*5.5,cx+22,yb-12+i*5.5,'rgba(90,60,30,.35)',1.5);rr(cx-24,yb-20,48,4,2,'#c9975f',false);
    shoe(cx+6,yb-23,1,'#e8503f','#f2e24a');shoe(cx-6,yb-20,1,'#ff6b5b','#f2e24a');
    rr(cx+28,yb-24,8,24,3,'#5ab0e0',false);rr(cx+29,yb-28,6,5,1,'#2b2b33',false);rr(cx+28,yb-14,8,3,1,'#fff',false);
    // a second pair on the ground by the wall
    shoe(x+108,yb-2,-1,'#2f93d8','#f2e24a');shoe(x+96,yb+2,-1,'#4fb8e8','#f2e24a');
  }
  if(season==='autumn'){
    // hiking gear: boots on a mat, hat on a hook, thermos, rucksack, poles
    const bx=x-92;shadow(bx,yb+3,28,5);rr(bx-26,yb-3,52,5,2,'#7a5a3e',false);for(let i=0;i<8;i++)line(bx-24+i*6.5,yb-2,bx-24+i*6.5,yb+1,'rgba(0,0,0,.2)',1.5);
    boot(bx+7,yb-6,1,'#8f6038');boot(bx-8,yb-2,1,'#a77848');
    rr(bx+34,yb-24,8,22,3,'#4f8f78',false);rr(bx+34.5,yb-28,7,5,2,'#2b2b33',false);rr(bx+34,yb-14,8,3,1,'#fbf3dc',false);
    circ(x-66,yb-72,1.8,'#5d4a3a');ell(x-66,yb-64,14,3.6,'#a07a4a');F(()=>{g.moveTo(x-72,yb-65);g.quadraticCurveTo(x-72,yb-80,x-66,yb-80);g.quadraticCurveTo(x-60,yb-80,x-60,yb-65);g.closePath();},'#b88a56',false);rr(x-72,yb-70,12,3,1,'#5f8f5a',false);
    g.save();g.translate(x+84,yb);g.rotate(-.06);
    rr(-18,-56,36,56,11,'#5f8f5a',false);rr(-23,-36,10,24,4,'#4f7a4c',false);rr(13,-36,10,24,4,'#4f7a4c',false);
    rr(-17,-66,34,16,8,'#d98a3c',false);rr(-19,-74,38,11,5,'#e8c04a',false);line(-9,-74,-9,-63,'#2b2b33',2);line(9,-74,9,-63,'#2b2b33',2);
    rr(-9,-44,18,22,4,'#4f7a4c',false);line(-10,-32,10,-32,'#2b2b33',2);circ(0,-32,2,'#c9ccd6');rr(-14,-56,3,50,1,'rgba(255,255,255,.14)',false);
    g.restore();
    pole(x+110,yb,88,-.16,'#e8705a');pole(x+120,yb,88,-.09,'#e8705a');
  }
  if(season==='winter'){
    // skis and poles leaning on the wall, snow banked around the base, boots and beanie on the other side
    const sx=x+80;
    ell(sx+10,yb+3,34,7,'#bcd3ea');ell(sx+10,yb+1,33,6.5,'#fff');
    ski(sx,yb,118,'#d9573f',.1);ski(sx+11,yb,114,'#d9573f',.12);
    pole(sx+30,yb,92,-.1,'#2f9aa0');pole(sx+40,yb,92,-.05,'#2f9aa0');
    const bx=x-84;ell(bx,yb+3,30,6,'#bcd3ea');ell(bx,yb+1,29,5.5,'#fff');
    skiBoot(bx+8,yb-4,1,'#3a5fa8','#e8705a');skiBoot(bx-12,yb+1,1,'#3a5fa8','#e8705a');
    circ(x-66,yb-74,1.8,'#5d4a3a');F(()=>{g.moveTo(x-76,yb-62);g.quadraticCurveTo(x-76,yb-82,x-66,yb-82);g.quadraticCurveTo(x-56,yb-82,x-56,yb-62);g.closePath();},'#e8705a',false);rr(x-77,yb-65,22,6,3,'#fbf3dc',false);circ(x-66,yb-85,4,'#fbf3dc');
    snowTop(shEll(x-66,yb-72,10,10),3);
  }
}
function shed(x,yb,S){
  const hw=62,wt=yb-80;
  shadow(x,yb+4,hw+26,9);
  gear(x,yb,S);
  g.fillStyle='#82b3a2';g.fillRect(x-hw,wt,hw*2,80);
  for(let i=0;i<9;i++)line(x-hw+i*14.5,wt,x-hw+i*14.5,yb-5,'rgba(30,70,60,.22)',1.6);
  for(let i=0;i<5;i++)rr(x-hw+4+i*28,wt+4,10,70,2,'rgba(255,255,255,.07)',false);
  rr(x-hw-2,yb-6,hw*2+4,6,2,'#6f9a89',false);
  F(()=>{g.moveTo(x-hw,wt+1);g.lineTo(x,wt-37);g.lineTo(x+hw,wt+1);g.closePath();},'#7aab9a',false);
  for(let i=0;i<5;i++)line(x-hw+14+i*7,wt-2-i*6,x+hw-14-i*7,wt-2-i*6,'rgba(30,70,60,.2)',1.5);
  circ(x,wt-12,9,'#f4ead2');circ(x,wt-12,6.5,'#a9dce6');line(x-6.5,wt-12,x+6.5,wt-12,'#f4ead2',1.6);line(x,wt-18.5,x,wt-5.5,'#f4ead2',1.6);
  // roof band
  const roof=(dx,dy)=>{g.moveTo(x-hw-16+dx,wt+8+dy);g.lineTo(x+dx,wt-46+dy);g.lineTo(x+hw+16+dx,wt+8+dy);g.lineTo(x+hw+16+dx,wt+17+dy);g.lineTo(x+dx,wt-37+dy);g.lineTo(x-hw-16+dx,wt+17+dy);g.closePath();};
  F(()=>roof(0,0),'#5b7490',false);F(()=>{g.moveTo(x-hw-14,wt+16);g.lineTo(x,wt-37);g.lineTo(x+hw+14,wt+16);g.lineTo(x+hw+14,wt+19);g.lineTo(x,wt-34);g.lineTo(x-hw-14,wt+19);g.closePath();},'rgba(30,40,60,.35)',false);
  g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=2;g.beginPath();g.moveTo(x-hw-14,wt+9);g.lineTo(x,wt-45);g.lineTo(x+hw+14,wt+9);g.stroke();
  if(snow())snowTop(roof,8);
  // weather vane
  line(x,wt-46,x,wt-66,'#4a4f5a',2);g.save();g.translate(x,wt-62);{const a=vane.a+(REDUCED?0:Math.sin(T/90)*.1),c=Math.cos(a);g.scale(Math.abs(c)<.07?.07*(c<0?-1:1):c,1);const ar=(dx,dy)=>{g.moveTo(-14+dx,-2+dy);g.lineTo(8+dx,-2+dy);g.lineTo(8+dx,-6+dy);g.lineTo(16+dx,dy);g.lineTo(8+dx,6+dy);g.lineTo(8+dx,2+dy);g.lineTo(-14+dx,2+dy);g.closePath();};F(()=>ar(0,0),'#e8a43c',false);if(snow())snowTop(ar,2.5);}g.restore();
  // little window + plant on the left
  const wx=x-47,wy=wt+24;rr(wx-12,wy-2,24,26,2,'#f4ead2',false);rr(wx-9,wy+1,18,20,1,'#a9dce6',false);line(wx,wy+1,wx,wy+21,'#f4ead2',2);line(wx-9,wy+11,wx+9,wy+11,'#f4ead2',2);ell(wx-4,wy+7,2,5,'rgba(255,255,255,.4)',false);
  shedDoor(x,wt,yb);
  // stone step
  rr(x-34,yb-1,68,7,3,'#cdbd96',false);if(snow())snowTop(shRR(x-34,yb-1,68,7,3),3);
}
// ---------- signpost just outside the fence: the "professional" part ----------
function signpost(x,y,S){
  shadow(x+3,y+3,30,7);
  rr(x-5,y-128,10,130,3,'#8a6244',false);rr(x+1,y-126,4,126,2,'#6e4c32',false);
  ell(x,y-129,7,3.4,'#a9784a');
  const boards=[['research',-122,1,'#7fb59a'],['outreach',-100,-1,'#f2c46d'],['about',-78,1,'#e8907a'],['contact',-56,-1,'#8fb4d9']];
  boards.forEach(([t,by0,d,col],i)=>{
    const by=y+by0,w=64,h=17,bx=d>0?x+2:x-2-w,tip=d>0?x+2+w:x-2-w;
    F(()=>{if(d>0){g.moveTo(bx,by);g.lineTo(bx+w-2,by);g.lineTo(bx+w+9,by+h/2);g.lineTo(bx+w-2,by+h);g.lineTo(bx,by+h);}else{g.moveTo(bx+w,by);g.lineTo(bx+2,by);g.lineTo(bx-9,by+h/2);g.lineTo(bx+2,by+h);g.lineTo(bx+w,by+h);}g.closePath();},col,true,1.2);
    line(bx+4,by+2.5,bx+w-4,by+2.5,'rgba(255,255,255,.35)',1.4);
    g.fillStyle='#3b2a28';g.font='bold 10px Georgia';g.textAlign='center';g.fillText(t,bx+w/2+(d>0?-2:2),by+12);
    circ(d>0?x+0:x+0,by+h/2,1.4,'#5d4a3a');
    if(snow())snowTop((dx,dy)=>{g.rect(bx+dx,by+dy,w,3);},3);
  });
  [-14,12].forEach((dx,i)=>{leaf(x+dx,y,16,5,dx>0?.5:-.5,S.leaf[i],snow());});
  if(S.flowers.length)[-9,8,14].forEach((dx,i)=>tulip(x+dx,y+1,.5,S.flowers[i%S.flowers.length]));
}
function pond(x,y,S){
  ell(x,y,102,50,'#86694a');ell(x,y,94,43,S.water);const gr=g.createRadialGradient(x-20,y-12,6,x,y,94);gr.addColorStop(0,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,94,43,0,0,7);g.fill();
  if(!snow()){for(let i=0;i<3;i++){const r=((T/2+i*40)%120)/120;g.strokeStyle=`rgba(255,255,255,${.5*(1-r)})`;g.lineWidth=2;g.beginPath();g.ellipse(x+30,y+6,r*28,r*10,0,0,7);g.stroke();}
    [[-40,2,12],[-10,16,10],[50,-12,11]].forEach(([dx,dy,r],i)=>{const bx=x+dx+Math.sin(T/70+i)*1.5;F(()=>{g.moveTo(bx,y+dy);g.arc(bx,y+dy,r,.4,6.0);g.closePath();},'#5fb55f',false);});
    const lx=x-8,ly=y+10;[-14,0,14].forEach(a=>{g.save();g.translate(lx,ly);g.rotate(a*.05);ell(0,-8,4.5,9,'#f7b6cf');g.restore();});circ(lx,ly,3,'#ffd54a');
    const fx=x+68,fy=y+22;ell(fx,fy,8,6,'#7ccf6e');circ(fx-4,fy-6,3.5,'#7ccf6e');circ(fx+4,fy-6,3.5,'#7ccf6e');circ(fx-4,fy-6,1,'#222');circ(fx+4,fy-6,1,'#222');}
  else{for(let i=0;i<6;i++){line(x-50+i*18,y-10+i*3,x-34+i*18,y+4+i*2,'rgba(255,255,255,.8)',1.5);}}
  [[-94,12],[-88,26],[90,-18]].forEach(([dx,dy],i)=>{const s=sway(i*8,3);for(let k=0;k<4;k++)line(x+dx+k*4,y+dy,x+dx+k*4+s,y+dy-34-k*5,'#4f9f45',3);rr(x+dx+2+s*.8,y+dy-54,5,15,2,'#8a5a32',false);});
  [[-62,40,12],[72,36,9],[-98,-8,10]].forEach(([dx,dy,r])=>{ell(x+dx,y+dy,r*1.3,r,'#b6b0a8');ell(x+dx-3,y+dy-3,r*.5,r*.3,'rgba(255,255,255,.3)');});
}
function birdbath(x,y,S){shadow(x,y+4,22,6);rr(x-6,y-24,12,26,3,'#c4beb2',false);ell(x,y-28,23,9,'#d4cec2');ell(x,y-29,18,6,'#8fd0e8');if(!snow()){circ(x+6,y-37,6,'#e85d4a');F(()=>{g.moveTo(x+10,y-38);g.lineTo(x+16,y-36);g.lineTo(x+10,y-35);},'#f2cc5a',false);circ(x+7,y-38,1,'#222');}}
function veg(x,y,S){
  shadow(x+4,y+4,90,16);rr(x-72,y-48,152,68,10,'#6e4a30',false);rr(x-66,y-44,140,58,8,'#8a6040',false);
  for(let r=0;r<3;r++)for(let i=0;i<7;i++){const px=x-54+i*21,py=y-30+r*21;
    if(snow()){ell(px,py,10,5,'#fff');continue;}
    if(r===0){bigleaf(px,py+6,.5,'#7fc47a');circ(px,py,8,'#8fd081');circ(px-2,py-2,4,'#a8e098');}
    else if(r===1){[-.5,0,.5].forEach(a=>leaf(px,py+4,16,4,a,'#6bbf63'));}
    else{if(season==='autumn'&&i%3===0)pumpkin(px,py+8,.55);else{[-.4,0,.4].forEach(a=>leaf(px,py+3,14,3.5,a,'#5fae55'));circ(px,py+4,3,'#f0883a');}}}
  const wx=x-100,wy=y+32;shadow(wx,wy+4,28,6);F(()=>{g.moveTo(wx-22,wy-22);g.lineTo(wx+22,wy-22);g.lineTo(wx+14,wy-4);g.lineTo(wx-14,wy-4);g.closePath();},'#d9573f');circ(wx+16,wy-2,6,'#5d4a3a');line(wx-22,wy-22,wx-38,wy-30,'#5d4a3a',4);
  if(S.flowers.length)[-12,-2,10].forEach((dx,i)=>circ(wx+dx,wy-28,6.5,S.flowers[i%S.flowers.length]));else ell(wx,wy-24,20,4,'#fff');
  const bx=x+116,by=y+4;shadow(bx,by+4,24,6);[0,1,2].forEach(i=>rr(bx-18+(i%2),by-18-i*16,36,16,5,i%2?'#f2cc5a':'#e8b83c',false));ell(bx,by-56,20,8,'#c9573f');circ(bx,by-14,4,'#3b2a28');
  if(!snow())for(let i=0;i<4;i++){const a=T/18+i*1.7,px=bx+Math.cos(a)*(24+i*4),py=by-40+Math.sin(a*1.3)*16;ell(px,py,4,3,'#f2cc5a');ell(px-1,py-4,3,2,'rgba(255,255,255,.7)');}
}
function snowman(x,y){
  const s=1.5,w=Math.sin(T/30)*2;
  shadow(x+6,y+3,34*s,8*s);
  // little snow mound he stands in
  ell(x,y+2,30*s,7*s,'#bcd3ea');ell(x,y,29*s,6.5*s,'#fff');
  const se=(NOW-snm.t0)/1000,wb=se<1.3;
  if(wb){const hop=REDUCED?0:Math.max(0,Math.sin(Math.min(1,se/.32)*Math.PI))*9,an=(REDUCED?.025:.1)*Math.exp(-se*3.2)*Math.sin(se*20);g.save();g.translate(x,y-hop);g.rotate(an);g.translate(-x,-y);}
  const SC=SCARF[snm.i];
  // twig arms behind the body
  [[-1],[1]].forEach(([d])=>{line(x+d*16*s,y-36*s,x+d*34*s,y-52*s,'#6a4a32',3);line(x+d*27*s,y-46*s,x+d*34*s,y-44*s,'#6a4a32',2);line(x+d*29*s,y-48*s,x+d*33*s,y-58*s,'#6a4a32',2);});
  // three shaded snow balls (light from the top-left)
  [[0,-14,19],[0,-41,14],[0,-62,10.5]].forEach(([dx,dy,rd])=>{const cx=x+dx*s,cy=y+dy*s,R=rd*s,gr=g.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R);gr.addColorStop(0,'#ffffff');gr.addColorStop(.7,'#eef5fb');gr.addColorStop(1,'#bcd3ea');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();});
  // coal buttons
  [-30,-22,-14].forEach(dy=>circ(x,y+dy*s,1.9*s,'#2b2b33'));
  // face
  circ(x-3.6*s,y-64*s,1.5*s,'#2b2b33');circ(x+3.6*s,y-64*s,1.5*s,'#2b2b33');
  F(()=>{g.moveTo(x,y-61*s);g.lineTo(x+13*s,y-58.5*s);g.lineTo(x,y-57*s);g.closePath();},'#f0883a',false);
  [-3.5,-1.2,1.2,3.5].forEach((dx,i)=>circ(x+dx*s,y-(55.2+Math.abs(dx)*.5)*s,.9*s,'#2b2b33'));
  circ(x-7*s,y-59*s,2.2*s,'rgba(255,130,130,.45)');circ(x+7*s,y-59*s,2.2*s,'rgba(255,130,130,.45)');
  // top hat
  rr(x-9*s,y-84*s,18*s,16*s,2,'#3d405b',false);rr(x-14*s,y-72*s,28*s,5*s,3,'#34374f',false);rr(x-9*s,y-76*s,18*s,3.5*s,1,'#e85d4a',false);
  // scarf with a tail that flutters
  F(()=>{g.moveTo(x-11*s,y-52*s);g.quadraticCurveTo(x,y-46*s,x+11*s,y-52*s);g.lineTo(x+11*s,y-48*s);g.quadraticCurveTo(x,y-42*s,x-11*s,y-48*s);g.closePath();},SC[0],false);
  F(()=>{g.moveTo(x+6*s,y-47*s);g.quadraticCurveTo(x+14*s+w,y-40*s,x+12*s+w*1.5,y-30*s);g.lineTo(x+7*s+w*1.5,y-30*s);g.quadraticCurveTo(x+9*s+w,y-40*s,x+3*s,y-45*s);g.closePath();},SC[1],false);
  line(x+7*s+w*1.5,y-30*s,x+7*s+w*1.5,y-27*s,SC[2],2);line(x+9.5*s+w*1.5,y-30*s,x+9.5*s+w*1.5,y-27*s,SC[2],2);line(x+12*s+w*1.5,y-30*s,x+12*s+w*1.5,y-27*s,SC[2],2);
  // snow settled on the hat brim, following its shape
  snowTop(shRR(x-14*s,y-72*s,28*s,5*s,3),2.2);snowTop(shRR(x-9*s,y-84*s,18*s,16*s,2),3);
  if(wb)g.restore();
  // footprints in front
  [[-16,12],[-6,18],[8,12],[18,19]].forEach(([dx,dy])=>ell(x+dx*s,y+dy*s*.6,4,2,'#cfe0f0'));
}

// ---------- player ----------
const me={x:480,y:445,dir:1,step:0,face:'down'};
// colours as rgb() strings so the global hex boost leaves them alone
const PX=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',')+')';
const SWEATER=['#fbf3dc','#f2705a','#fbf3dc','#2fa39a','#fbf3dc','#f2c23e','#fbf3dc','#f59ac0'].map(PX);
const AV={hair:PX('#7a4a2e'),hairD:PX('#52301d'),hairL:PX('#8f5a38'),skin:PX('#f9bf95'),skinD:PX('#d8885c'),ink:PX('#2a2833'),pants:PX('#1f4d2e'),cuff:PX('#2fa39a'),collar:PX('#f2705a'),shoe:PX('#2b2a33'),mouth:PX('#ab633b'),tie:PX('#1f7f78')};
const AW=Object.fromEntries(Object.entries({jac:'#1f8f98',jacD:'#14636b',jacL:'#5cc0c4',rib:'#0f4f56',zip:'#f3e6c0',beanie:'#f2b632',beanieD:'#c78a14',beanieL:'#ffd773',pom:'#f58a74',pomD:'#c9503d',mit:'#f2705a',mitD:'#c9503d',boot:'#3b2f36',bootL:'#5d4c55',sole:'#1c1a22'}).map(([k,v])=>[k,PX(v)]));
function winterTorso(x,Y,hw,zx){
  for(let k=0;k<4;k++){const yy=Y-39+k*6.4;rr(x-hw-.6,yy,hw*2+1.2,7.4,3.4,AW.jacD,false);rr(x-hw-.6,yy,hw*2+1.2,6.2,3.2,AW.jac,false);ell(x-hw*.35,yy+2,hw*.55,1.1,AW.jacL);}
  if(zx!==null)line(zx,Y-40,zx,Y-14,AW.zip,1.1);
  rr(x-hw-.6,Y-16.5,hw*2+1.2,3,1.5,AW.rib,false);
}
function winterArm(ax,Y,sw,th){
  rr(ax-4.2,Y-34+sw,8.4,15.5,4,AW.jacD,false);rr(ax-4.2,Y-34+sw,8.4,14,4,AW.jac,false);
  line(ax-3.4,Y-27+sw,ax+3.4,Y-27+sw,AW.jacD,1.1);ell(ax-1,Y-31+sw,1.4,3,AW.jacL);
  rr(ax-4.4,Y-21+sw,8.8,3.6,1.6,AW.rib,false);
  ell(ax,Y-13.4+sw,4.4,5.2,AW.mit);ell(ax+th,Y-15+sw,2.2,3.2,AW.mit,false,th*.2);rr(ax-4.2,Y-18.4+sw,8.4,1.7,.8,AW.mitD,false);
}
function winterBoots(x,y,ph,sw,mv,side,s){
  for(let k=-1;k<=1;k+=2){const lift=mv?Math.max(0,Math.sin(ph+(k>0?Math.PI:0)))*3:0,lx=side?x-1+k*sw*5:x+k*4.5,by=y-lift,fx=side?s*2:0;
    rr(lx-4.6,by-8.6,9.2,7,3,AW.boot,false);ell(lx+fx,by-2.8,side?6.4:5,3.6,AW.boot);ell(lx+fx,by-1.2,side?6.5:5.1,1.7,AW.sole);rr(lx-4.8,by-9.2,9.6,2.6,1.3,AW.bootL,false);}
}
function winterBeanie(cx,Y,rw,sway){
  F(()=>g.ellipse(cx,Y-62,rw,12.5,0,Math.PI,0),AW.beanie,false);ell(cx-rw*.3,Y-69,rw*.42,3.6,AW.beanieL);
  g.beginPath();for(let i=-2;i<=2;i++){g.moveTo(cx+i*rw*.34,Y-64);g.quadraticCurveTo(cx+i*rw*.3,Y-70,cx+i*rw*.1,Y-74.5);}
  g.strokeStyle=AW.beanieD;g.lineWidth=.9;g.lineCap='round';g.stroke();
  rr(cx-rw-.8,Y-65,rw*2+1.6,7,3.2,AW.beanie,false);
  g.beginPath();for(let i=-5;i<=5;i++){const bx=cx+i*rw*.19;g.moveTo(bx,Y-63.6);g.lineTo(bx,Y-59.4);}g.stroke();
  line(cx-rw,Y-65.2,cx+rw,Y-65.2,AW.beanieD,1);
  circ(cx+sway,Y-77.2,4.6,AW.pomD);circ(cx+sway-.6,Y-77.8,3.8,AW.pom);
}
function winterFront(x,Y,sw){
  const AH=AV.hair,t=sw*.1;
  winterTorso(x,Y,11,x);
  circ(x,Y-55,13.5,AV.skin);
  rr(x-8.6,Y-42.5,17.2,6.5,3.2,AW.jac,false);ell(x,Y-41.4,6,1.2,AW.jacL);
  [-1,1].forEach(k=>{ell(x+k*14.3,Y-47,3.8,15,AH,false,k*.06+t);line(x+k*14.6,Y-58,x+k*14.8+t*14,Y-35,AV.hairD,1.2);});
  ell(x-5,Y-57,7,2.8,AH);ell(x+5.5,Y-57.4,6.5,2.5,AH);
  winterBeanie(x,Y,14.6,t*4);
}
function winterBack(x,Y,sw){
  const t=sw*2.5;
  winterTorso(x,Y,11,null);
  rr(x-8.6,Y-42.5,17.2,6.5,3.2,AW.jac,false);
  ell(x,Y-57,14.5,14,AV.hair);
  F(()=>{g.moveTo(x-14.5,Y-58);g.quadraticCurveTo(x-17,Y-42,x-10+t,Y-26);g.quadraticCurveTo(x+t,Y-22,x+10+t,Y-26);g.quadraticCurveTo(x+17,Y-42,x+14.5,Y-58);g.closePath();},AV.hair,false);
  for(let o=-8;o<=8;o+=4)line(x+o,Y-57,x+o*1.05+t*.8,Y-28,AV.hairD,1.2);
  winterBeanie(x,Y,14.6,sw);
}
function winterHairSide(x,Y,s,t){
  F(()=>{g.moveTo(x-s*3,Y-64);g.quadraticCurveTo(x-s*19,Y-58,x-s*15+t,Y-29);g.quadraticCurveTo(x-s*8+t,Y-26,x-s*4,Y-38);g.closePath();},AV.hair,false);
  line(x-s*9,Y-56,x-s*11+t*.7,Y-34,AV.hairD,1.3);
}
function winterSide(x,Y,s){
  winterTorso(x,Y,9,x+s*8);
  circ(x+s,Y-56,13,AV.skin);ell(x-s*4,Y-59,12,12.5,AV.hair);
  rr(x+s-5.5,Y-42.5,11,6.5,3.2,AW.jac,false);ell(x+s,Y-41.4,4,1.2,AW.jacL);
  ell(x-s*3.5,Y-47.5,3.2,9,AV.hair,false,-s*.1);line(x-s*3.5,Y-54,x-s*4,Y-40,AV.hairD,1.1);
  winterBeanie(x-s*.5,Y,14.4,0);
}
const SU={cap:PX('#2f6fd8'),capL:PX('#5b93ee'),capD:PX('#1f4aa6'),brim:PX('#4a86ea'),btn:PX('#f2705a'),strap:PX('#e9e1cf'),hole:PX('#14275a'),sand:PX('#e6cf9e'),sandD:PX('#c9ad74'),shoe:PX('#f6f1e6'),sole:PX('#cfc6b4'),blush:'rgba(244,132,92,.6)',shade:'rgba(150,80,55,.4)'};
const SUP={};
function summerCapPaths(face,s){
  const P={crown:new Path2D(),hi:new Path2D(),seam:new Path2D(),brim:new Path2D(),brimTop:new Path2D(),hole:new Path2D(),strap:new Path2D()};
  if(face==='side'){
    P.crown.moveTo(-s*15.5,-60);P.crown.quadraticCurveTo(-s*16,-76.5,-s*1,-76.5);P.crown.quadraticCurveTo(s*13.5,-76.5,s*13.5,-60.5);P.crown.quadraticCurveTo(-s*1,-58.5,-s*15.5,-60);
    P.hi.ellipse(-s*3,-70,6,3.6,-s*.25,0,7);
    P.seam.moveTo(-s*.5,-76.5);P.seam.quadraticCurveTo(-s*9,-70,-s*10.5,-60.2);P.seam.moveTo(-s*.5,-76.5);P.seam.quadraticCurveTo(s*8,-70,s*8,-60.5);
    P.brim.moveTo(s*10,-66);P.brim.quadraticCurveTo(s*24,-67.5,s*27.5,-60);P.brim.quadraticCurveTo(s*19,-57.5,s*10,-60.5);
    P.brimTop.moveTo(s*10,-66);P.brimTop.quadraticCurveTo(s*24,-67.5,s*27,-60.8);P.brimTop.quadraticCurveTo(s*19,-62,s*10,-62.5);
    P.hole.ellipse(-s*15,-63.5,1.5,2.8,0,0,7);P.strap.moveTo(-s*15.2,-60.8);P.strap.lineTo(-s*10.5,-60.3);
  }else{
    P.crown.moveTo(-14,-60);P.crown.quadraticCurveTo(-14.5,-76.5,0,-76.5);P.crown.quadraticCurveTo(14.5,-76.5,14,-60);P.crown.quadraticCurveTo(0,-57.5,-14,-60);
    P.hi.ellipse(-6,-69,3.6,5.4,.35,0,7);
    if(face==='down'){
      P.seam.moveTo(0,-76.5);P.seam.lineTo(0,-59.5);P.seam.moveTo(-5,-75.5);P.seam.quadraticCurveTo(-10,-68,-11,-60.5);P.seam.moveTo(5,-75.5);P.seam.quadraticCurveTo(10,-68,11,-60.5);
      P.brim.ellipse(0,-58.6,17.6,4.8,0,0,7);P.brimTop.ellipse(0,-59.6,16.8,3.6,0,0,7);
    }else{
      P.seam.moveTo(-3,-76);P.seam.quadraticCurveTo(-9,-69,-10,-60.5);P.seam.moveTo(3,-76);P.seam.quadraticCurveTo(9,-69,10,-60.5);
      P.hole.ellipse(0,-64.2,4.6,3,0,0,7);P.strap.roundRect(-8.5,-61.8,17,2.6,1.3);
    }
  }
  return P;
}
function summerCap(face,x,Y,s){
  const P=SUP[face+s]||(SUP[face+s]=summerCapPaths(face,s)),C=SU;
  g.save();g.translate(x,Y);
  if(face==='down')ell(0,-57.3,10.5,2.5,C.shade);else if(face==='side')ell(s*11,-57.3,6.5,2.2,C.shade);
  g.fillStyle=C.cap;g.fill(P.crown);g.fillStyle=C.capL;g.fill(P.hi);
  g.strokeStyle=C.capD;g.lineWidth=1;g.lineCap='round';g.stroke(P.seam);
  if(face!=='up'){g.fillStyle=C.capD;g.fill(P.brim);g.fillStyle=C.brim;g.fill(P.brimTop);if(face==='down'){g.strokeStyle=C.capD;g.lineWidth=.8;g.stroke(P.seam);}}
  if(face!=='down'){g.fillStyle=C.hole;g.fill(P.hole);g.fillStyle=C.strap;g.fill(P.strap);g.strokeStyle=C.strap;g.lineWidth=2.2;g.stroke(P.strap);}
  circ(face==='side'?-s*.5:0,-76.6,2.1,C.btn);
  g.restore();
}
function summerArm(stripes,ax,Y,swing,w){
  rr(ax-2.4,Y-27+swing,4.8,14,2.2,AV.skin,false);ell(ax,Y-22+swing,2.5,1.7,SU.blush);
  stripes(ax-w/2,Y-33+swing,w,8,3);rr(ax-w/2-.5,Y-26.4+swing,w+1,2.2,1.1,AV.cuff,false);
  circ(ax,Y-14+swing,3.1,AV.skin);
}
function summerLeg(lx,fx,Y,y,lift){
  rr(lx-2.8,Y-12,5.6,y-2-lift-(Y-12),2.4,AV.skin,false);
  rr(lx-4.2,Y-18,8.4,9,2.6,SU.sand,false);line(lx-3.4,Y-9.6,lx+3.4,Y-9.6,SU.sandD,1.2);
  ell(fx,y-1-lift,5,1.6,SU.sole);ell(fx,y-2.4-lift,4.8,2.6,SU.shoe);
}
// autumn outfit: chunky knitted sweater (ribs, cable, ribbed hem/cuffs, roll neck) and a striped wool scarf
const KN={wool:PX('#e3a834'),rib:PX('#b4781c'),hi:PX('#f6d476'),band:PX('#c88f28'),rust:PX('#c9512b'),rustD:PX('#9a3a1d'),cream:PX('#fbf3dc')};
function knitLines(bx,w,y0,y1,col,lw,step=3){g.beginPath();for(let lx=bx+step*.5+1;lx<bx+w-1;lx+=step){g.moveTo(lx,y0);g.lineTo(lx,y1);}g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.stroke();}
function knitCable(cx,y0,y1){g.beginPath();for(const m of[1,-1]){g.moveTo(cx+m*1.7,y0);for(let yy=y0,k=1;yy<y1;yy+=3.4,k++)g.lineTo(cx+(k%2?-m:m)*1.7,yy+3.4);}g.strokeStyle=KN.hi;g.lineWidth=1.3;g.lineJoin='round';g.lineCap='round';g.stroke();}
function knitTorso(bx,Y,w,r,cable){
  rr(bx+w/2-7,Y-43.5,14,6,2.5,KN.band,false);
  rr(bx-.5,Y-37.5,w+1,21.5,r,KN.wool,false);
  knitLines(bx,w,Y-34,Y-21,KN.rib,.9);
  if(cable)knitCable(bx+w/2,Y-35,Y-21);
  rr(bx-.5,Y-20.5,w+1,4.6,2,KN.band,false);knitLines(bx,w,Y-19.6,Y-17.2,KN.rib,1,2.4);
}
function knitArm(ax,Y,swing,w){
  rr(ax-w/2-.8,Y-33.5+swing,w+1.6,15.5,3.4,KN.wool,false);knitLines(ax-w/2-.8,w+1.6,Y-30+swing,Y-22+swing,KN.rib,.9,2.7);
  rr(ax-w/2-1.1,Y-20.3+swing,w+2.2,3.8,1.7,KN.band,false);knitLines(ax-w/2-1.1,w+2.2,Y-19.4+swing,Y-17.6+swing,KN.rib,.9,2.2);
}
function scarfBand(bx,Y,w){rr(bx,Y-42,w,7.5,3.6,KN.rust,false);rr(bx+1,Y-37.4,w-2,2.2,1.1,KN.rustD,false);line(bx+2,Y-39.6,bx+w-2,Y-39.6,KN.cream,1.1);}
function scarfTail(ax,bx,Y,len,o){
  F(()=>{g.moveTo(ax,Y-38);g.lineTo(bx,Y-38);g.lineTo(bx+o+.6,Y-38+len);g.lineTo(ax+o-.4,Y-38+len);g.closePath();},KN.rust,false);
  const t=(len-3.5)/len;line(ax+o*t,Y-41.5+len,bx+o*t+.4,Y-41.5+len,KN.cream,1.2);line(ax+o-.2,Y-38.6+len,bx+o+.4,Y-38.6+len,KN.rustD,1.6);
}
const windK=()=>1+Math.min(liveWeather.wind,40)/25;
function player(){
  const mv=me.step>0,ph=me.step/4,bob=mv?Math.abs(Math.sin(ph))*3:0,sw=mv?Math.sin(ph):0,x=me.x,Y=me.y-bob,y=me.y,f=me.face,s=me.dir,A=AV,side=f==='side',back=f==='up',wn=season==='winter',sum=season==='summer',au=season==='autumn',wk=au?windK():0;
  shadow(x,y+2,15,5);
  const stripes=(bx,by,w,h,r)=>{if(wn)return;g.save();g.beginPath();g.roundRect(bx,by,w,h,r);g.clip();for(let k=0,yy=Y-37;yy<by+h;k++,yy+=3){if(yy+3<=by)continue;g.fillStyle=SWEATER[k%8];g.fillRect(bx,yy,w,3);}g.restore();};
  const pony=(bx,by,tx,ty)=>{F(()=>{g.moveTo(bx-4,by);g.quadraticCurveTo(bx-5+(tx-bx)*.5,(by+ty)/2,tx,ty);g.quadraticCurveTo(bx+5+(tx-bx)*.5,(by+ty)/2,bx+4,by);g.closePath();},A.hair,false);
    line(bx,by+3,(bx+tx)/2+(tx-bx)*.1,(by+ty)/2,A.hairD,1.5);rr(bx-4.2,by-1.6,8.4,3.2,1.6,A.tie,false);};
  const arm=(ax,swing,w=6)=>{if(wn)return winterArm(ax,Y,swing,side?s*3:ax<x?3:-3);if(sum)return summerArm(stripes,ax,Y,swing,w);if(au){knitArm(ax,Y,swing,w);circ(ax,Y-14+swing,3.1,A.skin);return;}stripes(ax-w/2,Y-33+swing,w,15,3);rr(ax-w/2-.5,Y-20+swing,w+1,3.4,1.5,A.cuff,false);circ(ax,Y-14+swing,3.1,A.skin);};
  // legs: alternate lift, and a stride in profile
  [-1,1].forEach(k=>{const lift=mv?Math.max(0,Math.sin(ph+(k>0?Math.PI:0)))*3:0,lx=side?x-1+k*sw*5:x+k*4.5;
    if(sum){summerLeg(lx,lx+(side?s*1.5:0),Y,y,lift);return;}
    rr(lx-3.5,Y-18,7,y-2-lift-(Y-18),3,A.pants,false);ell(lx+(side?s*1.5:0),y-2-lift,4.6,2.6,A.shoe);});
  if(wn)winterBoots(x,y,ph,sw,mv,side,s);
  if(side){
    if(wn)winterHairSide(x,Y,s,-sw*s*2.5);else if(!sum)pony(x-s*10,Y-62,x-s*20-sw*s*3,Y-30);                                    // ponytail behind, swinging
    if(au)scarfTail(x-s*10.5,x-s*5,Y,15,-s*(2+(mv?3:0)+sw*1.2+sway(x,1.4)*wk));
    arm(x-s*sw*4,sw*1.5,6);
    if(au)knitTorso(x-7,Y,14,6,true);else{stripes(x-7,Y-37,14,21,6);rr(x-7,Y-20,14,3,1.5,A.cuff,false);}
    if(wn)winterSide(x,Y,s);else{circ(x+s,Y-56,13,A.skin);
    ell(x-s*4,Y-59,12,12.5,A.hair);ell(x+s*3,Y-66,10,5.5,A.hair);ell(x+s*5,Y-62.5,8,3.2,A.hair);
    if(au)scarfBand(x-8,Y,16);else rr(x+s*1-3,Y-43,6,4,2,A.collar,false);}
    circ(x+s*8,Y-52,1.8,A.ink);circ(x+s*8.6,Y-52.7,.6,'#fff');ell(x+s*5,Y-46,3,2.1,'rgba(244,132,92,.7)');line(x+s*8,Y-44,x+s*11,Y-44.5,A.mouth,1.4);
    if(sum){summerCap(f,x,Y,s);pony(x-s*14.5,Y-63,x-s*22-sw*s*3,Y-30);}
    arm(x+s*sw*4,-sw*1.5,6);
  }else if(back){
    arm(x-13.5,sw*1.5);arm(x+13.5,-sw*1.5);
    if(au){knitTorso(x-10,Y,20,7,true);scarfTail(x+3.5,x+9,Y,15,2+sw*.8+sway(x,1.6)*wk);}else{stripes(x-10,Y-37,20,21,7);rr(x-10,Y-20,20,3,1.5,A.cuff,false);}
    if(wn)winterBack(x,Y,sw);else{ell(x,Y-57,14.5,14,A.hair);ell(x,Y-66,8,3,A.hairL);
    [-8,-3,3,8].forEach(o=>line(x+o,Y-66,x+o*.9,Y-50,A.hairD,1.3));
    if(sum)summerCap(f,x,Y,s);
    if(au)scarfBand(x-10.5,Y,21);
    pony(x,sum?Y-64.5:Y-63,x+sw*2.5,Y-27);}
  }else{
    if(!wn){if(sum)ell(x+12.5,Y-49,4.2,11.5,A.hair);else ell(x+12,Y-44,4.4,10,A.hair);}                                            // ponytail peeking behind the shoulder
    arm(x-13.5,sw*1.5);arm(x+13.5,-sw*1.5);
    if(au)knitTorso(x-10,Y,20,7,true);else{stripes(x-10,Y-37,20,21,7);rr(x-10,Y-20,20,3,1.5,A.cuff,false);}
    if(wn)winterFront(x,Y,sw);else{if(!au){F(()=>{g.moveTo(x-5,Y-38);g.lineTo(x,Y-33);g.lineTo(x+5,Y-38);g.closePath();},A.skin,false);rr(x-6,Y-39,12,2.5,1.2,A.collar,false);}
    circ(x,Y-55,13.5,A.skin);
    ell(x,Y-63,15,9.5,A.hair);[-9,-3,3,9].forEach((o,i)=>ell(x+o,Y-60+(i%2)*1.2,5,4,A.hair));ell(x,Y-69,7,2.2,A.hairL);
    ell(x-14.5,Y-51,3,11,A.hair);ell(x+14.5,Y-51,3,11,A.hair);
    if(!sum){ell(x+5,Y-73,5,3.6,A.hair);rr(x+1.2,Y-71.4,7.6,2.6,1.3,A.tie,false);}}                  // top of the ponytail and its tie
    [-1,1].forEach(k=>{circ(x+k*5.2,Y-51,1.9,A.ink);circ(x+k*5.2+.6,Y-51.7,.6,'#fff');ell(x+k*9.5,Y-46,3.1,2.2,'rgba(244,132,92,.7)');});
    line(x-2,Y-45,x+2,Y-45,A.mouth,1.4);
    if(sum)summerCap(f,x,Y,s);
    if(au){scarfBand(x-10,Y,20);scarfTail(x-8.2,x-2.8,Y,15,sw*1.2+sway(x,1)*wk*.8);circ(x-5,Y-36.5,3.4,KN.rust);}
  }
}

// ---------- framing foliage ----------
function motes(){
  if(!snow())for(let i=0;i<14;i++){const px=(i*83+T*.2)%W,py=60+(i*47+Math.sin(T/60+i)*20)%300;circ(px,py,1.6,'rgba(255,250,210,.7)');}
}
// the framing foliage is cached in a sprite refreshed every few frames; only the four corner regions are blitted
const FR_RECTS=[[0,0,380,300],[520,0,440,300],[0,380,260,220],[700,380,260,220]];
let frSp=null,frCx=null,frT=-99,frGen=-1,frSeason='';
function frameCached(S){
  const k=KRES;
  if(!frSp||frGen!==spriteGen||frSeason!==season||frSp.width!==Math.ceil(W*k)){frSp=document.createElement('canvas');frSp.width=Math.ceil(W*k);frSp.height=Math.ceil(H*k);frCx=frSp.getContext('2d');frGen=spriteGen;frSeason=season;frT=-99;}
  if(T-frT>=(LV?6:3)){frT=T;const sg=g;g=frCx;frCx.setTransform(k,0,0,k,0,0);frCx.clearRect(0,0,W,H);frame(S);g=sg;}
  for(const[x,y,w,h]of FR_RECTS)g.drawImage(frSp,x*k,y*k,w*k,h*k,x,y,w,h);
  motes();
}
function frame(S){
  const cl=(x,y,n,len,spread,base,flip=1)=>{const r=rng(Math.round(x*3+y));for(let i=0;i<n;i++){const a=base+(r()-.5)*spread+sway(x+i*7,.05),L=len*(.6+r()*.7);leaf(x+(r()-.5)*40,y+(r()-.5)*30,L,L*.34,a,S.frame[i%3]);}};
  // corner flowers first, so the dark leaves always sit on top of them
  [[44,556,'#8c6bd8'],[88,574,'#b79af0'],[20,520,'#d977b5']].forEach(([x,y,col],i)=>{if(!snow())hydrangea(x,y,1.6,col);});
  [[880,568],[912,560],[940,574]].forEach(([x,y])=>{if(!snow())lavender(x,y,1.5,'#9a7ae0');});
  // top corners and edge
  cl(0,0,16,190,2.0,2.5);cl(60,0,10,150,1.6,2.4);cl(960,0,16,190,2.0,-2.5);cl(900,0,10,150,1.6,-2.4);cl(660,-10,8,110,1.4,3.14);
  // bottom corners
  cl(0,600,14,150,2.0,.9);cl(960,600,14,150,2.0,-.9);
}

// ---------- butterflies ----------
const bf=[0,1,2,3,4].map(i=>({x:200+i*140,y:220+(i%3)*80,a:i*1.3,c:['#f7b6cf','#ffd54a','#9fe0ff','#fff','#c9b3f0'][i]}));
// ---- two cats that stroll along the garden paths, pause, and sit for a while ----
const NODES={A:[480,556],M:[480,495],B:[480,350],C:[250,350],D:[250,196],E:[250,470],F:[700,350],G:[700,468],H:[585,495],I:[480,215]};
const LINKS={A:['M'],M:['A','B','H'],H:['M'],B:['M','C','F','I'],C:['B','D','E'],D:['C'],E:['C'],F:['B','G'],G:['F'],I:['B']};
const cats=[
  {kind:'grey',node:'C',prev:null,x:250,y:350,st:'idle',timer:40,d:1,off:9,ph:0,pose:'stand',t:0},
  {kind:'orange',node:'F',prev:null,x:700,y:350,st:'idle',timer:110,d:-1,off:-9,ph:0,pose:'sit',t:0}
];
function updateCats(){
  reactCats();
  cats.forEach(c=>{
    if(c.st==='idle'){
      c.timer--;
      if(c.timer<=0){
        let opts=LINKS[c.node].filter(n=>n!==c.prev);if(!opts.length||Math.random()<.2)opts=LINKS[c.node];
        c.next=opts[Math.floor(Math.random()*opts.length)];
        // follow the curved path polyline between the two nodes (reversed if the edge is stored the other way)
        const fwd=POLY[c.node+'>'+c.next],pl=fwd?fwd:POLY[c.next+'>'+c.node].slice().reverse();
        c.poly=pl;c.cum=[0];for(let i=1;i<pl.length;i++)c.cum.push(c.cum[i-1]+Math.hypot(pl[i][0]-pl[i-1][0],pl[i][1]-pl[i-1][1]));
        c.len=c.cum[c.cum.length-1];c.s=0;c.st='walk';
      }
    }else if(c.st==='walk'){
      c.s=Math.min(c.len,c.s+.85);c.ph+=.28;
      let i=1;while(i<c.cum.length-1&&c.cum[i]<c.s)i++;
      const a=c.poly[i-1],b=c.poly[i],Ls=(c.cum[i]-c.cum[i-1])||1,t=Math.max(0,Math.min(1,(c.s-c.cum[i-1])/Ls));
      const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
      c.x=a[0]+dx*t-dy/l*c.off;c.y=a[1]+dy*t+dx/l*c.off;
      if(Math.abs(dx)>.15)c.d=dx>0?1:-1;
      if(c.s>=c.len){c.prev=c.node;c.node=c.next;c.st='idle';c.timer=50+Math.random()*220;c.pose=Math.random()<.55?'sit':'stand';}
    }
  });
}
function drawKitty(c){
  const grey=c.kind==='grey';
  const body=grey?'#8d939e':'#f0a24f',dark=grey?'#6c727d':'#d9822f',belly=grey?'#bcc1c9':'#f9d9a8',paw=grey?'#fbfbf6':body,earIn='#f4a6b4';
  const run=c.st==='flee',walking=c.st==='walk'||c.mv,sit=!walking&&c.pose==='sit',k=run?1.7:1;
  g.save();g.translate(c.x,c.y);g.scale(c.d*1.25,1.25);
  shadow(0,2,sit?14:19,4);
  const bob=walking?Math.abs(Math.sin(c.ph))*(run?(REDUCED?0:3.2):.9):0;
  const head=(dx,dy)=>{
    g.save();g.translate(dx,dy);
    F(()=>{g.moveTo(9.5,-24);g.lineTo(11,-32);g.lineTo(16,-25.5);g.closePath();},body,false);
    F(()=>{g.moveTo(16,-25.5);g.lineTo(20.5,-31.5);g.lineTo(22,-23.5);g.closePath();},body,false);
    F(()=>{g.moveTo(11,-25);g.lineTo(11.6,-29.5);g.lineTo(14.5,-26);g.closePath();},earIn,false);
    F(()=>{g.moveTo(17.6,-26);g.lineTo(20,-29.5);g.lineTo(20.6,-25);g.closePath();},earIn,false);
    circ(15,-19,7.6,body);
    if(grey){ell(19.6,-16,4.4,3.3,'#fbfbf6');ell(16.2,-23,1.7,4.3,'#fbfbf6',false,.12);ell(14.5,-12.6,3,1.7,'#fbfbf6');}
    else{[-1,0,1].forEach(i=>line(13+i*2.4,-26.2,13.4+i*2.4,-23.4,dark,1.5));ell(19.6,-16,4.1,3,belly);}
    ell(18.2,-20,1.5,1.9,grey?'#4d9a5a':'#c98a2a');ell(18.5,-20,.6,1.3,'#111');circ(18.9,-20.7,.4,'#fff');
    circ(22.5,-18.2,1,'#e8808f');
    line(21,-17,27,-18.6,'rgba(255,255,255,.85)',.9);line(21,-16,27,-15.4,'rgba(255,255,255,.85)',.9);
    g.restore();
  };
  if(!sit){
    const sw=walking?Math.sin(c.ph):0,sw2=walking?Math.sin(c.ph+Math.PI):0;
    const leg=(hx,s,col,pc,lw)=>{const fx=hx+s*5*k,fy=-(walking?Math.max(0,Math.cos(c.ph+(s===sw?0:Math.PI)))*2.2*k:0);line(hx,-9-bob,fx,fy-1,col,lw);ell(fx+1,fy-.4,3.4,2,pc);};
    leg(-9,sw,dark,paw,3.8);leg(9,sw2,dark,paw,3.8);          // far legs
    const tsw=Math.sin(c.ph*.6)*(walking?5:2.5);
    const tx=run?-24:-23,ty=run?-35:-28+tsw*.7;g.beginPath();g.moveTo(-13,-13-bob);g.quadraticCurveTo(run?-22:-25,run?-17:-13+tsw,tx,ty);g.strokeStyle=body;g.lineWidth=4.6;g.lineCap='round';g.stroke();circ(tx,ty,2.6,dark);
    ell(0,-12-bob,15,7.4,body);ell(1,-8.2-bob,11,3.3,belly);
    if(!grey)[-5,-1,3].forEach(x=>line(x,-18.5-bob,x+1.2,-14.5-bob,dark,2));
    else[-4,2].forEach(x=>line(x,-18.2-bob,x+1,-15,dark,1.6));
    leg(-9,sw2,body,paw,4);leg(9,sw,body,paw,4);              // near legs
    head(0,-bob);
  }else{
    const nr=c.st==='near',tsw=Math.sin(T/(nr?10:40))*(nr?5:1.5);
    g.beginPath();g.moveTo(-13,-4);g.quadraticCurveTo(-20,3,-4,2+tsw);g.quadraticCurveTo(6,2,10,1);g.strokeStyle=body;g.lineWidth=4.6;g.lineCap='round';g.stroke();
    ell(-5,-8,10,8,body);ell(3,-15,7.6,11,body,false,-.12);ell(6.5,-12,4.5,7.5,belly);
    rr(4.5,-13,3.8,13,1.9,body,false);rr(9,-13,3.8,13,1.9,body,false);
    ell(6.4,.2,3.6,2,paw);ell(11,.2,3.6,2,paw);ell(-9,.3,5,2.4,paw);
    if(!grey)[-8,-4,0].forEach(x=>line(x,-15,x+1.2,-11,dark,2));
    head(-8,-9);
  }
  g.restore();
}
// ---- summer: bumblebees that wander and hover between flowers ----
const BEES=[0,1,2,3].map(i=>({ax:220+i*170,ay:240+(i%2)*150,p:i*1.7}));
function drawBees(){
  if(season!=='summer')return;
  BEES.forEach(b=>{
    if(b.off)return;
    b.ax=Math.max(100,Math.min(860,b.ax+Math.sin(T/200+b.p)*.6));b.ay=Math.max(200,Math.min(520,b.ay+Math.cos(T/170+b.p*2)*.4));
    let x=b.ax+Math.sin(T/38+b.p)*54+Math.sin(T/13+b.p*2)*4,y=b.ay+Math.sin(T/29+b.p*1.3)*26+Math.sin(T/11+b.p)*2.5,d=Math.cos(T/38+b.p)>=0?1:-1,fl=Math.abs(Math.sin(T*1.1+b.p)),sy=y+38;
    if(polBee(b,x,y)){if(b.off)return;x=POL.x;y=POL.y;d=POL.d;fl=POL.fl;sy=POL.sy;}
    ell(x,sy,6,2,'rgba(20,45,35,.18)');
    ell(x-3,y-6,6,2.5+fl*4.5,'rgba(235,247,255,.8)',false,-.5);ell(x+3,y-6,6,2.5+fl*4.5,'rgba(235,247,255,.8)',false,.5);
    ell(x,y,8.5,6.4,'#f2c12e');ell(x-d*2,y,1.9,6,'#2b2230');ell(x+d*2.6,y,1.7,5.4,'#2b2230');ell(x-d*6.5,y+.5,3.4,4.2,'#3a3040');circ(x-d*8.6,y+1,2.2,'#fbf3dc');
    ell(x-d*3,y-3.5,3,1.6,'rgba(255,245,170,.7)',false);
    circ(x+d*8,y-.5,4,'#3b2a28');circ(x+d*9.6,y-1.6,1.1,'#fff');line(x+d*9,y-4,x+d*13,y-8,'#3b2a28',1);line(x+d*7,y-4,x+d*9,y-9,'#3b2a28',1);
    line(x-3,y+6,x-4,y+9,'#3b2a28',1);line(x+2,y+6,x+3,y+9,'#3b2a28',1);
  });
}
// ---- critters: cats bolt from the avatar, creep closer when it stands still, then wander home; birds flutter off from cats and the avatar ----
const OBS=[[72,392,85],[95,525,85],[872,285,70],[655,398,16],[880,398,16],[132,232,28]];
const blocked=(x,y)=>(x>672&&x<800&&y>540)||(x>400&&x<560&&y<192)||(y<182&&x>145&&x<355)||Math.hypot((x-182)/36,(y-212)/18)<=1;
function inLM(x,y){for(let i=0;i<LM.length;i++){const r=LM[i].r;if(x>r[0]-14&&x<r[2]+14&&y>r[1]-10&&y<r[3]+14)return true;}return false;}
function catOK(x,y,lm){
  if(x<110||x>850||y<150||y>535||blocked(x,y))return false;
  for(let i=0;i<OBS.length;i++){const o=OBS[i],dx=x-o[0],dy=y-o[1];if(dx*dx+dy*dy<o[2]*o[2])return false;}
  if(snow()&&(x-630)*(x-630)+(y-290)*(y-290)<900)return false;
  return !lm||!inLM(x,y);
}
const OFFS=[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.2,-2.2];
function stepCat(c,h,v,lm){
  for(let i=0;i<OFFS.length;i++){const a=h+OFFS[i],co=Math.cos(a),si=Math.sin(a),nx=c.x+co*v,ny=c.y+si*v;
    if(catOK(nx,ny,lm)&&catOK(c.x+co*(v+6),c.y+si*(v+6),lm)){c.x=nx;c.y=ny;if(co>.15)c.d=1;else if(co<-.15)c.d=-1;return true;}}
  return false;
}
function clearLine(x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/14);for(let i=1;i<n;i++){const t=i/n;if(!catOK(x0+(x1-x0)*t,y0+(y1-y0)*t,false))return false;}return true;}
cats.forEach(c=>{c.home=[c.x,c.y];c.hn=c.node;c.cool=0;c.mv=false;c.pz=0;});
let still=0,lastX=-1,lastY=-1;
function reactCats(){
  const mvd=me.x!==lastX||me.y!==lastY;lastX=me.x;lastY=me.y;still=mvd?0:still+1;
  const moving=still<8,rs=REDUCED?.5:1;
  for(let i=0;i<cats.length;i++){
    const c=cats[i],dx=c.x-me.x,dy=c.y-me.y,d=Math.hypot(dx,dy);let st=c.st;
    if(c.cool>0)c.cool--;
    if(st!=='flee'&&d<70&&(moving||(st!=='approach'&&st!=='near'))){c.st=st='flee';c.jit=(Math.random()-.5)*.9;c.run=120+Math.random()*80;c.v=1.5;c.cool=480;c.pose='stand';}
    c.mv=false;
    if(st==='flee'){
      c.v+=(Math.min(6.2,1.2+c.run*.09)*rs-c.v)*.35;
      const ok=stepCat(c,Math.atan2(dy,dx)+c.jit+Math.sin(T/9+i)*.15,c.v,!inLM(c.x,c.y));
      c.mv=ok;c.ph+=.75*rs;
      if(!ok)c.run=0;else c.run-=c.v;
      if(c.run<=0){if(ok&&inLM(c.x,c.y))c.run=20;else{c.st='sit';c.pose='sit';c.timer=150+Math.random()*200;}}
      continue;
    }
    if(st==='approach'){
      if(modalOpen||moving){c.st='sit';c.pose='stand';c.timer=90;continue;}
      if(d<=55){c.st='near';c.pose='sit';c.d=me.x>c.x?1:-1;continue;}
      if(c.pz>0){c.pz--;continue;}
      if(Math.random()<.01)c.pz=25+Math.random()*45;
      if(stepCat(c,Math.atan2(-dy,-dx)+Math.sin(T/37+i*2)*.45,1.17*rs,!inLM(c.x,c.y))){c.mv=true;c.ph+=.38*rs;}
      else if(d<=62){c.st='near';c.pose='sit';c.d=me.x>c.x?1:-1;}
      else{c.st='sit';c.pose='sit';c.timer=120;c.cool=300;}
      continue;
    }
    if(st==='near'){if(moving){c.st='sit';c.timer=90;}continue;}
    if(st==='sit'){
      if(--c.timer<=0){if(d>140){c.st='return';c.pose='stand';}else c.timer=120;}
    }else if(st==='return'){
      const hx=c.home[0]-c.x,hy=c.home[1]-c.y;
      if(Math.hypot(hx,hy)<4){c.x=c.home[0];c.y=c.home[1];c.node=c.hn;c.prev=null;c.st='idle';c.timer=60+Math.random()*100;}
      else if(stepCat(c,Math.atan2(hy,hx)+Math.sin(T/50+i)*.2,.7*rs,false)){c.mv=true;c.ph+=.23*rs;}
      else{c.st='sit';c.timer=200;}
    }
    if(c.st!=='sit'&&c.st!=='return'&&c.st!=='idle'&&c.st!=='walk')continue;
    if(still>=180&&c.cool<=0&&!modalOpen&&d<250&&d>58&&(T+i)%10===0&&clearLine(c.x,c.y,me.x,me.y)){c.st='approach';c.pose='stand';c.pz=0;}
  }
}

const SPOTS=[[300,395,0],[690,395,0],[560,300,0],[400,520,0],[215,345,0],[800,545,0],[120,430,0],[430,285,0],[368,102,48],[728,102,48],[768,102,48],[655,398,86],[452,178,103]];
const birds=[3,9,5,12].map((s,i)=>({x:SPOTS[s][0],y:SPOTS[s][1],z:SPOTS[s][2],spot:s,st:'idle',t:30+i*25,dir:i%2?-1:1,kind:i%2,peck:0,fl:0,age:0,p:0,len:1,sx:0,sy:0,sz:0,tx:0,ty:0,tz:0,exit:false}));
const BE=birds.map(b=>[0,()=>drawBird(b)]);
let bAllow=birds.length;
function birdsAllowed(){let n=season==='winter'?3:4;if(light.dark>.7)return 0;if(light.dark>.35)n=1;if(W8.rain>.4||W8.snow>.4)n=Math.min(n,1);return n;}
function spotFree(k,x,y){
  for(let i=0;i<birds.length;i++)if(birds[i].spot===k&&birds[i].st!=='away')return false;
  const s=SPOTS[k];
  for(let i=0;i<cats.length;i++)if(Math.hypot(s[0]-cats[i].x,s[1]-cats[i].y)<120)return false;
  return Math.hypot(s[0]-me.x,s[1]-me.y)>110&&Math.hypot(s[0]-x,s[1]-y)>110;
}
function launch(b,tx,ty,tz,spot,exit){b.sx=b.x;b.sy=b.y;b.sz=b.z;b.tx=tx;b.ty=ty;b.tz=tz;b.len=Math.hypot(tx-b.x,ty-b.y)+Math.abs(tz-b.z)||1;b.p=0;b.age=0;b.spot=spot;b.exit=exit;b.st='fly';b.dir=tx>=b.x?1:-1;}
function takeoff(b,fx,fy,scare){
  const n=SPOTS.length,o=Math.floor(Math.random()*n);
  if(!scare||Math.random()>.35)for(let j=0;j<n;j++){const k=(o+j)%n,s=SPOTS[k];
    if(spotFree(k,b.x,b.y)&&(!scare||(s[0]-b.x)*(b.x-fx)+(s[1]-b.y)*(b.y-fy)>0&&Math.hypot(s[0]-fx,s[1]-fy)>Math.max(140,Math.hypot(b.x-fx,b.y-fy)+80))){launch(b,s[0],s[1],s[2],k,false);return;}}
  if(!scare)return;
  let ux=b.x-fx,uy=b.y-fy;const l=Math.hypot(ux,uy);if(l<1){ux=Math.random()-.5;uy=-.3;}else{ux/=l;uy/=l;}
  launch(b,b.x+ux*1200,b.y+uy*500,95,-1,true);
}
function updateBirds(){
  if(T%30===0)bAllow=birdsAllowed();
  const rs=REDUCED?.55:1;
  for(let i=0;i<birds.length;i++){
    const b=birds[i];BE[i][0]=b.st==='fly'?b.y+260:b.st==='away'?-1:b.y+1;
    if(b.st==='away'){
      if(--b.t<=0){let sp=-1;
        if(i<bAllow){const o=Math.floor(Math.random()*SPOTS.length);for(let j=0;j<SPOTS.length&&sp<0;j++){const k=(o+j)%SPOTS.length;if(spotFree(k,SPOTS[k][0]<480?-30:990,SPOTS[k][1]))sp=k;}}
        if(sp<0)b.t=90;else{const s=SPOTS[sp];b.x=s[0]<480?-30:990;b.y=s[1]+(Math.random()-.5)*60;b.z=70;launch(b,s[0],s[1],s[2],sp,false);}}
      continue;
    }
    if(b.st==='fly'){
      b.age++;b.fl+=b.age<20?1.5:1;
      b.p+=3.2*rs*(.5+Math.min(.5,b.age/25))/b.len;
      const p=Math.min(1,b.p);b.x=b.sx+(b.tx-b.sx)*p;b.y=b.sy+(b.ty-b.sy)*p;
      b.z=b.exit?b.sz+(b.tz-b.sz)*Math.min(1,b.age/60):b.sz+(b.tz-b.sz)*p+Math.sin(Math.PI*p)*28+Math.min(16,b.age*1.4)*(1-p);
      if(b.exit){if(b.p>=1||b.x<-20||b.x>980||b.y-b.z<-30||b.y>640){b.st='away';b.t=1200+Math.random()*1200;b.spot=-1;}}
      else if(b.p>=1){b.st='idle';b.z=b.tz;b.t=60+Math.random()*120;}
      continue;
    }
    for(let j=0;j<cats.length&&b.st!=='fly';j++)if(Math.hypot(b.x-cats[j].x,b.y-cats[j].y)<60)takeoff(b,cats[j].x,cats[j].y,true);
    if(b.st!=='fly'&&Math.hypot(b.x-me.x,b.y-me.y)<50)takeoff(b,me.x,me.y,true);
    if(b.st==='fly')continue;
    if(i>=bAllow){takeoff(b,b.x,b.y,true);continue;}
    b.t--;
    if(b.st==='idle'){b.peck=Math.max(0,b.peck-1);
      if(b.t<=0){const r=Math.random(),g0=b.z===0;
        if(r<.14)takeoff(b,b.x,b.y,false);
        else if(g0&&r<.5){b.peck=20;b.t=30+Math.random()*30;}
        else if(g0){b.st='hop';b.hp=0;b.sx=b.x;b.sy=b.y;b.tx=Math.max(90,Math.min(870,b.x+(Math.random()-.5)*60));b.ty=Math.max(250,Math.min(540,b.y+(Math.random()-.5)*40));b.dir=b.tx>=b.x?1:-1;}
        else b.t=60+Math.random()*120;}}
    else{b.hp++;const p=Math.min(1,b.hp/14);b.x=b.sx+(b.tx-b.sx)*p;b.y=b.sy+(b.ty-b.sy)*p;b.z=Math.sin(Math.PI*p)*7;if(p>=1){b.st='idle';b.z=0;b.t=18+Math.random()*50;}}
  }
}
function drawBird(b){
  if(b.st==='away')return;
  const x=b.x,z=b.z,d=b.dir,fly=b.st==='fly',yy=b.y-z;
  const bodyC=b.kind?'#7fa8d8':'#93654a',chest=b.kind?'#f2d85a':'#f08a3a',headC=b.kind?'#fbfbf4':'#93654a';
  const pk=b.peck>0?Math.sin(b.peck/20*Math.PI)*5:0;
  ell(x,b.y+1,Math.max(3,10-z*.12),Math.max(1.5,3.2-z*.04),'rgba(20,45,35,.22)');
  g.save();if(fly&&z>8){const s=1-Math.min(.25,z*.0028);g.translate(x,yy);g.scale(s,s);g.translate(-x,-yy);}
  if(!fly){line(x-2,yy-4,x-2,yy,'#5a4030',1.6);line(x+3,yy-4,x+3,yy,'#5a4030',1.6);}
  F(()=>{g.moveTo(x-d*7,yy-10);g.lineTo(x-d*18,yy-(fly?9:13));g.lineTo(x-d*17,yy-6);g.lineTo(x-d*6,yy-6);g.closePath();},dk(bodyC,.25),false);
  ell(x,yy-9,9.5,8,bodyC);ell(x+d*4.2,yy-7.5,6,6.5,chest);ell(x+d*2,yy-4,5,3,lt(chest,.35),false);
  if(fly){const f=REDUCED?.7:Math.sin(b.fl*.65);ell(x-d*1,yy-13-f*6,8.5,3+Math.abs(f)*5.5,dk(bodyC,.2),false,-d*.5+f*.6);}
  else ell(x-d*2,yy-9.5,6.5,3.6,dk(bodyC,.2),false,-d*.3);
  circ(x+d*7,yy-16+pk,5.9,headC);
  if(b.kind){ell(x+d*7,yy-19.5+pk,5.8,2.6,'#5f89c4',false);line(x+d*3,yy-16.5+pk,x+d*10.5,yy-16.5+pk,'#2f3a50',1.2);}
  F(()=>{g.moveTo(x+d*12,yy-16.8+pk);g.lineTo(x+d*16.5,yy-15.4+pk);g.lineTo(x+d*12,yy-14.2+pk);g.closePath();},'#f2b640',false);
  circ(x+d*8.8,yy-17.4+pk,1.3,'#222');circ(x+d*9.2,yy-17.9+pk,.45,'#fff');
  g.restore();
}
if(import.meta.env?.DEV)window.__crit={cats,birds,me,catOK,inLM,SPOTS,get still(){return still;}};
function butterflies(){if(season!=='spring'&&!polTn)return;bf.forEach(b=>{if(b.off||(!b.tmp&&season!=='spring'))return;if(b.v){polBf(b);if(b.off)return;}else{b.a+=.03*ST;b.x+=Math.cos(b.a*.7)*1.2*ST;b.y+=Math.sin(b.a*1.1)*.9*ST;if(b.x<60)b.x=880;if(b.x>900)b.x=70;}const f=Math.abs(Math.sin(T/(b.v===2?9:5)+b.a))*(b.v===2?5:7);ell(b.x-f/2,b.y,f+1,5,b.c);ell(b.x+f/2,b.y,f+1,5,b.c);line(b.x,b.y-4,b.x,b.y+4,'#3b2a28',2);});}

// ---------- weather ----------
const POOL={rain:280,snow:130,petals:130};
let parts={},ST=1; // ST: frames since the last draw, so particles keep their speed at a lower frame rate
function reset(){for(const k in POOL)parts[k]=Array.from({length:POOL[k]},()=>({x:Math.random()*W,y:Math.random()*H,v:Math.random()*.6+.7,p:Math.random()*6}));}
const W8={sun:0,rain:0,snow:0,petals:0,fog:0}; // 0..1 intensity per state; the current state fades in, the others out
function wx(S){
  const sm=k=>k*k*(3-2*k),cnt=(k,key)=>Math.ceil(POOL[key]*k*PM);
  let k=sm(W8.rain);
  if(k>.01){g.save();g.globalAlpha=k;g.fillStyle='rgba(40,60,100,.22)';g.fillRect(0,0,W,H);g.strokeStyle='rgba(205,228,255,.85)';g.lineWidth=1.6;for(let i=0,n=cnt(k,'rain');i<n;i++){const p=parts.rain[i];g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-3,p.y+12);g.stroke();p.y+=10*p.v*ST;p.x-=2*p.v*ST;if(p.y>H){p.y=-10;p.x=Math.random()*W+60;}}g.restore();}
  k=sm(W8.snow);
  if(k>.01){g.save();g.globalAlpha=k;g.fillStyle='rgba(120,140,190,.10)';g.fillRect(0,0,W,H);g.fillStyle='#fff';for(let i=0,n=cnt(k,'snow');i<n;i++){const p=parts.snow[i];g.beginPath();g.arc(p.x,p.y,2.2+p.v,0,7);g.fill();p.y+=1.1*p.v*ST;p.x+=Math.sin(T/30+p.p)*.6*ST;if(p.y>H){p.y=-4;p.x=Math.random()*W;}}g.restore();}
  k=sm(W8.petals);
  if(k>.01){const col=season==='autumn'?'#e68a3c':season==='winter'?'#fff':season==='summer'?'#ffd54a':'#f7b6cf';g.save();g.globalAlpha=k;for(let i=0,n=cnt(k,'petals');i<n;i++){const p=parts.petals[i];g.save();g.translate(p.x,p.y);g.rotate(T/20+p.p);ell(0,0,5.5,2.8,p.p>3&&season==='autumn'?'#cf5a30':col);g.restore();p.y+=1.1*p.v*ST;p.x+=(Math.sin(T/35+p.p)*1.1+.7)*ST;if(p.y>H||p.x>W){p.y=-6;p.x=Math.random()*W-80;}}g.restore();}
  k=sm(W8.sun);
  if(k>.01){g.save();g.globalAlpha=k;for(let i=0;i<(LV<2?5:0);i++){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(255,240,170,.28)');gr.addColorStop(1,'rgba(255,240,170,0)');g.fillStyle=gr;g.beginPath();g.moveTo(80+i*190,0);g.lineTo(150+i*190,0);g.lineTo(60+i*190+220,H);g.lineTo(i*190-40+220,H);g.fill();}g.restore();}
  k=sm(W8.fog);
  if(k>.01){g.save();g.globalAlpha=k;g.fillStyle='rgba(235,240,245,.3)';g.fillRect(0,0,W,H);for(let i=0;i<(LV<2?6:0);i++){const gr=g.createRadialGradient(0,0,0,0,0,160);const fx=((T/3+i*220)%(W+400))-200;g.save();g.translate(fx,80+i*90);g.scale(1.8,.35);gr.addColorStop(0,'rgba(250,252,255,.55)');gr.addColorStop(1,'rgba(250,252,255,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,160,0,7);g.fill();g.restore();}g.restore();}
}
let gp=null;
function grainPat(){if(!gp){gp=g.createPattern(grain,'repeat');if(KRES>1)gp.setTransform(new DOMMatrix().scale(1/KRES));}return gp;}
function finish(S){
  const fk=season+'F';
  if(!cache[fk]){
    const oc=document.createElement('canvas');oc.width=Math.ceil(W*KRES);oc.height=Math.ceil(H*KRES);const sg=g;g=oc.getContext('2d');g.scale(KRES,KRES);
    const gl=g.createRadialGradient(W*.5,40,10,W*.5,120,560);gl.addColorStop(0,S.glow);gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(0,0,W,H);
    if(S.tint){g.fillStyle=S.tint;g.fillRect(0,0,W,H);}
    const v=g.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(20,25,30,.32)');g.fillStyle=v;g.fillRect(0,0,W,H);
    g=sg;cache[fk]=oc;
  }
  g.drawImage(cache[fk],0,0,W,H);
  if(LV===0){g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.20;g.fillStyle=grainPat();g.fillRect(0,0,W,H);g.restore();}
}

// ---------- main ----------
const keys={};addEventListener('keydown',e=>{if(modalOpen||e.target.closest?.('#garden-actions'))return;if(e.key==='Enter'||e.key===' '){const l=nearest(60),it=l?null:nearestIx(60);if((l||it)&&!e.repeat){e.preventDefault();if(l)activate(l);else it.onClick();}return;}if(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]'))return;keys[e.key.toLowerCase()]=true;if(e.key.startsWith('Arrow'))e.preventDefault();});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
let built='';
function draw(){
  const S=SEASONS[season];
  if(!cache[season])cache[season]=buildGround(S);
  if(built!==season){populate(S);built=season;}
  g.drawImage(cache[season],0,0,W,H);
  if(season==='spring')meltOverlay(S);
  if(season==='autumn')leafOverlay(S);
  ixTick(NOW);
  const things=[
    [160,()=>house(250,160,S)],[108,()=>cachedTree(590,122,.9,S,2)],[392,()=>cachedTree(72,392,1.15,S,3)],[515,()=>cachedTree(95,525,1.1,S,4)],[285,()=>cachedTree(872,285,1.05,S,5)],
    [178,()=>shed(480,178,S)],[398,()=>clothesline(S)],
    [212,()=>table(182,212,S)],[230,()=>chair(132,230,S)],[478,()=>easel(762,478,S)],
    [490,()=>glasshouse(210,478,S)],[484,()=>gardenLamp(312,484)],[505,()=>mailbox(590,505,S)],    [290,()=>{if(snow())snowman(630,290);}],
    [me.y,()=>player()],
  ].concat(PL,season==='autumn'?SP.map(p=>[p.y,()=>pumpkin(p.x,p.y,p.s,p)]):[],cats.map(c=>[c.y+1,()=>drawKitty(c)]),BE).sort((a,b)=>a[0]-b[0]);
  things.forEach(o=>o[1]());
  fxDraw();
  // back fence peeking (only a hint, mostly hidden by foliage)
  fence(S,false);
  bike(700,570,S);
  signpost(320,597,S);
  butterflies();drawBees();
  frameCached(S);finish(S);wx(S);daylight();landmarkFx();ixFx();
}
let lastDraw=0,onscreen=true,drawCount=0;
function loop(now){
  requestAnimationFrame(loop);
  T++;
  if(T%30===1)updateLight();
  directWeather();
  updateCats();
  updateBirds();
  if(modalOpen)for(const k in keys)keys[k]=false;
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  if(dx||dy||modalOpen)goal=null;
  if(!dx&&!dy&&goal){const gx=goal.x-me.x,gy=goal.y-me.y,gd=Math.hypot(gx,gy);if(gd<3)arrive();else{dx=gx/gd;dy=gy/gd;}}
  if(dx||dy){const l=Math.hypot(dx,dy);let nx=me.x+dx/l*2.6,ny=me.y+dy/l*2.6;nx=Math.max(80,Math.min(880,nx));ny=Math.max(130,Math.min(556,ny));
    const ox=me.x,oy=me.y;
    if(!blocked(nx,ny)){me.x=nx;me.y=ny;}else if(!blocked(me.x,ny))me.y=ny;else if(!blocked(nx,me.y))me.x=nx;
    if(goal){stuck=Math.hypot(me.x-ox,me.y-oy)<1.2?stuck+1:0;if(stuck>8){stuck=0;arrive();}}
    if(Math.abs(dx)>=Math.abs(dy)&&dx){me.dir=dx>0?1:-1;me.face='side';}else if(dy)me.face=dy>0?'down':'up';me.step++;}else me.step=0;
  camera();
  if(document.hidden||!onscreen)return;
  now=now||performance.now();NOW=now;
  const iv=modalOpen?500:LV===0?0:LV===1?1000/30:(me.step>0||goal||now<busyUntil?50:100);
  if(iv&&now-lastDraw<iv-4)return;
  ST=lastDraw?Math.max(1,Math.min(6,(now-lastDraw)/16.7)):1;lastDraw=now;
  if(LV===0||drawCount%2===0)TS=T;
  draw();
  c.dataset.draws=++drawCount;
  probe(now);
}

// ---------- real season, weather and daylight (Tromso) ----------
const TZ='Europe/Oslo',LAT=69.6492,LON=18.9553;
const SEASON_OF=m=>m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter';
const MID={spring:'04-15',summer:'07-15',autumn:'10-15',winter:'01-15'};
function osloNow(){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const wall=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
  return{y:+p.year,mo:+p.month,d:+p.day,h:+p.hour+ +p.minute/60+ +p.second/3600,offH:(wall-Math.floor(Date.now()/1000)*1000)/3.6e6};
}
// solar elevation in degrees (NOAA approximation) for an Oslo wall-clock date/time
function sunElevation(y,mo,d,h,offH){
  const rad=Math.PI/180,doy=Math.round((Date.UTC(y,mo-1,d)-Date.UTC(y,0,0))/864e5);
  const gam=2*Math.PI/365*(doy-1+(h-offH-12)/24);
  const eqt=229.18*(.000075+.001868*Math.cos(gam)-.032077*Math.sin(gam)-.014615*Math.cos(2*gam)-.040849*Math.sin(2*gam));
  const decl=.006918-.399912*Math.cos(gam)+.070257*Math.sin(gam)-.006758*Math.cos(2*gam)+.000907*Math.sin(2*gam)-.002697*Math.cos(3*gam)+.00148*Math.sin(3*gam);
  const tst=((h-offH)*60+eqt+4*LON+1440*2)%1440,ha=(tst/4-180)*rad,la=LAT*rad;
  return Math.asin(Math.sin(la)*Math.sin(decl)+Math.cos(la)*Math.cos(decl)*Math.cos(ha))/rad;
}
const clamp01=x=>Math.max(0,Math.min(1,x));
const smooth01=x=>{x=clamp01(x);return x*x*(3-2*x);};
let light={dark:0,gold:0,cloud:0};
const QS=Object.hasOwn(SEASONS,Q.get('season'))?Q.get('season'):null;
const QW=['none','sun','rain','snow','petals','fog'].includes(Q.get('weather'))?Q.get('weather'):null;
const QT=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(Q.get('time')||'');
const QD=(()=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(Q.get('date')||'');if(!m)return null;const[y,mo,d]=m.slice(1).map(Number),t=new Date(Date.UTC(y,mo-1,d));return t.getUTCMonth()===mo-1&&t.getUTCDate()===d?[y,mo,d]:null;})();
const REDUCED=prefersReduced;
const osloOffset=(y,mo,d)=>+new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hourCycle:'h23',hour:'2-digit'}).format(Date.UTC(y,mo-1,d,12))-12;
let liveWeather={code:0,cloud:0,precip:0,snowfall:0,wind:0};
function updateLight(){
  const n=osloNow();let y=n.y,mo=n.mo,d=n.d,h=n.h;
  let offH=n.offH;
  if(QD){[y,mo,d]=QD;offH=osloOffset(y,mo,d);}
  else if(QS){mo=+MID[QS].slice(0,2);d=+MID[QS].slice(3);offH=osloOffset(y,mo,d);}
  if(QT)h=+QT[1]+ +QT[2]/60;
  const e=sunElevation(y,mo,d,h,offH);
  light.dark=smooth01((2-e)/16);
  light.gold=smooth01(1-Math.abs(e-2)/10)*(e>0?1:smooth01((e+6)/6));
  light.e=e;
  const ns=SEASON_OF(mo);
  if(!QS&&!QD&&ns!==season){season=ns;reset();}
}
function mapWeather(w){
  const c=w.code;
  if(c===45||c===48)return'fog';
  if(c>=71&&c<=77||c===85||c===86||w.snowfall>0)return'snow';
  if(c>=51&&c<=67||c>=80&&c<=82||c>=95||w.precip>0)return'rain';
  if(w.wind>=30&&season!=='winter')return'petals';
  if(c<=1&&w.cloud<30&&light.e>8)return'sun';
  return'none';
}
// Weather follows the live Tromso weather: the target state is the mapped live data and the shown state crossfades to it (~15 s).
const REFRESH=Math.max(2,+Q.get('weatherrefresh')||900)*1000; // test only: shortens the 15 min refetch and cache lifetime
const KEY='garden-weather',okW=w=>w&&['code','cloud','precip','snowfall','wind'].every(k=>Number.isFinite(w[k]));
let wlast=performance.now(),wready=false;
function directWeather(){
  const now=performance.now(),dt=Math.min(.1,(now-wlast)/1000);wlast=now;
  weather=REDUCED?'none':QW||mapWeather(liveWeather);
  if(!wready){for(const k in W8)W8[k]=k===weather?1:0;wready=true;}
  const rate=dt/15;
  for(const k in W8){const d=(k===weather?1:0)-W8[k];W8[k]+=Math.max(-rate,Math.min(rate,d));}
  if(Q.has('weatherrefresh'))c.dataset.weather=weather;
}
async function fetchWeather(){
  try{
    const c0=JSON.parse(localStorage.getItem(KEY)),age=Date.now()-(c0&&c0.t);
    if(okW(c0&&c0.w)){liveWeather=c0.w;if(Number.isFinite(age)&&age>=0&&age<REFRESH)return;}
  }catch(e){}
  try{
    const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+LAT+'&longitude='+LON+'&current=weather_code,cloud_cover,precipitation,snowfall,wind_speed_10m&timezone='+TZ);
    if(!r.ok)return;
    const j=(await r.json()).current;
    const w={code:j.weather_code,cloud:j.cloud_cover/100,precip:j.precipitation,snowfall:j.snowfall,wind:j.wind_speed_10m};
    if(!okW(w))return;
    liveWeather=w;
    localStorage.setItem(KEY,JSON.stringify({t:Date.now(),w}));
  }catch(e){}
}
const tick=()=>{if(!QW)fetchWeather();};

// day/night wash over the finished frame, then lamps and windows glow on top
function daylight(){
  const{dark,gold}=light,cloud=Math.max(W8.rain,W8.snow*.8,W8.fog*.7);
  if(cloud>.02&&dark<.5){g.fillStyle='rgba(150,160,175,'+(.09*cloud*(1-dark)).toFixed(3)+')';g.fillRect(0,0,W,H);}
  if(W8.sun>.02&&dark<.5){g.fillStyle='rgba(255,240,190,'+(.05*W8.sun*(1-dark)).toFixed(3)+')';g.fillRect(0,0,W,H);}
  if(gold>.01){g.fillStyle='rgba(255,150,60,'+(.15*gold).toFixed(3)+')';g.fillRect(0,0,W,H);
    g.save();g.globalCompositeOperation='multiply';g.fillStyle='rgba(255,190,130,'+(.35*gold).toFixed(3)+')';g.fillRect(0,0,W,H);g.restore();}
  if(dark>.01){g.save();g.globalCompositeOperation='multiply';
    const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,mixRgb([255,255,255],[160,166,220],dark));gr.addColorStop(1,mixRgb([255,255,255],[178,176,226],dark));
    g.fillStyle=gr;g.fillRect(0,0,W,H);
    g.globalCompositeOperation='screen';g.fillStyle='rgba(110,106,180,'+(.06*dark).toFixed(3)+')';g.fillRect(0,0,W,H);g.restore();}
  const hs=LT.house,ls=LT.lamp,a=autoGlow();
  if(a>0||hs.cur>.01||ls.cur>.01){
    const fl=REDUCED?1:1+.03*Math.sin(TS/15);
    g.save();
    const pool=(x,y,rx,ry,k,L)=>{const q=L?L.cur:a,z=L?L.sz:1;if(q<.01)return;g.globalAlpha=k*q*fl;g.drawImage(warmSprite,x-rx*z,y-ry*z,rx*2*z,ry*2*z);};
    pool(250,176,140,50,.3,hs);pool(182,150,90,40,.2,hs);pool(318,150,90,40,.2,hs);
    pool(210,500,130,44,.25);
    pool(290,98,70,70,.5,hs);pool(182,86,90,90,.5,hs);pool(318,86,90,90,.5,hs);
    pool(210,430,140,110,.14);pool(210,496,120,36,.14);
    pool(305,490,130,42,.6,ls);pool(280,445,100,80,.5,ls);pool(312,426,110,110,.6,ls);pool(312,426,30,30,.6,ls);
    g.restore();}
  g.save();pumpGlow();g.restore();
}
const warmSprite=(()=>{const o=document.createElement('canvas');o.width=o.height=128;const x=o.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,185,100,.7)');gr.addColorStop(.4,'rgba(255,170,90,.4)');gr.addColorStop(.75,'rgba(255,160,90,.12)');gr.addColorStop(1,'rgba(255,160,90,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);return o;})();
const mixRgb=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';

// ---------- landmarks: hover, proximity, click/tap/Enter open a book, paper, postcards or a link ----------
const DATA=JSON.parse(document.getElementById('garden-data').textContent);
let modalOpen=false,hover=null,goal=null,pending=null,stuck=0;
const MOB={on:false};
const board=(by,d,href)=>({r:d>0?[322,by,395,by+17]:[245,by,318,by+17],s:d>0?[407,by+8]:[233,by+8],href});
const LM=[
  {id:'notes',r:[152,158,198,184],s:[175,148],gallery:'notes'},
  {id:'glass',r:[120,336,300,490],s:[210,326],gallery:'art'},
  {id:'paint',r:[722,420,800,484],s:[762,412],gallery:'watercolours'},
  {id:'mail',r:[560,410,645,510],s:[590,402],gallery:'postcards'},
  {id:'research',...board(475,1),paper:'research'},{id:'outreach',...board(497,-1),paper:'outreach'},
  {id:'about',...board(519,1,'/'),paper:'about'},{id:'contact',...board(541,-1),paper:'contact'},
];
const lmDist=(l,x,y)=>Math.hypot(Math.max(l.r[0]-x,0,x-l.r[2]),Math.max(l.r[1]-y,0,y-l.r[3]));
function nearest(d){let best=null,bd=d;for(const l of LM){const k=lmDist(l,me.x,me.y);if(k<bd){bd=k;best=l;}}return best;}
function activate(l){if(l.paper)openPaper(l.paper);else if(l.gallery)openGallery(l.gallery);else location.href=l.href;}
const canvasPos=e=>{const b=c.getBoundingClientRect();return[(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height];};
// on small screens every landmark gets a hit area of at least ~44 css px
const lmAt=(x,y)=>{const sc=c.getBoundingClientRect().width/W;let best=null,bd=1e9;
  for(const l of LM){const px=MOB.on?Math.max(0,(44/sc-(l.r[2]-l.r[0]))/2):0,py=MOB.on?Math.max(0,(44/sc-(l.r[3]-l.r[1]))/2):0;
    if(x>=l.r[0]-px&&x<=l.r[2]+px&&y>=l.r[1]-py&&y<=l.r[3]+py){const d=Math.hypot(x-(l.r[0]+l.r[2])/2,y-(l.r[1]+l.r[3])/2);if(d<bd){bd=d;best=l;}}}
  return best;};
c.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const[x,y]=canvasPos(e);hover=lmAt(x,y);const it=hover?null:ixAt(x,y);hoverIx=it&&it.afford?it:null;c.style.cursor=hover||hoverIx?'pointer':'';});
c.addEventListener('pointerleave',()=>{hover=null;hoverIx=null;c.style.cursor='';});
c.addEventListener('click',e=>{const[x,y]=canvasPos(e),l=lmAt(x,y),it=l||modalOpen?null:ixAt(x,y);
  if(it){it.onClick();return;}
  if(!(MOB.on||e.pointerType==='touch')){if(l)activate(l);return;}
  if(modalOpen)return;
  if(l){if(lmDist(l,me.x,me.y)<=60){goal=null;activate(l);}else{pending=l;goal={x:Math.max(80,Math.min(880,Math.max(l.r[0],Math.min(l.r[2],me.x)))),y:Math.max(130,Math.min(556,Math.max(l.r[1],Math.min(l.r[3]+16,me.y))))};}}
  else{pending=null;goal={x:Math.max(80,Math.min(880,x)),y:Math.max(130,Math.min(556,y))};}});
// tap-to-walk: the avatar walks to the tapped spot; tapping a far landmark walks up to it and opens it on arrival
function arrive(){goal=null;const l=pending;pending=null;if(l&&!modalOpen&&lmDist(l,me.x,me.y)<=60)activate(l);}
const glowSprite=(()=>{const o=document.createElement('canvas');o.width=o.height=32;const x=o.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,236,160,.9)');gr.addColorStop(1,'rgba(255,236,160,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);return o;})();
function star(x,y,r,a,dot){if(a<=.01)return;if(LV===0){g.globalAlpha=a*.55;g.drawImage(glowSprite,x-r*2.2,y-r*2.2,r*4.4,r*4.4);}g.globalAlpha=a;
  const shape=m=>{g.beginPath();if(dot)g.arc(x,y,r*.45*m,0,7);else for(let i=0;i<8;i++){const k=(i%2?r*.3:r)*m,an=i*Math.PI/4-Math.PI/2;g.lineTo(x+Math.cos(an)*k,y+Math.sin(an)*k);}g.closePath();g.fill();};
  g.fillStyle='#f0a81c';shape(1.3);g.fillStyle='#fffbe0';shape(1);}
function landmarkFx(){
  const n=modalOpen?null:nearest(45);
  g.save();
  LM.forEach((l,i)=>{
    const on=l===hover||l===n;
    l.k=REDUCED?+on:(l.k||0)+((on?1:0)-(l.k||0))*.12;
    if(!l.p){const r=rng(i*97+3);l.p=Array.from({length:7},()=>({a:r()*6.283,u:Math.sqrt(r()),ph:r(),sp:.6+r()*.8,sz:3+r()*2.5,dot:r()<.35}));}
    const tw=REDUCED?.8:.55+.45*Math.sin(T/18+i*1.7);
    star(l.s[0],l.s[1],4+l.k*2.5,tw*(.6+.4*l.k));
    if(l.k<.02)return;
    const cx=(l.r[0]+l.r[2])/2,cy=(l.r[1]+l.r[3])/2,rx=(l.r[2]-l.r[0])*.42,ry=(l.r[3]-l.r[1])*.42;
    l.p.forEach((q,j)=>{
      const t=REDUCED?.5:(T/(110/q.sp)+q.ph)%1,vis=Math.min(1,Math.max(0,l.k*7-j));
      star(cx+Math.cos(q.a)*q.u*rx+(REDUCED?0:Math.sin(T/30+q.ph*9)*3),cy+Math.sin(q.a)*q.u*ry-(REDUCED?0:t*16),q.sz,Math.sin(Math.PI*t)*vis,q.dot);
    });
  });
  g.restore();
}
// ---------- interactions: small clickable things in the garden (all state lives for this visit only) ----------
// Register an interactable with ixAdd({...}) once at load (use enabled() to gate by season/state) or per populate with a `group` and ixDrop(group).
//   id, tier: 1 = small things (flowers, squirrels, pumpkins, snowman, lamps) beat tier 2 = big objects (trees, shed, clothesline, house lights); landmarks (LM) beat both; nearest centre wins inside a tier.
//   hit shape in scene coords: r:[x0,y0,x1,y1] | c:[x,y,radius] | bounds:()=>[x0,y0,x1,y1]|null (current rect; null = not hittable); el:true turns a rect into its inscribed ellipse.
//   enabled():bool, default true. onClick(): click, tap and Enter/Space when the avatar is within 60 px. update(now,dt) runs each drawn frame while enabled. draw() runs on the overlay pass above the daylight wash.
//   spark:[x,y]|()=>[x,y] sparkle spot (default: top of the shape). afford:false = clickable but no cursor, sparkle or keyboard trigger.
// Timing: use NOW (ms, rAF clock) and dt (s), never frame counts. Short effects call ixBusy(ms) each frame they are alive so static mode (~10 fps idle) redraws at 20 fps meanwhile.
// One-shot particles: fxSpawn(kind,x,y,vx,vy,life,{gv,gy,bn,sw,w,h,col,dl,vr,fz}) with kind leaf|petal|snow|acorn; fxN(n) scales a count (half in lite, fewer under reduced motion); drawn above the scene objects, below the fence.
let NOW=0,busyUntil=0,ixLast=0,IXDT=.016;
const IX=[];let hoverIx=null,nearIx=null;
const ixBusy=ms=>{busyUntil=Math.max(busyUntil,NOW+ms);};
const fxN=n=>Math.max(1,Math.round(n*(LV?.5:1)*(REDUCED?.5:1)));
function ixAdd(o){o.k=0;if(!o.enabled)o.enabled=()=>true;if(o.afford===undefined)o.afford=true;
  if(o.c){o.r=[o.c[0]-o.c[2],o.c[1]-o.c[2],o.c[0]+o.c[2],o.c[1]+o.c[2]];o.el=true;}
  o.rect=o.bounds||(()=>o.r);IX.push(o);return o;}
const ixDrop=group=>{for(let i=IX.length-1;i>=0;i--)if(IX[i].group===group)IX.splice(i,1);};
// hit test on scene coords; on small screens every shape gets at least ~44 css px on screen, like the landmarks
function ixAt(x,y){
  const sc=c.getBoundingClientRect().width/W;let best=null,bt=9,bd=1e9;
  for(let i=0;i<IX.length;i++){const it=IX[i];if(!it.enabled())continue;const r=it.rect();if(!r)continue;
    const hw=Math.max((r[2]-r[0])/2,MOB.on?22/sc:0),hh=Math.max((r[3]-r[1])/2,MOB.on?22/sc:0),cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2,u=(x-cx)/hw,v=(y-cy)/hh;
    if(it.el?u*u+v*v>1:Math.abs(u)>1||Math.abs(v)>1)continue;
    const d=Math.hypot(x-cx,y-cy);
    if(it.tier<bt||(it.tier===bt&&d<bd)){best=it;bt=it.tier;bd=d;}}
  return best;
}
function nearestIx(max){
  let best=null,bd=max;
  for(let i=0;i<IX.length;i++){const it=IX[i];if(!it.afford||!it.enabled())continue;const r=it.rect();if(!r)continue;
    const d=Math.hypot(Math.max(r[0]-me.x,0,me.x-r[2]),Math.max(r[1]-me.y,0,me.y-r[3]))+Math.hypot(me.x-(r[0]+r[2])/2,me.y-(r[1]+r[3])/2)*.01;
    if(d<bd){bd=d;best=it;}}
  return best;
}
function ixTick(now){
  const dt=IXDT=ixLast?Math.min(.1,Math.max(.001,(now-ixLast)/1000)):.016;ixLast=now;
  if(T%6===0)nearIx=modalOpen?null:nearestIx(60);
  for(let i=0;i<IX.length;i++){const it=IX[i];if(!it.enabled()){it.k=0;continue;}
    if(it.update)it.update(now,dt);
    if(it.afford){const on=it===hoverIx||it===nearIx;it.k=REDUCED?+on:it.k+((on?1:0)-it.k)*.14;}}
}
// soft little sparkle on hover or when the avatar is close; nothing at rest
function ixFx(){
  g.save();
  for(let i=0;i<IX.length;i++){const it=IX[i];if(!it.enabled())continue;
    if(it.draw){g.save();it.draw();g.restore();}
    if(it.k<.02)continue;
    const r=it.rect();if(!r)continue;
    const sp=typeof it.spark==='function'?it.spark():it.spark||[(r[0]+r[2])/2,r[1]-4],tw=REDUCED?.85:.75+.25*Math.sin(T/14+sp[0]);
    star(sp[0],sp[1],2.8+it.k*1.6,it.k*tw);
    for(let j=0;j<2;j++){const t=REDUCED?.5:(T/80+j*.5)%1;star(sp[0]+(j?7:-7)+(REDUCED?0:Math.sin(T/25+j*3)*2),sp[1]+4-t*9,1.8,Math.sin(Math.PI*t)*it.k,true);}}
  g.restore();
}
const FXP=Array.from({length:64},()=>({on:false,kind:'leaf',x:0,y:0,vx:0,vy:0,gv:0,life:1,age:0,dl:0,rot:0,vr:0,w:4,h:2.4,col:'#fff',gy:0,bn:0,sw:0,ph:0,fz:28}));
function fxSpawn(kind,x,y,vx,vy,life,o){
  let p=null;for(let i=0;i<FXP.length;i++)if(!FXP[i].on){p=FXP[i];break;}
  if(!p)return null;
  const k=REDUCED?1.5:1;o=o||{};
  p.on=true;p.kind=kind;p.x=x;p.y=y;p.vx=vx*k;p.vy=vy*k;p.life=life/(REDUCED?2:1);p.age=0;p.dl=o.dl||0;p.rot=Math.random()*6.28;p.vr=o.vr||0;
  p.w=o.w||4;p.h=o.h||2.4;p.col=o.col||'#fff';p.gv=(o.gv||0)*k*k;p.gy=o.gy||0;p.bn=o.bn||0;p.sw=o.sw||0;p.ph=Math.random()*6.28;p.fz=o.fz||28;
  return p;
}
function fxDraw(){
  const dt=IXDT;let any=false;
  for(let i=0;i<FXP.length;i++){const p=FXP[i];if(!p.on)continue;any=true;
    if(p.dl>0){p.dl-=dt;continue;}
    p.age+=dt;p.vy+=p.gv*dt;p.x+=(p.vx+(p.sw?Math.sin(p.age*3+p.ph)*p.sw:0))*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
    const acorn=p.kind==='acorn';
    if(p.gy&&p.y>=p.gy&&p.vy>0){if(p.bn>0){p.y=p.gy;p.vy*=-.42;p.vx*=.65;p.bn--;}else if(acorn){p.y=p.gy;p.vy=0;p.vx=0;}else{p.on=false;continue;}}
    if(p.age>=p.life){p.on=false;continue;}
    let a=Math.min(1,p.age/.15);
    a*=p.gy&&!acorn?Math.max(0,Math.min(1,(p.gy-p.y)/p.fz)):Math.max(0,Math.min(1,(p.life-p.age)/(acorn?.5:p.life*.3)));
    if(a<.02)continue;
    g.save();g.globalAlpha=a;g.translate(p.x,p.y);g.rotate(p.rot);
    if(p.kind==='snow'){ell(0,1,p.w,p.h*.85,'#bcd3ea');ell(0,0,p.w,p.h*.85,'#fff');}
    else if(acorn){ell(0,0,3,3.6,'#b8803e');ell(0,-2.6,3.6,1.9,'#7d5328');line(0,-4,0,-5.6,'#5d4a3a',1);}
    else ell(0,0,p.w,p.kind==='petal'?p.h*1.1:p.h,p.col);
    g.restore();}
  if(any)ixBusy(120);
}

// pumpkins: click toggles a carved face with a candle glow that grows with the dark
const PUMPS=[],SP=[{x:298,y:178,s:1},{x:319,y:184,s:.8},{x:283,y:190,s:.6},{x:337,y:181,s:.6},{x:428,y:530,s:1},{x:410,y:533,s:.65},{x:534,y:531,s:1},{x:552,y:535,s:.65}].map(p=>({...p,lit:0,f:0,t0:-1e9,busy:false}));
function addPump(p){PUMPS.push(p);
  ixAdd({id:'pumpkin',group:'pump',tier:1,c:[p.x,p.y-9*p.s,28],spark:[p.x,p.y-28*p.s],
    onClick(){p.lit=1-p.lit;p.t0=NOW;ixBusy(1200);
      for(let i=fxN(10);i>0;i--)fxSpawn('petal',p.x+(Math.random()-.5)*10*p.s,p.y-14*p.s,(Math.random()-.5)*90,-30-Math.random()*50,.5+Math.random()*.4,{gv:110,col:p.lit?'#ffd25a':'#ffb347',w:1.7,h:1.7});},
    update(now,dt){const d=p.lit-p.f;p.f=Math.abs(d)<.004?p.lit:p.f+d*(1-Math.exp(-dt/.14));p.busy=p.f!==p.lit||now-p.t0<500;if(p.busy)ixBusy(100);}});
  return p;}
function pumpGlow(){for(let i=0;i<PUMPS.length;i++){const p=PUMPS[i];if(p.f<.01)continue;
  const e=(NOW-p.t0)/1000,bu=e<.8?Math.exp(-e*4)*(REDUCED?.4:1):0,R=(34+14*light.dark+22*bu)*p.s,fl=REDUCED?1:1+.06*Math.sin(TS/7+p.x);g.globalAlpha=Math.min(1,p.f*(.5+.5*light.dark+.5*bu)*fl);g.drawImage(warmSprite,p.x-R,p.y-10*p.s-R*.8,R*2,R*1.6);
  g.globalAlpha=Math.min(1,p.f*(.2+.8*light.dark+.6*bu));pumpFace(p.x,p.y,p.s,'#ffe27a');}}
// lights: click flips the house or the garden lamp between on and off; auto (follows the dark) again when that matches the darkness
const LT={house:{mode:0,cur:-1,sz:1,dim:1},lamp:{mode:0,cur:-1,sz:1,dim:1}};
const autoGlow=()=>light.dark>.12?Math.min(1,(light.dark-.12)/.5):0;
function lightTick(L,dt){
  const aA=autoGlow(),tg=L.mode===2?0:L.mode===1?.6+.4*aA:aA,tz=L.mode===1?.62+.38*aA:1,td=L.mode===2?0:1;
  if(L.cur<0){L.cur=tg;L.sz=tz;L.dim=td;return;}
  const k=1-Math.exp(-dt/.13);L.cur+=(tg-L.cur)*k;L.sz+=(tz-L.sz)*k;L.dim+=(td-L.dim)*k;
  if(Math.abs(tg-L.cur)+Math.abs(td-L.dim)+Math.abs(tz-L.sz)>.004)ixBusy(100);else{L.cur=tg;L.sz=tz;L.dim=td;}
}
function lightToggle(L){const on=L.mode===1||(L.mode===0&&L.cur>.3),aA=autoGlow(),m=on?2:1;L.mode=(m===1&&aA>.5)||(m===2&&aA<.1)?0:m;ixBusy(700);}
ixAdd({id:'lights',tier:9,afford:false,bounds:()=>null,update:(now,dt)=>{lightTick(LT.house,dt);lightTick(LT.lamp,dt);}});
[[154,60,210,124],[290,60,346,124]].forEach(r=>ixAdd({id:'house-window',tier:2,r,spark:[(r[0]+r[2])/2,r[1]-2],onClick:()=>lightToggle(LT.house)}));
ixAdd({id:'house-lantern',tier:2,r:[278,80,302,112],el:true,spark:[290,76],onClick:()=>lightToggle(LT.house)});
ixAdd({id:'garden-lamp',tier:1,r:[298,402,326,450],el:true,spark:[312,398],onClick:()=>lightToggle(LT.lamp)});
// snowman: click cycles the scarf colour
const SCARF=[['#e85d4a','#c9453a','#f2cc5a'],['#2fa39a','#237f78','#f6e08a'],['#e8b13e','#c58f24','#fbf3dc'],['#f08cb4','#d06a94','#fff1b8'],['#8c6bd8','#6c4cb8','#f2cc5a']];
const snm={i:0,t0:-1e9};
ixAdd({id:'snowman',tier:1,r:[584,164,676,294],el:true,enabled:()=>season==='winter',spark:[630,152],
  onClick(){snm.i=(snm.i+1)%SCARF.length;snm.t0=NOW;ixBusy(1400);}});
if(import.meta.env?.DEV)window.__ix={IX,FXP,snm,LT,PUMPS,ixAt,get NOW(){return NOW;}};
// ---------- trees: click shakes a tree (leaves fall), and about 1 in 3 times a squirrel peeks out ----------
// A shaken tree is drawn live (not via its sprite) while it sways, then goes back to the cached sprite once the sway has died out.
const TRS={};
const sq={st:'off',k:-1,t0:0,born:0,dur:0,e:0,e0:0,mode:0,side:1,d:1,ox:0,oy:0,s:1,look:0,flick:0,hit:false,runner:false,rot:0,home:-1,tx:0,ty:0,x0:0,y0:0};
const easeBack=p=>{p=1-p;return 1-(p*p*p*2.2-p*p*1.2);};
const AUTUMN_LEAF=['#d9442f','#f08a2e','#f2c23e','#c8452f'];
function treeReg(k,x,y,s){
  if(TRS[k])return;
  const t=TRS[k]={x,y,s,t0:-1e9,on:false,dir:1};
  ixAdd({id:'tree-'+k,tier:2,r:[x-48*s,y-136*s,x+48*s,y+4],el:true,spark:[x,y-134*s],onClick(){treeShake(t,k);}});
}
function treeShake(t,k){
  t.t0=NOW;t.on=true;t.dir=Math.random()<.5?-1:1;ixBusy(1500);
  const wint=season==='winter',n=fxN(wint?10:24),col=season==='autumn'?AUTUMN_LEAF:SEASONS[season].leaf;
  for(let i=0;i<n;i++){
    const px=t.x+(Math.random()-.5)*84*t.s,py=t.y-(88+(Math.random()-.5)*56)*t.s,gy=t.y+Math.random()*18-2,dl=Math.random()*.7;
    if(wint){
      fxSpawn('snow',px,py,(Math.random()-.5)*18,0,3.5,{gv:150,gy,sw:4,w:3.4+Math.random()*3,h:3+Math.random()*2.4,vr:(Math.random()-.5)*3,dl,fz:6});
      const ft=Math.sqrt(2*Math.max(1,gy-py)/150);
      for(let j=0;j<2;j++)fxSpawn('snow',px,gy-2,(j?1:-1)*(18+Math.random()*22),-40,.5,{gv:230,w:2+Math.random(),h:1.8,dl:dl+ft});
    }else if(season==='spring')fxSpawn('petal',px,py,(Math.random()-.5)*26,0,4,{gv:26,gy,sw:20,w:4,h:2.8,col:'#f7b6cf',vr:(Math.random()-.5)*5,dl,fz:26});
    else fxSpawn('leaf',px,py,(Math.random()-.5)*26,0,4,{gv:30,gy,sw:20,w:6.5,h:3.4,col:col[i%col.length],vr:(Math.random()-.5)*5,dl,fz:26});
  }
  if(sq.st==='off'&&(k===sq.home||Math.random()<1/3)&&squirrelOK(t)){
    sq.st='wait';sq.k=k;sq.t0=NOW+650;sq.e=0;sq.runner=Math.random()<.75;sq.mode=sq.runner||Math.random()<.65?0:1;sq.side=Math.random()<.5?-1:1;sq.dur=4000+Math.random()*2000;
  }
}
function squirrelOK(t){
  if(light.dark>.6||W8.rain>.5||W8.snow>.5)return false;
  for(let i=0;i<cats.length;i++)if(Math.hypot(cats[i].x-t.x,cats[i].y-t.y)<40)return false;
  return true;
}
// returns the sway angle while a tree is shaking, else null
function shakeAng(k,x,y,s){
  treeReg(k,x,y,s);
  const t=TRS[k];if(!t.on)return null;
  const el=(NOW-t.t0)/1000;
  if(el>1.7){t.on=false;return null;}
  ixBusy(120);
  return t.dir*(REDUCED?.03:.085)*Math.sin(el*27)*Math.exp(-2.6*el);
}
ixAdd({id:'squirrel',tier:1,bounds:()=>sq.hit?[sq.ox-11*sq.s,sq.oy-38*sq.s,sq.ox+11*sq.s,sq.oy-4*sq.s]:null,el:true,
  update(now){
    if(sq.st==='off')return;
    const t=TRS[sq.k],el=now-sq.t0;
    if(sq.st==='wait'){if(el<0)return;sq.st='in';sq.t0=now;sq.born=now;return;}
    ixBusy(150);
    if(sq.st==='run'){const p=Math.min(1,el/sq.dur),b=REDUCED?0:Math.abs(Math.sin(el*.022))*4;
      sq.ox=sq.x0+(sq.tx-sq.x0)*p;sq.oy=sq.y0+(sq.ty-sq.y0)*p-b;sq.look=1;sq.flick=Math.sin(el*.03)*1.6;sq.rot=sq.d*.2;sq.s=t.s*.95;
      if(p>=1){sq.st='climb';sq.t0=now;}return;}
    if(sq.st==='climb'){const p=Math.min(1,el/520);sq.ox=t.x+sq.side*11*t.s;sq.oy=sq.ty-p*86*t.s;sq.rot=-sq.d*1.3;sq.flick=Math.sin(el*.03)*1.2;
      if(p>=1){sq.st='off';sq.hit=false;sq.e=0;sq.rot=0;sq.home=sq.k;}return;}
    if(sq.st==='in'){const p=Math.min(1,el/420);sq.e=easeBack(p);if(p>=1){sq.st='look';sq.t0=now;}}
    else if(sq.st==='look'){sq.e=1;if(sq.runner&&el>700&&squirrelRun())return;if(el>=sq.dur){sq.st='out';sq.t0=now;sq.e0=1;}}
    else{const p=Math.min(1,el/330);sq.e=sq.e0*(1-p*p);if(p>=1){sq.st='off';sq.hit=false;sq.e=0;return;}}
    const lt=now-sq.born,w=REDUCED?.0012:.0019,ph=(lt%1700)/1700;
    sq.look=Math.max(-1,Math.min(1,Math.sin(lt*w)*1.5));
    sq.flick=REDUCED?0:ph<.2?Math.sin(ph/.2*6.283)*(1-ph/.2):0;
    sq.s=t.s*.95;sq.d=sq.side;
    const e=Math.min(1,sq.e);
    if(sq.mode===0){sq.ox=t.x+sq.side*19*e*t.s;sq.oy=t.y-8*t.s;}
    else{sq.ox=t.x+sq.side*14*t.s;sq.oy=t.y-(88+36*e)*t.s;}
    sq.hit=e>.55&&sq.st!=='out';
  },
  onClick(){
    const t=TRS[sq.k];if(!t)return;
    fxSpawn('acorn',sq.ox+sq.d*6,sq.oy-14*sq.s,sq.d*(28+Math.random()*14),-70,6,{gv:420,gy:t.y+6+Math.random()*10,bn:2});
    sq.st='out';sq.t0=NOW;sq.e0=Math.min(1,sq.e);sq.hit=false;ixBusy(1000);
  }});
function squirrelRun(){
  const cand=Object.keys(TRS).filter(i=>+i!==sq.k).sort((a,b)=>Math.hypot(TRS[a].x-sq.ox,TRS[a].y-sq.oy)-Math.hypot(TRS[b].x-sq.ox,TRS[b].y-sq.oy));
  for(const i of cand){
    const t=TRS[i],dx=t.x-sq.ox,side=dx>0?-1:1,tx=t.x+side*19*t.s,ty=t.y-8*t.s,n=Math.ceil(Math.hypot(tx-sq.ox,ty-sq.oy)/10);
    let ok=true;for(let j=0;j<=n&&ok;j++)if(blocked(sq.ox+(tx-sq.ox)*j/n,sq.oy+(ty-sq.oy)*j/n))ok=false;
    if(!ok)continue;
    sq.runner=false;sq.d=tx>=sq.ox?1:-1;sq.k=+i;sq.side=side;sq.hit=false;sq.e=1;sq.mode=2;sq.t0=NOW;sq.x0=sq.ox;sq.y0=sq.oy;sq.tx=tx;sq.ty=ty;sq.dur=Math.hypot(tx-sq.ox,ty-sq.oy)/190*1000;
    if(REDUCED){sq.mode=0;sq.st='wait';sq.t0=NOW+300;sq.e=0;sq.dur=4000;sq.home=sq.k;}else sq.st='run';
    ixBusy(1000);return true;}
  return false;
}
function squirrelBehind(k,x,y){
  if(sq.k!==k||sq.st==='off'||sq.st==='wait'||sq.e<.02)return;
  g.save();
  if(sq.mode===0){g.beginPath();if(sq.d>0)g.rect(x,y-220,120,300);else g.rect(x-120,y-220,120,300);g.clip();}
  if(sq.rot){g.translate(sq.ox,sq.oy);g.rotate(sq.rot);g.translate(-sq.ox,-sq.oy);}
  drawSquirrel(sq.ox,sq.oy,sq.d,sq.s,sq.look,sq.flick);
  g.restore();
}
function drawSquirrel(ox,oy,d,sc,look,flick){
  const w=snow(),body=w?'#9a8a7c':'#b9653b',dark=w?'#6d6259':'#8c4626',belly=w?'#d8cfc4':'#f0d6b0',tail=w?'#b5a798':'#d58450',ink='#2a1c16';
  g.save();g.translate(ox,oy);g.scale(d*sc,sc);
  for(let i=0;i<8;i++){const t=i/7,a=(.85+.85*t)*Math.PI+flick*.2*t,r=4.2+t*3.4,px=-3+15*Math.cos(a),py=-20+15*Math.sin(a);ell(px,py,r*1.05,r,i%2?body:lt(body,.08),false,a);}
  for(let i=1;i<7;i++){const t=i/7,a=(.85+.85*t)*Math.PI+flick*.2*t,r=4.2+t*3.4;ell(-3+(15+r*.35)*Math.cos(a),-20+(15+r*.35)*Math.sin(a),r*.55,r*.45,tail,false,a);}
  ell(-1,-10,7.6,10.5,body);ell(-4,-6,6,6.4,dark);ell(2.4,-10,4.4,7,belly);
  const hx=2+look*2.2,hy=-27;
  ell(hx-3.4,hy-6.4,2.1,3.4,body,false,-.3);ell(hx+3.2,hy-6.4,2.1,3.4,body,false,.3);
  ell(hx-3.9,hy-10,1,2.5,dark,false,-.3);ell(hx+3.7,hy-10,1,2.5,dark,false,.3);
  circ(hx,hy,6.3,body);
  ell(hx+look*3.2+1.5,hy+2,3.6,2.8,belly);circ(hx+look*4.6+2.6,hy+.6,1,ink);
  const ex=hx+look*3.2;
  circ(ex+2.6,hy-1.6,1.2,ink);circ(ex+3,hy-2,.4,'#fff');
  if(Math.abs(look)<.75){circ(ex-2.6,hy-1.6,1.2,ink);circ(ex-2.2,hy-2,.4,'#fff');}
  ell(4.4,-12.5,1.9,1.5,dark);ell(7.4,-11.5,1.9,1.5,dark);
  g.restore();
}
// ---------- scenery: spring melt, clothesline gust, shed door (state lives for this visit only) ----------
const smoothStep=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const backOut=x=>{x=Math.max(0,Math.min(1,x))-1;return 1+2.7*x*x*x+1.7*x*x;};
// Spring patches are generated once (same layout as before), drawn into the cached ground at t=0, and when clicked erased from the cache
// (repainted from springBase, the ground without patches), animated as a live overlay and baked back at t=1 (P.s: 0 snow, 1 melting, 2 melted).
const PATCH=[];let springBase=null;
const MELT_MS=()=>REDUCED?700:2000;
function genPatches(S){
  const r=rng(91);let n=0;MELT.length=0;PATCH.length=0;
  while(PATCH.length<8&&n++<1500){const rx=40+r()*32,ry=rx*.5,x=90+r()*780,y=130+r()*400;if(!free(x,y,rx*.7))continue;
    const sd=Math.round(r()*999),m=[x,y,rx*.9];MELT.push(m);
    const P={x,y,rx,ry,sd,m,s:0,t0:0,holes:[],crumbs:[],drops:[],pud:null,fl:[]};
    for(let j=0,nh=4+Math.floor(r()*3);j<nh;j++)P.holes.push({x:x+(r()-.5)*rx*1.1,y:y+(r()-.5)*ry*.9,w:3+r()*7,h:2+r()*3});
    if(r()>.3){const sg=r()>.5?1:-1;P.pud={x:x+sg*rx*.9,y:y+ry*.6,w:13+r()*5};}
    for(let j=0;j<7;j++){const a=r()*6.28,dx=Math.cos(a)*(rx+6+r()*10),dy=Math.sin(a)*(ry+4+r()*8);P.crumbs.push({x:x+dx,y:y+dy,w:2+r()*3,h:1.4+r()*1.4});}
    for(let j=0;j<4;j++){const sx=x+(r()-.5)*rx*2.4,sy=y+ry+6+r()*14;if(!free(sx,sy,6))continue;P.drops.push({x:sx,y:sy});}
    const q=rng(sd+13);
    for(let j=0,nf=12+Math.floor(q()*4);j<nf;j++){const fx=x+(q()-.5)*rx*2,fy=y+(q()-.5)*ry*1.7+4;if(dPath(fx,fy)<28||fx<80||fx>880)continue;P.fl.push({x:fx,y:fy,k:Math.floor(q()*5),d:.3+q()*.55,h:10+q()*4});}
    P.fl.sort((a,b)=>a.y-b.y);
    P.box=[x-rx-36,y-ry-26,x+rx+36,y+ry+44];
    ixAdd({id:'melt'+PATCH.length,tier:1,group:'melt',el:true,r:[x-rx-6,y-ry-6,x+rx+6,y+ry+22],spark:[x,y-ry-8],enabled:()=>season==='spring'&&P.s===0,onClick:()=>meltStart(P)});
    PATCH.push(P);}
}
const CROCUS=['#9b6fd6','#f2c23e','#fbf7ff'];
function drawFlower(f,s){
  g.save();g.translate(f.x,f.y);g.scale(s*1.3,s*1.3);
  if(f.k===0){line(0,0,0,-f.h,'#5f9a50',1.8);leaf(0,0,9,2.2,-.4,'#6aad5a');leaf(0,0,8,2,.4,'#5f9a50');line(0,-f.h,2,-f.h-3,'#5f9a50',1.4);ell(2.5,-f.h,2.4,3.8,'#fff');circ(2.5,-f.h+2.4,.9,'#8ac17a');}
  else if(f.k<4){const col=CROCUS[f.k-1];leaf(0,0,10,1.9,-.28,'#6aad5a');leaf(0,0,9,1.8,.3,'#5f9a50');line(0,0,0,-f.h*.6,'#78b86a',1.6);
    F(()=>{g.moveTo(-3.2,-f.h*.6);g.quadraticCurveTo(-4.4,-f.h*.6-7,0,-f.h*.6-8.5);g.quadraticCurveTo(4.4,-f.h*.6-7,3.2,-f.h*.6);g.closePath();},col,false);
    line(0,-f.h*.6-1,0,-f.h*.6-7,f.k===2?'#d9a428':'rgba(255,255,255,.55)',1.1);if(f.k===1)circ(0,-f.h*.6-3,1,'#f2c23e');}
  else{leaf(0,0,7,2,-.6,'#6aad5a');leaf(0,0,8,2,0,'#7cc576');leaf(0,0,7,2,.6,'#5f9a50');}
  g.restore();
}
// t: 0 = the original half-melted look, 1 = melted with flowers
function drawPatch(P,S,t){
  const{x,y,rx,ry,sd}=P,ks=1-smoothStep(t/.85),kr=1-smoothStep(t/.95);
  if(kr>.01){g.globalAlpha=.5*kr;g.fillStyle=dk(S.grass,.4);g.beginPath();blobPath(x,y+2,(rx+8)*(.4+.6*kr),(ry+6)*(.4+.6*kr),rng(sd));g.fill();g.globalAlpha=1;}
  if(ks>.01){g.fillStyle='#bfd2e4';g.beginPath();blobPath(x,y+3*ks,rx*ks,ry*ks,rng(sd));g.fill();
    g.fillStyle='#f4f8fb';g.beginPath();blobPath(x,y,rx*.96*ks,ry*.92*ks,rng(sd));g.fill();}
  const ha=1-smoothStep((t-.15)/.7),gh=1+1.8*smoothStep(t/.8);
  if(ha>.01){g.globalAlpha=ha;for(const h of P.holes){const hx=x+(h.x-x)*gh,hy=y+(h.y-y)*gh,hw=h.w*gh,hh=h.h*gh;
    g.fillStyle=dk(S.grass,.3);g.beginPath();g.ellipse(hx,hy+1,hw+1.5,hh+1.5,0,0,7);g.fill();g.fillStyle=dk(S.grass,.05);g.beginPath();g.ellipse(hx,hy,hw,hh,0,0,7);g.fill();
    if(t<.3){g.strokeStyle=S.tuft;g.lineWidth=1.6;[-2,1].forEach(o=>{g.beginPath();g.moveTo(hx+o,hy);g.lineTo(hx+o*2,hy-5);g.stroke();});}}g.globalAlpha=1;}
  if(t>.3){const L=5*smoothStep((t-.3)/.7);g.strokeStyle=S.tuft;g.lineWidth=1.6;g.lineCap='round';for(const h of P.holes)[-2,1].forEach(o=>{g.beginPath();g.moveTo(h.x+o,h.y);g.lineTo(h.x+o*2,h.y-L);g.stroke();});}
  const u=P.pud?(t<.4?1+.4*t/.4:1.4*(1-(t-.4)/.5)):0;
  if(u>.02){const p=P.pud;ell(p.x,p.y,p.w*u,5*u,S.water);ell(p.x-3*u,p.y-1.5*u,6*u,1.8*u,'rgba(255,255,255,.7)');}
  if(ks>.05)for(const q of P.crumbs)ell(x+(q.x-x)*ks,y+(q.y-y)*ks,q.w*ks,q.h*ks,'#f4f8fb');
  for(const d of P.drops){line(d.x,d.y,d.x+1,d.y-12,'#5f9a50',1.8);leaf(d.x,d.y,10,2.4,-.35,'#6aad5a');leaf(d.x,d.y,9,2.2,.4,'#5f9a50');line(d.x+1,d.y-12,d.x+3,d.y-15,'#5f9a50',1.5);ell(d.x+3.5,d.y-12,2.6,4,'#fff');circ(d.x+3.5,d.y-9.5,1,'#8ac17a');}
  if(t>.3)for(const f of P.fl){const s=backOut((t-f.d)/.28);if(s>.01)drawFlower(f,s);}
}
function sceneryBakeSpring(S){
  if(!PATCH.length)genPatches(S);
  const b=document.createElement('canvas');b.width=g.canvas.width;b.height=g.canvas.height;b.getContext('2d').drawImage(g.canvas,0,0);springBase=b;
  for(const P of PATCH)if(P.s!==1)drawPatch(P,S,P.s===2?1:0);
}
// repaint a box of the cached spring ground from the base, then the other patches over it
function repaintBox(P,S){
  const cv=cache.spring;if(!cv||!springBase)return;
  const cx=cv.getContext('2d'),bx=P.box,k=KRES,og=g;
  cx.save();cx.setTransform(1,0,0,1,0,0);cx.beginPath();cx.rect(bx[0]*k,bx[1]*k,(bx[2]-bx[0])*k,(bx[3]-bx[1])*k);cx.clip();cx.drawImage(springBase,0,0);cx.restore();
  g=cx;cx.save();cx.beginPath();cx.rect(bx[0],bx[1],bx[2]-bx[0],bx[3]-bx[1]);cx.clip();
  for(const Q of PATCH)if(Q!==P&&Q.s!==1&&Q.box[0]<bx[2]&&Q.box[2]>bx[0]&&Q.box[1]<bx[3]&&Q.box[3]>bx[1])drawPatch(Q,S,Q.s===2?1:0);
  cx.restore();g=og;
}
function meltStart(P){
  const S=SEASONS.spring;P.s=1;P.t0=NOW;
  const i=MELT.indexOf(P.m);if(i>=0)MELT.splice(i,1);
  repaintBox(P,S);ixBusy(MELT_MS()+200);
  for(let j=0,n=fxN(6);j<n;j++)fxSpawn('petal',P.x+(Math.random()-.5)*P.rx,P.y+(Math.random()-.5)*P.ry,(Math.random()-.5)*30,-40-Math.random()*30,1.5,{gv:70,col:CROCUS[j%3],w:2.4,h:1.6,vr:3,dl:.4+Math.random()*1.2});
}
function meltOverlay(S){
  for(const P of PATCH){if(P.s!==1)continue;
    const u=(NOW-P.t0)/MELT_MS();
    if(u>=1){P.s=2;const og=g,cx=cache.spring&&cache.spring.getContext('2d');if(cx){g=cx;drawPatch(P,S,1);g=og;}drawPatch(P,S,1);continue;}
    drawPatch(P,S,Math.max(0,u));ixBusy(100);}
}
// Autumn leaf piles mirror the spring patches: baked into the cached ground, cleared on click (L.s: 0 pile, 1 scattering, 2 cleared).
let autumnBase=null;
function genLeaves(S){
  const r=rng(57);let n=0;LPILE.length=0;
  while(LPILE.length<6&&n++<1500){const rx=24+r()*12,ry=rx*.6,x=140+r()*680,y=190+r()*310;
    if(!free(x,y,rx*.9)||LPILE.some(o=>Math.hypot(o.x-x,(o.y-y)*1.5)<rx*3.2))continue;
    const L={x,y,rx,ry,s:0,t0:0,lv:[],box:[x-rx-40,y-ry-50,x+rx+40,y+ry+50]};
    for(let j=0;j<34;j++){const a=r()*6.28,d=Math.sqrt(r());L.lv.push({dx:Math.cos(a)*d*rx,dy:Math.sin(a)*d*ry-d*3,w:4.2+r()*2.6,h:2.2+r()*1.2,rot:r()*6.28,col:S.leaf[j%3],ox:Math.cos(a),oy:Math.sin(a)});}
    ixAdd({id:'leaf'+LPILE.length,tier:1,group:'leaf',el:true,r:[x-rx-4,y-ry-10,x+rx+4,y+ry+6],spark:[x,y-ry-10],enabled:()=>season==='autumn'&&L.s===0,onClick:()=>leafClear(L)});
    LPILE.push(L);}
}
function drawPile(L,S,t){
  const k=smoothStep(t);
  if(k<.99){g.globalAlpha=.4*(1-k);g.fillStyle=dk(S.grass,.4);g.beginPath();g.ellipse(L.x,L.y+3,L.rx+5,L.ry+4,0,0,7);g.fill();g.globalAlpha=1-k;}
  for(const q of L.lv){ell(L.x+q.dx*(1+1.8*k)+q.ox*k*18,L.y+q.dy*(1+1.8*k)-Math.sin(k*Math.PI)*16,q.w,q.h,q.col,false,q.rot+k*3);}
  g.globalAlpha=1;
}
function leafBake(S){
  if(!LPILE.length)genLeaves(S);
  const b=document.createElement('canvas');b.width=g.canvas.width;b.height=g.canvas.height;b.getContext('2d').drawImage(g.canvas,0,0);autumnBase=b;
  for(const L of LPILE)if(L.s===0)drawPile(L,S,0);
}
function leafClear(L){
  const S=SEASONS.autumn;L.s=1;L.t0=NOW;
  const cv=cache.autumn;
  if(cv&&autumnBase){const cx=cv.getContext('2d'),bx=L.box,k=KRES,og=g;
    cx.save();cx.setTransform(1,0,0,1,0,0);cx.beginPath();cx.rect(bx[0]*k,bx[1]*k,(bx[2]-bx[0])*k,(bx[3]-bx[1])*k);cx.clip();cx.drawImage(autumnBase,0,0);cx.restore();
    g=cx;cx.save();cx.beginPath();cx.rect(bx[0],bx[1],bx[2]-bx[0],bx[3]-bx[1]);cx.clip();
    for(const Q of LPILE)if(Q.s===0&&Q.box[0]<bx[2]&&Q.box[2]>bx[0]&&Q.box[1]<bx[3]&&Q.box[3]>bx[1])drawPile(Q,S,0);
    cx.restore();g=og;}
  ixBusy(MELT_MS()+200);
  for(let i=0,n=fxN(8);i<n;i++)fxSpawn('leaf',L.x+(Math.random()-.5)*L.rx,L.y+(Math.random()-.5)*L.ry,(Math.random()-.5)*80,-40-Math.random()*40,2+Math.random(),{gv:55,gy:L.y+L.ry+4+Math.random()*10,sw:22,w:5,h:2.8,col:S.leaf[i%3],vr:(Math.random()-.5)*6,dl:Math.random()*.3});
}
function leafOverlay(S){
  for(const L of LPILE){if(L.s!==1)continue;
    const u=(NOW-L.t0)/MELT_MS();
    if(u>=1){L.s=2;continue;}
    drawPile(L,S,Math.max(0,u));ixBusy(100);}
}
if(import.meta.env?.DEV)window.__scn={PATCH,MELT,get cache(){return cache;}};

// clothesline: a click starts a gust; each piece swings with a damped angle on top of sway(), the line bounces, and a sock may come loose
const cl={t0:-1e9,amp:0,dir:1};
const sk={on:false,x:0,y:0,gy:0,vy:0,age:0,land:0,col:'#e8705a'};
const clE=()=>(NOW-cl.t0)/1000;
function clSwing(i){const e=clE();if(e>3.5||!cl.amp)return 0;
  return cl.amp*Math.exp(-e*1.4)*Math.min(1,e*10)*(Math.sin(e*7.2-i*.8)*.8+cl.dir*.35*Math.exp(-e*1.5));}
function clBounce(){const e=clE();if(e>2.5||!cl.amp)return 0;return cl.amp*16*Math.exp(-e*2.2)*Math.sin(e*11);}
function clSock(){
  if(!sk.on)return;
  const fade=sk.land>3.5?Math.max(0,1-(sk.land-3.5)):1,fl=sk.land?0:Math.sin(sk.age*5);
  g.save();g.globalAlpha=fade;g.translate(sk.x,sk.y);g.scale(1.4,1.4);g.rotate(sk.land?1.25:fl*.7);
  rr(-2.5,-6,5,9,1.5,sk.col,false);ell(2.5,3,5,2.6,sk.col);rr(-2.5,-6,5,2,0,'#fffdf3',false);g.restore();
}
ixAdd({id:'clothesline',tier:2,r:[650,318,886,392],spark:[768,316],
  update(now,dt){
    if(clE()<3.5)ixBusy(100);
    if(!sk.on)return;
    sk.age+=dt;
    if(!sk.land){sk.vy=Math.min(sk.vy+150*dt,60);sk.x+=Math.sin(sk.age*5)*26*dt;sk.y+=sk.vy*dt;if(sk.y>=sk.gy){sk.y=sk.gy;sk.land=.001;}ixBusy(100);}
    else{sk.land+=dt;if(sk.land>3.5)ixBusy(100);if(sk.land>4.5)sk.on=false;}},
  onClick(){
    cl.t0=NOW;cl.amp=REDUCED?.18:.5;cl.dir=Math.random()<.5?-1:1;ixBusy(3600);
    if(!sk.on&&!REDUCED){const t=(Math.floor(Math.random()*5)+.5)/5;
      sk.on=true;sk.x=655+225*t+6;sk.y=326+48*t*(1-t)+30;sk.gy=388+Math.random()*8;sk.vy=-25;sk.age=0;sk.land=0;sk.col=['#e8705a','#6fb6d8','#f2c23e','#9b6fd6'][Math.floor(Math.random()*4)];}}});
if(import.meta.env?.DEV)window.__cl=cl;

// shed: click opens/closes the double door (eased, in memory); the cosy interior is drawn live only while open
const shd={want:0,p:0},hd={want:0,p:0};
function shedClosedDoor(x,wt,yb){
  rr(x-23,wt+19,23,61,2,'#e0963c',false);rr(x,wt+19,23,61,2,'#e8a43c',false);
  [[x-23],[x]].forEach(([dx])=>{line(dx+2,wt+23,dx+21,wt+76,'rgba(110,60,10,.45)',2.2);line(dx+21,wt+23,dx+2,wt+76,'rgba(110,60,10,.45)',2.2);});
  line(x,wt+19,x,yb,'rgba(90,50,10,.5)',2);circ(x-5,wt+52,2.4,'#f4ead2');circ(x+5,wt+52,2.4,'#f4ead2');
}
function miniPot(cx,by,w,h,col){F(()=>{g.moveTo(cx-w/2,by-h);g.lineTo(cx+w/2,by-h);g.lineTo(cx+w*.36,by);g.lineTo(cx-w*.36,by);g.closePath();},col,false);rr(cx-w/2-.8,by-h-1.8,w+1.6,2.4,1,lt(col,.12),false);}
function shedInside(ox,oy){
  g.save();g.beginPath();g.rect(ox,oy,46,61);g.clip();
  g.fillStyle='#4a3626';g.fillRect(ox,oy,46,61);
  for(let i=1;i<7;i++)line(ox+i*6.6,oy,ox+i*6.6,oy+61,'rgba(20,10,5,.35)',1);
  g.fillStyle='#6b4e33';g.fillRect(ox,oy+56,46,5);line(ox,oy+56,ox+46,oy+56,'rgba(20,10,5,.4)',1);
  const fl=REDUCED?0:Math.sin(T/5)*.05+Math.sin(T/13)*.04;
  g.globalAlpha=.75+fl;g.drawImage(warmSprite,ox+19-30,oy+12-30,60,60);g.globalAlpha=1;
  rr(ox+1,oy+24,24,3,1,'#b3824f',false);line(ox+4,oy+27,ox+4,oy+31,'#8a6244',1.6);line(ox+22,oy+27,ox+22,oy+31,'#8a6244',1.6);
  rr(ox+1,oy+42,24,3,1,'#b3824f',false);line(ox+4,oy+45,ox+4,oy+49,'#8a6244',1.6);line(ox+22,oy+45,ox+22,oy+49,'#8a6244',1.6);
  miniPot(ox+7,oy+24,11,7,'#c8683f');miniPot(ox+7,oy+19.5,10,7,'#d7794a');miniPot(ox+7,oy+15,9,6.5,'#c8683f');miniPot(ox+14,oy+24,8,6,'#b85a36');
  rr(ox+19.5,oy+19,4,5,1,'#dcd2b8',false);rr(ox+19.8,oy+18,3.4,1.6,.5,'#8a6244',false);
  // sleeping cat, only its tail swishes
  const sw=REDUCED?0:Math.sin(T/30)*1.6;
  ell(ox+11,oy+38.5,8,3.8,'#f0a860');ell(ox+7,oy+36.5,3,1,'#e08a3c');circ(ox+4.5,oy+39,3.2,'#f0a860');
  F(()=>{g.moveTo(ox+2.5,oy+37);g.lineTo(ox+2.8,oy+34.2);g.lineTo(ox+4.8,oy+36);},'#f0a860',false);line(ox+3,oy+39.4,ox+5.4,oy+39.4,'#3b2a28',.9);
  g.beginPath();g.moveTo(ox+18,oy+39.5);g.quadraticCurveTo(ox+25,oy+38,ox+24.2+sw,oy+49.5);g.strokeStyle='#f0a860';g.lineWidth=2.6;g.lineCap='round';g.stroke();
  circ(ox+24.2+sw,oy+49.5,1.4,'#e08a3c');
  // watering can and soil bag on the floor
  rr(ox+4,oy+49,11,8,1.5,'#6fa8a0',false);line(ox+15,oy+52,ox+21,oy+47.5,'#6fa8a0',2);ell(ox+21.5,oy+47,2,1.2,'#8fc2ba');
  g.beginPath();g.moveTo(ox+5,oy+50);g.quadraticCurveTo(ox+8,oy+44,ox+13,oy+49);g.strokeStyle='#6fa8a0';g.lineWidth=1.6;g.stroke();
  rr(ox+31,oy+42,13,15,3,'#b98d5a',false);ell(ox+37.5,oy+41.5,5,2,'#a67a48');rr(ox+34,oy+47,7,5,1,'#f4ead2',false);ell(ox+37.5,oy+49.5,1.6,1,'#6fa04a');
  // rake and spade hanging on the back wall
  line(ox+30,oy+2,ox+30,oy+30,'#b88d57',2.2);line(ox+25.5,oy+30,ox+34.5,oy+30,'#8a949c',2.2);for(let i=0;i<4;i++)line(ox+26+i*2.8,oy+30,ox+26+i*2.8,oy+34,'#8a949c',1);
  line(ox+39,oy+2,ox+39,oy+25,'#b88d57',2.2);rr(ox+35,oy+25,8,2.4,1,'#b88d57',false);rr(ox+35.5,oy+26,7,10,2.5,'#a8b4bc',false);
  // lantern
  line(ox+19,oy,ox+19,oy+6,'#2a2a2e',1);rr(ox+16,oy+6,6,9,1.5,'#2a2a2e',false);rr(ox+17,oy+7.5,4,6,1,'#ffe39a',false);F(()=>{g.moveTo(ox+15.5,oy+6.3);g.lineTo(ox+19,oy+3.6);g.lineTo(ox+22.5,oy+6.3);},'#2a2a2e',false);
  g.restore();
}
const HB_SEASONS=['spring','summer','autumn','winter'],HBR=[],HBI=new Map();
function hbList(){const i=HB_SEASONS.indexOf(season);for(const d of[0,1,3,2]){const l=DATA.hobbies[HB_SEASONS[(i+d)%4]];if(l&&l.length)return l;}return[];}
function hbImg(it){let im=HBI.get(it.thumb);if(!im){im=new Image();im.decoding='async';im.src=it.thumb;HBI.set(it.thumb,im);}return im.naturalWidth?im:null;}
function hbPhoto(it,i,cx,cy,sx,flat){
  const k=Math.min(15/it.w,13/it.h),w=it.w*k,h=it.h*k,rot=(((i*37)%11)-5)*.035,im=hbImg(it);
  g.save();g.translate(cx,cy);g.rotate(rot);g.scale(sx,1);
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-w/2-.5,-h/2+.6,w+3,h+3);
  g.fillStyle='#fffaf0';g.fillRect(-w/2-1.5,-h/2-1.5,w+3,h+3);
  if(im)g.drawImage(im,-w/2,-h/2,w,h);else{g.fillStyle='#d9cdb4';g.fillRect(-w/2,-h/2,w,h);}
  if(i%2){g.fillStyle='rgba(255,226,130,.85)';g.fillRect(-4,-h/2-3.6,8,4.2);}
  else{circ(0,-h/2-.5,1.5,'#d8483a');circ(-.4,-h/2-.9,.5,'#fff');}
  g.restore();
  if(flat)HBR[i]=[cx-w/2-3,cy-h/2-4,cx+w/2+3,cy+h/2+3];
}
function shedDoor(x,wt,yb){
  rr(x-26,wt+16,52,64,3,'#f4ead2',false);
  const p=shd.p;HBR.length=0;
  if(p<.003){shedClosedDoor(x,wt,yb);return;}
  shedInside(x-23,wt+19);
  const a=smoothStep(p)*Math.PI,ca=Math.cos(a),sa=Math.sin(a),ps=2.2*sa,inner=a>1.5708,L=hbList().slice(0,6);
  [[x-23,1,'#e0963c',0],[x+23,-1,'#e8a43c',1]].forEach(([xh,dir,col,side])=>{
    const mp=(u,v)=>{const t=wt+19-ps*u,b=wt+80+ps*u*.5;return[xh+dir*u*23*ca,t+(b-t)*v];};
    const q=[mp(0,0),mp(1,0),mp(1,1),mp(0,1)];
    F(()=>{g.moveTo(q[0][0],q[0][1]);for(let i=1;i<4;i++)g.lineTo(q[i][0],q[i][1]);g.closePath();},inner?mix(col,'#5a3a1a',.28):mix(col,'#3a2a1a',.3*sa),false);
    if(inner){for(let j=1;j<4;j++){const A=mp(j/4,0),B=mp(j/4,1);line(A[0],A[1],B[0],B[1],'rgba(60,30,5,.25)',1);}
      const mine=L.map((it,i)=>[it,i]).filter(([,i])=>i%2===side);
      mine.forEach(([it,i],j)=>{const c=mp(.5+(((i*13)%7)-3)*.035,(j+.5)/mine.length*.86+.07);hbPhoto(it,i,c[0],c[1],Math.abs(ca),p>.98);});}
    else{const br=(u0,v0,u1,v1)=>{const A=mp(u0,v0),B=mp(u1,v1);line(A[0],A[1],B[0],B[1],'rgba(110,60,10,.45)',2.2);};
      br(.09,.07,.91,.93);br(.91,.07,.09,.93);}
    const e0=mp(1,0),e1=mp(1,1);line(e0[0],e0[1],e1[0],e1[1],'rgba(70,40,10,.6)',1.6);
    if(!inner){const k=mp(.78,.54);circ(k[0],k[1],2.4*(.5+.5*ca),'#f4ead2');}});
}
ixAdd({id:'shed',tier:2,r:[418,98,542,182],spark:[480,90],
  update(now,dt){const d=shd.want-shd.p;if(d&&REDUCED)shd.p=shd.want;else if(d){shd.p+=Math.sign(d)*Math.min(Math.abs(d),dt/(REDUCED?.25:.6));ixBusy(100);}},
  draw(){
    const a=Math.min(1,(light.dark-.12)/.5)*smoothStep(shd.p*1.4);if(a<=.01)return;
    const fl=REDUCED?1:1+.05*Math.sin(T/5)+.03*Math.sin(T/13);
    g.globalAlpha=.8*a*fl;g.drawImage(warmSprite,476-46,129-38,92,76);
    g.globalAlpha=.3*a;g.drawImage(warmSprite,480-40,186-9,80,18);
    g.globalAlpha=a;circ(476,129,1.8,'#fff3c4');g.globalAlpha=1;},
  onClick(){shd.want=shd.want?0:1;ixBusy(800);}});
ixAdd({id:'house-door',tier:2,r:[229,81,271,160],spark:[250,78],update(now,dt){const d=hd.want-hd.p;if(!d)return;if(REDUCED)hd.p=hd.want;else hd.p+=Math.sign(d)*Math.min(Math.abs(d),dt/.6);ixBusy(100);},onClick(){hd.want=hd.want?0:1;ixBusy(800);}});
ixAdd({id:'house-pc',tier:1,r:[250,116,270,136],spark:[260,114],enabled:()=>hd.p>.97,onClick:()=>openPc()});
for(let i=0;i<6;i++)ixAdd({id:'hobby'+i,tier:1,bounds:()=>HBR[i]||null,onClick:()=>openHobby(i)});
if(import.meta.env?.DEV)window.__shd=shd;
// ---------- pollinators: click a flower and nearby bees (summer) or butterflies (spring) fly over for a visit ----------
// Bees and butterflies carry a visit state v: 0 free, 1 flying in, 2 hovering, 3 leaving. Temporary visitors live in the same arrays (tmp; off while unused) and fly in from the edge when too few are near.
// Autumn: a few leaves flutter. Summer night: fireflies. Rain, snow and winter: only the flower bob.
const POL={x:0,y:0,d:1,fl:0,sy:0},POL_MAX=6,FLK={tulip:[25,12,15],poppy:[33,12,12],sun:[63,15,15],hyd:[30,21,17],lav:[36,17,18]}; // flower kind: [bloom height, hit half width, hit half height] in plant scale units
let polTn=0;
const FL=[];
const polInit=(o,kind,tmp)=>Object.assign(o,{kind,tmp,off:tmp,v:0,vx:0,vy:0,ux:0,uy:0,fx:0,fy:0,gy:0,t:0,th:0,tl:0,w:0,d:1,nx:0,ny:0,ex:0,ey:0,wp:Math.random()*6.28});
BEES.forEach(b=>polInit(b,'bee',false));bf.forEach(b=>polInit(b,'bf',false));
for(let i=0;i<2;i++)BEES.push(polInit({ax:0,ay:0,p:i},'bee',true));
for(let i=0;i<3;i++)bf.push(polInit({x:0,y:0,a:i*2,c:['#fff','#ffd54a','#f7b6cf'][i]},'bf',true));
function polAct(){let n=0;for(let i=0;i<BEES.length;i++)if(BEES[i].v&&!BEES[i].off)n++;for(let i=0;i<bf.length;i++)if(bf[i].v&&!bf[i].off)n++;return n;}
function pollClear(){ixDrop('flower');FL.length=0;polTn=0;BEES.concat(bf).forEach(b=>{b.v=0;b.w=0;if(b.tmp)b.off=true;});FF.forEach(p=>{p.on=false;});}
// each flower plant gets a hit area around its bloom, and its drawing gets a bob that is re-rendered every frame while it lasts
function pollWrap(k,x,y,s,dr){
  const m=FLK[k];if(!m)return dr;
  const f={x,y,s,by:y-m[0]*s,t0:-1e9};
  const w=()=>{const e=(NOW-f.t0)/1000;
    if(e>=0&&e<1.7){w.hot=true;const a=Math.exp(-e*3)*(REDUCED?.5:1),q=Math.sin(e*18)*a;g.save();g.translate(x,y);g.rotate(Math.sin(e*13)*.12*a);g.scale(1-q*.05,1+q*.07);g.translate(-x,-y);dr();g.restore();ixBusy(100);}
    else{w.hot=false;dr();}};
  f.w=w;FL.push(f);
  ixAdd({id:'flower',group:'flower',tier:1,r:[x-m[1]*s,f.by-m[2]*s,x+m[1]*s,f.by+m[2]*s],el:true,spark:[x,f.by-m[2]*s-3],onClick:()=>polClick(f)});
  return w;
}
function polClick(f){
  f.t0=NOW;f.w.hot=true;ixBusy(1800);
  if(W8.rain>.4||W8.snow>.4)return;
  if(season==='autumn'){const S=SEASONS.autumn;
    for(let i=0,n=fxN(5);i<n;i++)fxSpawn('leaf',f.x+(Math.random()-.5)*20,f.by-4,(Math.random()-.5)*60,-30-Math.random()*30,2.2+Math.random(),{gv:55,gy:f.y+2+Math.random()*6,sw:22,w:4.5,h:2.6,col:S.leaf[i%3],vr:(Math.random()-.5)*6,dl:i*.05});}
  else if(light.dark>.6){if(season==='summer')polFireflies(f);}
  else if(season==='summer'||season==='spring')polCall(f);
}
function polTarget(b,f){b.v=1;b.fx=f.x+(Math.random()-.5)*f.s*5;b.fy=f.by+(b.kind==='bee'?-3:(Math.random()-.5)*4);b.gy=f.y;b.t=(3+Math.random()*2)*(REDUCED?.8:1);b.th=0;b.w=0;}
function polCall(f){
  const list=season==='summer'?BEES:bf;let n=Math.min(2+Math.floor(Math.random()*3),POL_MAX-polAct()),called=0;
  for(;n>0;n--){let best=null,bd=300;
    for(let i=0;i<list.length;i++){const b=list[i];if(b.off||b.tmp||b.v)continue;const bee=b.kind==='bee',d=Math.hypot((bee?b.nx:b.x)-f.x,(bee?b.ny:b.y)-f.by);if(d<bd){bd=d;best=b;}}
    if(!best)break;
    best.vx=best.kind==='bee'?best.nx:best.x;best.vy=best.kind==='bee'?best.ny:best.y;best.ux=best.uy=0;polTarget(best,f);called++;}
  if(called<2){let m=2+Math.floor(Math.random()*2);if(LV)m=Math.max(1,m>>1);
    for(;m>0&&polAct()<POL_MAX;m--){
      const kind=season==='summer'&&m%2===0?'bee':'bf',pool=kind==='bee'?BEES:bf;let b=null;
      for(let i=0;i<pool.length;i++)if(pool[i].tmp&&pool[i].off){b=pool[i];break;}
      if(!b)continue;
      b.off=false;if(kind==='bf'){polTn++;}
      b.vx=f.x<480?-30:990;b.vy=Math.max(120,Math.min(480,f.by+(Math.random()-.5)*200));b.ux=b.uy=0;b.x=b.vx;b.y=b.vy;polTarget(b,f);}}
}
function polLeave(b){b.v=3;b.tl=0;if(b.tmp){b.ex=b.vx<480?-50:1010;b.ey=Math.max(-20,b.vy-140);}}
function polOff(b){b.off=true;b.v=0;if(b.kind==='bf')polTn--;}
// one flight step for a visitor (b.vx,b.vy is its position): steer in with a wobbly path, hover (bees circle in a figure eight), then leave
function polMove(b,nx,ny){
  const dt=Math.min(.05,IXDT),R=REDUCED?.6:1,bee=b.kind==='bee',spd=(bee?190:b.tmp?150:105)*R,t=NOW/1000+b.wp;
  ixBusy(150);
  b.w+=((b.v===3?0:1)-b.w)*Math.min(1,dt*(b.v===3?6:3));
  if(b.v===1||(b.v===3&&b.tmp)){
    const tx=b.v===1?b.fx:b.ex,ty=b.v===1?b.fy:b.ey,dx=tx-b.vx,dy=ty-b.vy,dist=Math.hypot(dx,dy)||1,sl=b.v===1?Math.min(1,dist/70+.25):1,k=Math.min(1,dt*(bee?5:3)),
      wob=Math.sin(t*(bee?9:5))*(bee?.55:.8)*R*Math.min(1,dist/50);
    b.ux+=((dx/dist*sl-dy/dist*wob)*spd-b.ux)*k;b.uy+=((dy/dist*sl+dx/dist*wob)*spd-b.uy)*k;
    b.vx+=b.ux*dt;b.vy+=b.uy*dt;
    if(b.v===1){if(dist<12){b.v=2;b.th=0;b.ux=b.uy=0;}}
    else if(dist<14||b.vx<-30||b.vx>990||b.vy<-40){polOff(b);return;}
  }else if(b.v===2){
    const a=b.th*3.4,A=REDUCED?.5:1,k=Math.min(1,dt*(bee?7:5)),
      hx=b.fx+(bee?Math.sin(a)*11*A:Math.sin(b.th*.9)*.8),hy=b.fy+(bee?Math.sin(a*2)*5.5*A:Math.sin(b.th*2.1)*.9);
    b.vx+=(hx-b.vx)*k;b.vy+=(hy-b.vy)*k;b.ux=bee?Math.cos(a)*30:0;b.uy=0;
    b.th+=dt;if(b.th>=b.t)polLeave(b);
  }else{
    b.tl+=dt;
    if(bee){const k=Math.min(1,dt*(3+b.tl*8));b.ux=(nx-b.vx)*k/dt;b.vx+=(nx-b.vx)*k;b.vy+=(ny-b.vy)*k;if(Math.hypot(nx-b.vx,ny-b.vy)<6)b.v=0;}
    else{b.a+=.03*ST;const k=Math.min(1,dt*2.5);b.ux+=(Math.cos(b.a*.7)*72-b.ux)*k;b.uy+=(Math.sin(b.a*1.1)*54-b.uy)*k;b.vx+=b.ux*dt;b.vy+=b.uy*dt;if(b.tl>1.4)b.v=0;}
  }
  if(b.ux>6)b.d=1;else if(b.ux<-6)b.d=-1;
}
function polBee(b,nx,ny){
  b.nx=nx;b.ny=ny;if(!b.v)return false;
  polMove(b,nx,ny);
  POL.x=b.vx;POL.y=b.vy;POL.d=b.d;POL.fl=b.v===2?Math.abs(Math.sin(T*.9+b.wp))*.7:Math.abs(Math.sin(T*1.1+b.wp));POL.sy=(b.vy+38)*(1-b.w)+(b.gy+2)*b.w;
  return true;
}
function polBf(b){b.vx=b.x;b.vy=b.y;polMove(b,0,0);b.x=b.vx;b.y=b.vy;}
// summer night: a few fireflies drift to the flower, blink for a while and fade out
const FF=Array.from({length:4},()=>({on:false,sx:0,sy:0,tx:0,ty:0,age:0,life:5,ph:0}));
function polFireflies(f){
  const n=LV||REDUCED?2:3;let k=0;
  for(let i=0;i<FF.length&&k<n;i++){const p=FF[i];if(p.on)continue;k++;
    const a=Math.random()*6.283,d=140+Math.random()*120;
    p.on=true;p.sx=f.x+Math.cos(a)*d;p.sy=Math.max(130,Math.min(560,f.by+Math.sin(a)*d*.5));p.tx=f.x+(Math.random()-.5)*18;p.ty=f.by+(Math.random()-.5)*14;p.age=-i*.15;p.life=5.5+Math.random()*1.5;p.ph=Math.random()*6.28;}
}
function polFFDraw(){
  let any=false;
  for(let i=0;i<FF.length;i++){const p=FF[i];if(!p.on)continue;
    p.age+=IXDT;if(p.age>=p.life){p.on=false;continue;}if(p.age<0){any=true;continue;}
    any=true;
    const e=Math.min(1,p.age/2.6),q=1-(1-e)*(1-e),wb=1-q*.6,x=p.sx+(p.tx-p.sx)*q+Math.sin(p.age*2.1+p.ph)*5*wb,y=p.sy+(p.ty-p.sy)*q+Math.cos(p.age*1.7+p.ph)*4*wb,
      a=Math.min(1,p.age/.7)*Math.min(1,(p.life-p.age)/1.2)*(.6+.4*Math.sin(p.age*5+p.ph));
    if(LV===0){g.globalAlpha=a*.8;g.drawImage(glowSprite,x-13,y-13,26,26);}
    g.globalAlpha=a;g.fillStyle='#fff6b0';g.beginPath();g.arc(x,y,1.5,0,7);g.fill();}
  g.globalAlpha=1;if(any)ixBusy(120);
}
ixAdd({id:'fireflies',tier:2,bounds:()=>null,afford:false,enabled:()=>season==='summer',draw:polFFDraw});
if(import.meta.env?.DEV)window.__pol={FL,BEES,bf,FF,polClick,POL,polAct,get polTn(){return polTn;}};
// weather vane on the shed roof: a click whips it around, drag slows it, then a damped spring settles it on a heading (drawn in shed())
const vane={a:.35,w:0,tgt:.35,ret:0};
ixAdd({id:'vane',tier:1,r:[454,10,506,62],el:true,spark:[480,10],
  update(now,dt){
    if(vane.w){
      if(Math.abs(vane.w)>(REDUCED?1:1.6)&&!vane.ret)vane.w*=Math.exp(-(REDUCED?2.2:1.6)*dt);
      else{vane.ret=1;const t=vane.tgt+6.283*Math.round((vane.a-vane.tgt)/6.283);vane.w+=((t-vane.a)*(REDUCED?30:55)-vane.w*(REDUCED?9:5.5))*dt;
        if(Math.abs(t-vane.a)<.004&&Math.abs(vane.w)<.05){vane.a=vane.tgt;vane.w=0;vane.ret=0;return;}}
      vane.a+=vane.w*dt;ixBusy(100);}},
  onClick(){
    if(!vane.w){vane.tgt=(Math.random()<.5?0:Math.PI)+(Math.random()-.5)*1.4;vane.w=REDUCED?14:30;}
    else{vane.w=Math.min(46,Math.abs(vane.w)+(REDUCED?8:16));vane.ret=0;}
    ixBusy(300);}});
if(import.meta.env?.DEV)window.__vane=vane;
// ---------- dialogs: photobooks (art), notebook, postcards, note paper ----------
if(Q.get('demo')==='1'){ // preview only: fake entries so the empty data can be previewed
  DATA.notes=[
    {title:'Dear me…',date:'1 May',text:'A first page. Today I watered the garden and watched the cats walk the paths.'},
    {title:'Ideas',date:'4 May',text:'Paint the glasshouse in watercolour. Try a new glaze on the whales.'},
    {title:'Trip list',date:'9 June',text:'Tromso, Svalbard, somewhere with warm water.',image:'/images/defence.jpeg'},
    {title:'Later',date:'30 June',text:'More to write soon.'}];
  DATA.galleries.watercolours.items=[
    {bg:'radial-gradient(circle at 30% 40%,#f7c6a3,transparent 55%),radial-gradient(circle at 70% 60%,#8ec5d6,transparent 60%),#f6efe0',caption:'Wet on wet'},
    {bg:'linear-gradient(170deg,#a9d6e5 0 45%,#f4e3b5 45% 60%,#7fb069 60%)',caption:'Fjord, quick sketch'},
    {bg:'radial-gradient(ellipse at 50% 100%,#e8586f,transparent 60%),linear-gradient(#f9d9a8,#f2a7a0)',caption:'Sunset study'},
    {bg:'radial-gradient(circle at 60% 35%,#b79af0,transparent 50%),radial-gradient(circle at 30% 70%,#f58aa8,transparent 50%),#fbf3dc',caption:'Lavender'}];
}
const openDlg=d=>uiOpenDlg(d,()=>{for(const k in keys)keys[k]=false;modalOpen=true;});
const wireDlg=(d,prev,next,outside)=>uiWireDlg(d,prev,next,outside,()=>{modalOpen=false;});
const mkEl=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;};
// postcards: a pile of cards; the top card flips, next/prev cycle the pile
const pcD=document.getElementById('postcards'),pile=pcD.querySelector('.pile'),pcNav=pcD.querySelector('.pcnav'),pcCount=pcD.querySelector('.count');
let pcTop=0,pcCards=[];
const PC_HTML='<button type="button" class="card"><span class="face front"></span><span class="face back"><span class="msg"></span><span class="side"><span class="stamp" aria-hidden="true">&#9993;</span><span class="mark" aria-hidden="true"></span><span class="where"></span><span class="when"></span></span></span></button>';
function pcPose(w,i,o){const top=o===0,k=top?.25:1,rot=(((i*47)%13)-6)*.9*k,tx=(((i*31)%9)-4)*5*(top?.3:1),ty=top?0:(((i*17)%7)-3)*3;
  w.style.transform='translate('+tx+'px,'+ty+'px) rotate('+rot+'deg)';}
function pcLayout(){const N=pcCards.length;
  pcCards.forEach((w,i)=>{const o=(i-pcTop+N)%N;pcPose(w,i,o);w.style.zIndex=N-o;w.style.opacity=o>3?0:1;w.inert=o!==0;
    if(o!==0)w.querySelector('.card').classList.remove('flipped');});
  if(pcD.open&&(!pcD.contains(document.activeElement)||document.activeElement.closest('.pc[inert]')))pcCards[pcTop].querySelector('.card').focus({preventScroll:true});
  pcCount.textContent=N>1?(pcTop+1)+' / '+N:'';pcNav.querySelectorAll('.nav').forEach(b=>b.hidden=N<2);}
function pcStep(dir){const N=pcCards.length;if(N<2)return;
  if(dir>0){const w=pcCards[pcTop];
    if(REDUCED){pcTop=(pcTop+1)%N;pcLayout();return;}
    w.style.transform='translate(120%,-10%) rotate(14deg)';w.style.opacity=0;
    setTimeout(()=>{w.style.transition='none';pcTop=(pcTop+1)%N;pcLayout();void w.offsetWidth;w.style.transition='';},330);}
  else{pcTop=(pcTop-1+N)%N;const w=pcCards[pcTop];
    if(!REDUCED){w.style.transition='none';w.style.transform='translate(-120%,-10%) rotate(-14deg)';w.style.zIndex=N+1;void w.offsetWidth;w.style.transition='';}
    pcLayout();}}
function openPostcards(){const P=DATA.postcards,n=P.length;
  pcD.querySelector('.empty').hidden=!!n;pile.hidden=pcNav.hidden=!n;pile.replaceChildren();pcTop=0;
  pcCards=P.map((it,i)=>{const w=mkEl('div','pc');w.innerHTML=PC_HTML;
    w.querySelector('.front').style.background='center / cover url("'+it.src.replace(/"/g,'%22')+'")';
    w.querySelector('.msg').textContent=it.message||'';w.querySelector('.where').textContent=it.place||'';w.querySelector('.when').textContent=it.date||'';
    const card=w.querySelector('.card');card.setAttribute('aria-label','Postcard'+(it.place?' from '+it.place:'')+'. Press to flip.');
    card.addEventListener('click',()=>card.classList.toggle('flipped'));pile.append(w);return w;});
  pcLayout();openDlg(pcD);}
pcNav.querySelector('.prev').addEventListener('click',()=>pcStep(-1));pcNav.querySelector('.next').addEventListener('click',()=>pcStep(1));
wireDlg(pcD,()=>pcStep(-1),()=>pcStep(1));
// books: the notebook and the photobooks share this page-turning code
const narrow=matchMedia('(max-width:599px)');
function makeBook(d,renderPage){
  const book=d.querySelector('.book'),L=d.querySelector('.left .body'),R=d.querySelector('.right .body'),prev=d.querySelector('.nbnav .prev'),next=d.querySelector('.nbnav .next'),count=d.querySelector('.nbnav .count');
  let np=0,list=[],emptyText='';
  const step=()=>narrow.matches?1:2;
  function show(){const st=step();np=Math.max(0,Math.min(np,Math.max(0,list.length-1)));np-=np%st;
    L.replaceChildren();R.replaceChildren();renderPage(L,list[np],np);renderPage(R,list[np+1],np+1);
    if(!list.length)L.append(mkEl('p','',emptyText));
    prev.disabled=np<=0;next.disabled=np+st>=list.length;
    count.textContent=list.length?(np+1)+(st>1&&list[np+1]?'–'+(np+2):'')+' / '+list.length:'';}
  function turn(dir){const t=np+dir*step();if(t<0||t>=list.length)return;np=t;show();book.classList.remove('turned');void book.offsetWidth;book.classList.add('turned');}
  prev.addEventListener('click',()=>turn(-1));next.addEventListener('click',()=>turn(1));
  d.querySelectorAll('.turn.l').forEach(b=>b.addEventListener('click',()=>turn(-1)));d.querySelectorAll('.turn.r').forEach(b=>b.addEventListener('click',()=>turn(1)));
  narrow.addEventListener('change',()=>{if(d.open)show();});
  return{turn,load(items,empty){list=items;emptyText=empty;np=0;show();}};
}
// notebook
const nbD=document.getElementById('notebook');
const notebook=makeBook(nbD,(box,n)=>{if(!n)return;
  if(n.title)box.append(mkEl('h3','',n.title));if(n.date)box.append(mkEl('small','',n.date));if(n.text)box.append(mkEl('p','',n.text));
  if(n.image){const im=mkEl('img','snap');im.loading='lazy';im.decoding='async';im.src=n.image;im.alt='';box.append(im);}});
wireDlg(nbD,()=>notebook.turn(-1),()=>notebook.turn(1));
function openNotebook(){notebook.load(DATA.notes,'Nothing written yet…');openDlg(nbD);}
// photobooks: ceramics, watercolours, moments
const pbD=document.getElementById('photobook'),pbCover=pbD.querySelector('.cover'),pbBook=pbD.querySelector('.book'),pbNav=pbD.querySelector('.nbnav');
const photobook=makeBook(pbD,(box,it,i)=>{if(!it)return;
  const pr=mkEl('div','print');
  if(it.src){const im=mkEl('img','photo');im.loading='lazy';im.decoding='async';if(it.w&&it.h){im.width=it.w;im.height=it.h;im.style.aspectRatio=it.w+' / '+it.h;}im.src=it.src;im.alt=it.alt||'';pr.append(im);}else{const ph=mkEl('div','photo');ph.style.background=it.bg||'';pr.append(ph);}
  box.append(pr);if(it.caption)box.append(mkEl('p','cap',it.caption));});
const coverOpen=()=>{pbCover.hidden=true;pbBook.hidden=pbNav.hidden=false;};
pbCover.addEventListener('click',coverOpen);
wireDlg(pbD,()=>{if(!pbCover.hidden)return;photobook.turn(-1);},()=>{if(!pbCover.hidden)coverOpen();else photobook.turn(1);});
function openPhotobook(id){const b=DATA.galleries[id];pbD.dataset.cloth=b.cloth;
  pbD.querySelector('h2').textContent=pbCover.querySelector('.t').textContent=b.title;
  photobook.load(b.items,b.empty);pbCover.hidden=false;pbBook.hidden=pbNav.hidden=true;openDlg(pbD);}
// note paper
const ppD=document.getElementById('paper');
function openPaper(id){const lang=document.documentElement.lang==='no'?'no':'en',a=DATA.papers[lang][id];
  ppD.dataset.kind=id;ppD.querySelector('h3').textContent=a.title;ppD.querySelector('.text').innerHTML=a.html;ppD.scrollTop=0;openDlg(ppD);}
wireDlg(ppD,()=>{},()=>{},'.sheetwrap');
ppD.addEventListener('click',e=>{const b=e.target.closest('.copy');if(!b)return;const a=ppD.querySelector('.addr');
  const done=()=>{b.textContent=b.dataset.done;setTimeout(()=>{b.textContent=b.dataset.label;},1500);};
  navigator.clipboard.writeText(a.textContent).then(done,()=>{getSelection().selectAllChildren(a);done();});});
function openGallery(id){if(id==='postcards')openPostcards();else if(id==='notes')openNotebook();else openPhotobook(id);}
const hbD=document.getElementById('hobby'),hbPic=hbD.querySelector('img'),hbCap=hbD.querySelector('figcaption'),hbCount=hbD.querySelector('.count'),hbNav=hbD.querySelectorAll('.nav');
let hbI=0;
function hbShow(){const l=hbList().slice(0,6),it=l[hbI];hbPic.src=it.src;hbPic.alt=it.alt||'';hbCap.textContent=it.caption||'';hbCount.textContent=l.length>1?(hbI+1)+' / '+l.length:'';hbNav.forEach(b=>b.hidden=l.length<2);}
function hbStep(d){const n=Math.min(6,hbList().length);if(n<2)return;hbI=(hbI+d+n)%n;hbShow();}
function openHobby(i){if(!hbList().length)return;hbI=i;hbShow();openDlg(hbD);}
wireDlg(hbD,()=>hbStep(-1),()=>hbStep(1));
hbNav[0].addEventListener('click',()=>hbStep(-1));hbNav[1].addEventListener('click',()=>hbStep(1));
const pcDlg=document.getElementById('snake-pc'),pcCanvas=pcDlg.querySelector('canvas'),pcScore=pcDlg.querySelector('.score');
let snakeGame=null;
function openPc(){
  openDlg(pcDlg);pcCanvas.focus({preventScroll:true});
  import('./snake.js').then(m=>{if(!pcDlg.open||snakeGame)return;snakeGame=m.createSnake({canvas:pcCanvas,scoreEl:pcScore,reduced:REDUCED});snakeGame.start();});
}
wireDlg(pcDlg,()=>{},()=>{});
pcDlg.addEventListener('close',()=>{if(snakeGame){snakeGame.destroy();snakeGame=null;}});
pcDlg.querySelectorAll('.dpad button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(snakeGame)snakeGame.steer(b.dataset.d);}));
// keyboard and screen reader route to the same places the canvas offers
const GX=document.getElementById('garden-actions'),GX_LABEL={notes:['Open the notebook','Åpne notatboken'],glass:['Open the ceramics','Åpne keramikken'],paint:['Open the watercolours','Åpne akvarellene'],mail:['Open the postcards','Åpne postkortene'],research:['Open research','Åpne forskning'],outreach:['Open outreach','Åpne formidling'],about:['Open about me','Åpne om meg'],contact:['Open contact','Åpne kontakt'],shed:['Open the shed','Åpne skuret'],hobby:['View the hobby photos','Se hobbybildene'],pc:['Play Snake on the PC in the house','Play Snake on the PC in the house'],door:['Open or close the house door','Open or close the house door']};
const gxActions=[...LM.map(l=>[l.id,()=>activate(l)]),['shed',()=>IX.find(i=>i.id==='shed').onClick()],['hobby',()=>openHobby(0)],['door',()=>{hd.want=hd.want?0:1;ixBusy(800);}],['pc',()=>{hd.want=1;ixBusy(800);openPc();}]];
const gxBtns=gxActions.map(([id,run])=>{const li=document.createElement('li'),b=mkEl('button');b.type='button';b.addEventListener('click',()=>{if(!modalOpen)run();});li.append(b);GX.append(li);return[id,b];});
const gxLabel=()=>{const n=document.documentElement.lang==='no'?1:0;gxBtns.forEach(([id,b])=>{b.textContent=GX_LABEL[id][n];});};
gxLabel();document.addEventListener('langchange',gxLabel);

// ---------- small screens: the scene is zoomed and a camera follows the player ----------
const view=c.parentElement;let camX=0,camY=0,vS=1,vW=0,vH=0,vLand=null;
function camTarget(){return[Math.max(0,Math.min(W*vS-vW,me.x*vS-vW/2)),Math.max(0,Math.min(H*vS-vH,(me.y-40)*vS-vH/2))];}
function camApply(){c.style.transform='translate3d('+(-camX).toFixed(1)+'px,'+(-camY).toFixed(1)+'px,0)';visRect=[camX/vS-30,camY/vS-30,(camX+vW)/vS+30,(camY+vH)/vS+30];}
function layoutView(){
  MOB.on=MQ.matches;view.classList.toggle('mob',MOB.on);
  if(!MOB.on){view.style.height=c.style.width=c.style.transform='';vLand=null;visRect=null;return;}
  const land=innerWidth>innerHeight,top=view.getBoundingClientRect().top+scrollY;
  vW=innerWidth;vH=Math.max(260,Math.round(land?innerHeight:innerHeight-top-8));
  vS=Math.max(vH/H*(land?1:1.1),vW/W);
  view.style.height=vH+'px';c.style.width=W*vS+'px';
  if(land&&vLand!==true)scrollTo(0,top);
  vLand=land;[camX,camY]=camTarget();camApply();
}
function camera(){
  if(!MOB.on)return;
  const[tx,ty]=camTarget();
  if(REDUCED){camX=tx;camY=ty;}else{camX+=(tx-camX)*.12;camY+=(ty-camY)*.12;}
  camApply();
}
MQ.addEventListener('change',layoutView);addEventListener('resize',layoutView);layoutView();

// ---------- quality: one system for automatic and manual lite/static ----------
const qnote=document.querySelector('.qnote');
function showNote(){if(qnote){qnote.querySelector('.qm').textContent=LV===2?'Running in static mode.':'Running in lite mode.';qnote.hidden=false;}}
function setLevel(l,auto){
  LV=l;PM=[1,.5,0][l];c.dataset.lv=l;
  const k=l?Math.min(BASE,.75):BASE;
  if(k!==KRES){setRes(k);for(const n in cache)delete cache[n];gp=null;spriteGen++;}
  if(auto&&l>0)showNote();
}
if(qnote){qnote.querySelector('button').addEventListener('click',()=>{try{localStorage.setItem('garden-quality','0');}catch(e){}AUTO=false;setLevel(0);qnote.hidden=true;});
  if(AUTO&&LV>0)showNote();}
// measures the achieved draw rate: below ~40 fps go to lite, then below ~20 fps go to static, and stay there
const PR={warm:12,t0:0,n:0,done:!AUTO};
function probe(now){
  if(PR.done||!AUTO)return;
  if(modalOpen||!onscreen||document.hidden){PR.warm=12;PR.t0=0;return;}
  if(PR.warm>0){PR.warm--;PR.t0=0;return;}
  if(!PR.t0){PR.t0=now;PR.n=0;return;}
  PR.n++;
  if(now-PR.t0>=2000){
    const fps=PR.n*1000/(now-PR.t0);PR.t0=0;
    if(LV===0&&fps<40){setLevel(1,true);PR.warm=12;}
    else if(LV===1&&fps<20){setLevel(2,true);PR.done=true;}
    else PR.done=true;
  }
}
if('IntersectionObserver' in window)new IntersectionObserver(es=>{onscreen=es[es.length-1].isIntersecting;},{threshold:0}).observe(view);

season=QS||(QD?SEASON_OF(QD[1]):SEASON_OF(osloNow().mo));
updateLight();
tick();
setInterval(tick,REFRESH);
reset();
loop();
