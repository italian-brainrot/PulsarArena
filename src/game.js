import {
  TAU, rand, randi, clamp, lerp, pick, fmt, pad2, angDiff, shuffle, colA
} from './utils.js';
import { C } from './palette.js';
import { ETYPES } from './content/enemies/index.js';
import { scaleBossHealth, scaleEnemyHealth } from './content/progression.js';
import { PICKS, pickPickup } from './content/pickups/index.js';
import { UPG } from './content/upgrades/index.js';
import { rollAnomaly, getShotProfile } from './content/anomalies/index.js';
import {
  BOSS_NAMES, bossTypeFor, waveName, createWaveDirector,
  composeWave as composeWaveFromContent, clusterSize
} from './content/waves.js';

(function(){
'use strict';
/* ============================== HELPERS ============================== */
const $=id=>document.getElementById(id);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE=matchMedia('(pointer: coarse)').matches;
const LS={
  get(k,d){try{const v=localStorage.getItem('pulsar2.'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem('pulsar2.'+k,JSON.stringify(v));}catch(e){}}
};
/* ============================== DOM ============================== */
const cv=$('cv'),ctx=cv.getContext('2d');
const el={
  scoreVal:$('scoreVal'),multWrap:$('multWrap'),multVal:$('multVal'),comboFill:$('comboFill'),
  waveNum:$('waveNum'),waveName:$('waveName'),hostiles:$('hostiles'),spawnPattern:$('spawnPattern'),
  bossBar:$('bossBar'),bossLabel:$('bossLabel'),bossFill:$('bossFill'),
  bestBlock:$('bestBlock'),bestVal:$('bestVal'),
  muteBtn:$('muteBtn'),icoOn:$('icoOn'),icoOff:$('icoOff'),pauseBtn:$('pauseBtn'),restartBtn:$('restartBtn'),
  audioToggles:Array.from(document.querySelectorAll('[data-audio-toggle]')),
  mutRow:$('mutRow'),livesRow:$('livesRow'),shieldDot:$('shieldDot'),stabPips:$('stabPips'),
  powerChips:$('powerChips'),bombRow:$('bombRow'),
  bombBtn:$('bombBtn'),bombBtnCount:$('bombBtnCount'),
  banner:$('banner'),bannerTitle:$('bannerTitle'),bannerSub:$('bannerSub'),dangerVeil:$('dangerVeil'),
  menu:$('menu'),menuBestVal:$('menuBestVal'),menuBestWave:$('menuBestWave'),
  diffSeg:$('diffSeg'),diffDesc:$('diffDesc'),controlsLegend:$('controlsLegend'),startBtn:$('startBtn'),pickupLegend:$('pickupLegend'),
  upgrade:$('upgrade'),cards:$('cards'),rerollBtn:$('rerollBtn'),rerollCount:$('rerollCount'),
  anomaly:$('anomaly'),anomTag:$('anomTag'),anomName:$('anomName'),anomBuff:$('anomBuff'),anomPen:$('anomPen'),
  anomBuffRow:$('anomBuffRow'),anomPenRow:$('anomPenRow'),anomFlavor:$('anomFlavor'),anomAccept:$('anomAccept'),anomDecline:$('anomDecline'),
  pause:$('pause'),pauseStats:$('pauseStats'),pauseMuts:$('pauseMuts'),
  resumeBtn:$('resumeBtn'),pauseRestartBtn:$('pauseRestartBtn'),pauseMenuBtn:$('pauseMenuBtn'),
  over:$('over'),newRecord:$('newRecord'),finalScore:$('finalScore'),overStats:$('overStats'),
  againBtn:$('againBtn'),overMenuBtn:$('overMenuBtn'),tipLine:$('tipLine')
};
const overlays=[el.menu,el.upgrade,el.anomaly,el.pause,el.over];
const show=e=>{e.hidden=false;};
const hide=e=>{e.hidden=true;};
const hideOverlays=()=>overlays.forEach(hide);

/* ============================== PALETTE / SPRITES ============================== */
const SS=2;
function bake(size,fn){const c=document.createElement('canvas');c.width=c.height=Math.ceil(size*SS);const g=c.getContext('2d');g.scale(SS,SS);g.translate(size/2,size/2);fn(g);return{c,size};}
function poly(g,n,r,rot){rot=rot===undefined?-Math.PI/2:rot;g.beginPath();for(let i=0;i<n;i++){const a=rot+i*TAU/n,x=Math.cos(a)*r,y=Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();}
function neon(g,color,lw,glow){lw=lw||2.4;glow=glow||12;g.shadowColor=color;g.shadowBlur=glow;g.strokeStyle=color;g.lineWidth=lw;g.stroke();g.stroke();g.shadowBlur=0;g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=Math.max(1,lw*.42);g.stroke();}
function shapePath(g,type,r){
  type=ETYPES[type]?.shape||type;
  switch(type){
    case 'drone':case 'leech':poly(g,4,r,0);break;
    case 'swarmling':poly(g,3,r,0);break;
    case 'weaver':case 'shield':case 'shieldBroken':poly(g,4,r,Math.PI/4);break;
    case 'dart':g.beginPath();g.moveTo(r*1.35,0);g.lineTo(-r*.8,r*.78);g.lineTo(-r*.35,0);g.lineTo(-r*.8,-r*.78);g.closePath();break;
    case 'kamikaze':case 'juggernaut':poly(g,3,r,0);break;
    case 'splitter':case 'mini':case 'phaser':case 'brood':case 'hydraling':poly(g,6,r);break;
    case 'bulwark':poly(g,5,r);break;
    case 'turret':case 'mortar':case 'orbiter':g.beginPath();g.arc(0,0,r,0,TAU);break;
    case 'sniper':g.beginPath();g.moveTo(r*1.6,0);g.lineTo(0,r*.55);g.lineTo(-r*1.1,0);g.lineTo(0,-r*.55);g.closePath();break;
    case 'spinner':poly(g,8,r);break;
    case 'boss':case 'hydra':poly(g,6,r);break;
    case 'titan':poly(g,4,r,Math.PI/4);break;
    default:poly(g,4,r,0);break;
  }
}
function drawEnemyShape(g,type,r,color){
  const definition=ETYPES[type];
  if(definition?.drawShape)definition.drawShape(g,r,color);
  else shapePath(g,type,r);
}
function makeEnemySpr(type,r,color){
  const pad=(r>30)?52:34,definition=ETYPES[type];
  const spr=bake(r*2+pad,g=>{
    drawEnemyShape(g,type,r,color);g.fillStyle=colA(color,.13);g.fill();neon(g,color,r>30?3.2:2.4,r>30?20:12);
    if(type==='weaver'){poly(g,4,r*.45,Math.PI/4);g.strokeStyle=color;g.lineWidth=1.4;g.stroke();}
    if(type==='splitter'||type==='hydraling'){poly(g,3,r*.42);g.strokeStyle=color;g.lineWidth=1.5;g.stroke();}
    if(type==='bulwark'){poly(g,5,r*.6);g.strokeStyle=color;g.lineWidth=1.6;g.stroke();g.beginPath();g.arc(0,0,2.4,0,TAU);g.fillStyle='#fff';g.fill();}
    if(type==='turret'||type==='sniper'){g.beginPath();g.moveTo(r*.3,0);g.lineTo(r*1.45,0);g.strokeStyle=color;g.lineWidth=3;g.shadowColor=color;g.shadowBlur=8;g.stroke();g.shadowBlur=0;g.beginPath();g.arc(0,0,r*.4,0,TAU);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.4;g.stroke();}
    if(type==='spinner'){poly(g,4,r*.5,Math.PI/4);g.strokeStyle=color;g.lineWidth=1.6;g.stroke();}
    if(type==='mortar'){g.beginPath();g.arc(0,0,r*.55,0,TAU);g.strokeStyle=color;g.lineWidth=1.6;g.stroke();g.beginPath();g.arc(0,0,2,0,TAU);g.fillStyle='#fff';g.fill();}
    if(type==='orbiter'){g.beginPath();g.arc(0,0,r*1.45,0,TAU);g.strokeStyle=colA(color,.6);g.lineWidth=1.4;g.stroke();}
    if(type==='kamikaze'){g.beginPath();g.arc(0,0,r*.32,0,TAU);g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=8;g.fill();g.shadowBlur=0;}
    if(type==='brood'){poly(g,6,r*.6,Math.PI/6-Math.PI/2);g.strokeStyle=color;g.lineWidth=1.8;g.stroke();g.beginPath();g.arc(0,0,r*.22,0,TAU);g.fillStyle='rgba(255,255,255,.85)';g.fill();}
    if(type==='juggernaut'){poly(g,3,r*.55,0);g.strokeStyle=color;g.lineWidth=1.8;g.stroke();}
    if(type==='shield'){g.beginPath();g.arc(0,0,r*1.35,-1.15,1.15);g.strokeStyle='#fff';g.lineWidth=2.6;g.shadowColor=color;g.shadowBlur=10;g.stroke();g.shadowBlur=0;}
    if(type==='boss'){poly(g,6,r*.68,Math.PI/6-Math.PI/2);g.shadowColor=C.violet;g.shadowBlur=14;g.strokeStyle=C.violet;g.lineWidth=2.2;g.stroke();g.shadowBlur=0;g.beginPath();g.arc(0,0,r*.26,0,TAU);g.fillStyle='rgba(255,255,255,.92)';g.shadowColor='#fff';g.shadowBlur=16;g.fill();g.shadowBlur=0;}
    if(type==='hydra'){for(let k=0;k<3;k++){const a=k*TAU/3-Math.PI/2;g.beginPath();g.arc(Math.cos(a)*r*.5,Math.sin(a)*r*.5,r*.2,0,TAU);g.strokeStyle=C.magenta;g.lineWidth=2;g.shadowColor=C.magenta;g.shadowBlur=10;g.stroke();g.shadowBlur=0;}}
    if(type==='titan'){poly(g,4,r*.66,Math.PI/4);g.shadowColor=C.ice;g.shadowBlur=12;g.strokeStyle=C.ice;g.lineWidth=2.2;g.stroke();g.shadowBlur=0;g.beginPath();g.arc(0,0,r*.24,0,TAU);g.fillStyle='rgba(255,255,255,.92)';g.shadowColor='#fff';g.shadowBlur=16;g.fill();g.shadowBlur=0;}
    if(definition?.decorate)definition.decorate(g,r,color);
  });
  const white=bake(r*2+pad,g=>{drawEnemyShape(g,type,r,color);g.fillStyle='rgba(255,255,255,.85)';g.shadowColor='#fff';g.shadowBlur=10;g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();});
  return{spr,white};
}
for(const k in ETYPES){const d=ETYPES[k];const s=makeEnemySpr(k,d.r,d.color);d.spr=s.spr;d.white=s.white;}
ETYPES.shield.brokenSpr=makeEnemySpr('shieldBroken',ETYPES.shield.r,ETYPES.shield.color).spr;
ETYPES.boss.spr2=makeEnemySpr('boss',44,C.red).spr;
ETYPES.hydra.spr2=makeEnemySpr('hydra',38,C.magenta).spr;
ETYPES.titan.spr2=makeEnemySpr('titan',40,C.hot).spr;
const SPR={};
SPR.player=bake(64,g=>{
  g.beginPath();g.moveTo(15,0);g.lineTo(-11,10);g.lineTo(-6,0);g.lineTo(-11,-10);g.closePath();
  g.fillStyle=colA(C.cyan,.16);g.fill();neon(g,C.cyan,2.6,14);
  g.beginPath();g.arc(3,0,2.2,0,TAU);g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=8;g.fill();
});
function bulletSpr(color){return bake(46,g=>{
  g.beginPath();g.moveTo(-9,-3);g.lineTo(9,-3);g.arc(9,0,3,-Math.PI/2,Math.PI/2);g.lineTo(-9,3);g.arc(-9,0,3,Math.PI/2,Math.PI*1.5);g.closePath();
  g.shadowColor=color;g.shadowBlur=11;g.fillStyle='#fff';g.fill();g.strokeStyle=color;g.lineWidth=2;g.stroke();g.stroke();
});}
SPR.bullet=bulletSpr(C.cyan);
SPR.bulletCrit=bulletSpr(C.amber);
SPR.blade=bulletSpr(C.lime);
SPR.ebullet=bake(34,g=>{
  g.beginPath();g.arc(0,0,5.5,0,TAU);g.fillStyle='#fff';g.shadowColor=C.hot;g.shadowBlur=13;g.fill();
  g.beginPath();g.arc(0,0,8,0,TAU);g.strokeStyle=colA(C.hot,.75);g.lineWidth=2;g.stroke();
});
SPR.drone=bake(34,g=>{
  g.beginPath();g.moveTo(8,0);g.lineTo(-6,6);g.lineTo(-3,0);g.lineTo(-6,-6);g.closePath();
  g.fillStyle=colA(C.ice,.2);g.fill();neon(g,C.ice,1.8,8);
});
/* Gold supply caches — deliberately unlike any enemy */
SPR.cache=bake(56,g=>{
  poly(g,4,12,Math.PI/4);
  g.fillStyle='rgba(255,244,214,.95)';g.shadowColor=C.gold;g.shadowBlur=16;g.fill();
  g.strokeStyle=C.gold;g.lineWidth=2.6;g.stroke();g.stroke();g.shadowBlur=0;
  poly(g,4,17,Math.PI/4);g.strokeStyle=colA(C.gold,.55);g.lineWidth=1.4;g.setLineDash([4,4]);g.stroke();g.setLineDash([]);
});
/* ============================== CANVAS / GRID / BACKDROP ============================== */
let W=innerWidth,H=innerHeight,DPR=1,bgCv=null,vigCv=null,grid=null;
const cam={s:1,tx:0,ty:0};
class Grid{
  constructor(w,h){
    this.sp=w<720?60:54;
    this.cols=Math.max(6,Math.round(w/this.sp)+1);
    this.rows=Math.max(6,Math.round(h/this.sp)+1);
    this.ox=(w-(this.cols-1)*this.sp)/2;this.oy=(h-(this.rows-1)*this.sp)/2;
    this.p=[];this.pulse=0;
    for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++)
      this.p.push({x:this.ox+c*this.sp,y:this.oy+r*this.sp,dx:0,dy:0,vx:0,vy:0});
  }
  impulse(x,y,rad,f){
    if(impBudget<=0)return;impBudget--;
    const r2=rad*rad;
    for(const p of this.p){
      const dx=p.x+p.dx-x,dy=p.y+p.dy-y,d2=dx*dx+dy*dy;
      if(d2<r2&&d2>1){const d=Math.sqrt(d2),k=(1-d/rad)*f/d;
        p.vx=clamp(p.vx+dx*k,-420,420);p.vy=clamp(p.vy+dy*k,-420,420);}
    }
  }
  update(dt){
    const K=34,D=5.4;
    for(const p of this.p){
      p.vx+=(-p.dx*K-p.vx*D)*dt;p.vy+=(-p.dy*K-p.vy*D)*dt;
      p.dx+=p.vx*dt;p.dy+=p.vy*dt;
    }
    this.pulse=Math.max(0,this.pulse-dt*1.6);
  }
  pass(step,style,lw){
    const{cols,rows,p}=this;
    ctx.strokeStyle=style;ctx.lineWidth=lw;ctx.beginPath();
    for(let r=0;r<rows;r+=step){let i=r*cols;ctx.moveTo(p[i].x+p[i].dx,p[i].y+p[i].dy);for(let c=1;c<cols;c++){i=r*cols+c;ctx.lineTo(p[i].x+p[i].dx,p[i].y+p[i].dy);}}
    for(let c=0;c<cols;c+=step){ctx.moveTo(p[c].x+p[c].dx,p[c].y+p[c].dy);for(let r=1;r<rows;r++){const i=r*cols+c;ctx.lineTo(p[i].x+p[i].dx,p[i].y+p[i].dy);}}
    ctx.stroke();
  }
  render(){
    this.pass(1,colA(C.cyan,.06+this.pulse*.09),1);
    this.pass(4,colA(C.violet,.13+this.pulse*.16),1.2);
  }
}
function buildBackdrop(){
  bgCv=document.createElement('canvas');bgCv.width=W;bgCv.height=H;
  const g=bgCv.getContext('2d');
  const lg=g.createLinearGradient(0,0,0,H);
  lg.addColorStop(0,'#04050e');lg.addColorStop(.45,'#0a0e24');lg.addColorStop(1,'#150a2e');
  g.fillStyle=lg;g.fillRect(0,0,W,H);
  function neb(x,y,r,color,a){const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,colA(color,a));rg.addColorStop(1,colA(color,0));g.fillStyle=rg;g.fillRect(0,0,W,H);}
  neb(W*.2,H*.15,W*.55,C.cyan,.09);
  neb(W*.85,H*.7,W*.5,C.magenta,.07);
  neb(W*.6,H*1.05,W*.55,C.violet,.08);
  for(let i=0;i<150;i++){
    const x=Math.random()*W,y=Math.random()*H,r=Math.random()<.9?rand(.4,1):rand(1.2,1.9);
    const col=Math.random()<.75?'#cfe6ff':pick([C.cyan,C.magenta,C.amber]);
    g.fillStyle=colA(col,rand(.15,.65));
    if(r>1.1){g.shadowColor=col;g.shadowBlur=6;}
    g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowBlur=0;
  }
  vigCv=document.createElement('canvas');vigCv.width=W;vigCv.height=H;
  const v=vigCv.getContext('2d');
  const rg=v.createRadialGradient(W/2,H/2,Math.min(W,H)*.36,W/2,H/2,Math.hypot(W,H)*.62);
  rg.addColorStop(0,'rgba(2,3,10,0)');rg.addColorStop(1,'rgba(2,3,10,.62)');
  v.fillStyle=rg;v.fillRect(0,0,W,H);
}
function resize(){
  W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,COARSE?1.75:2);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  cv.style.width=W+'px';cv.style.height=H+'px';
  buildBackdrop();grid=new Grid(W,H);
  P.x=clamp(P.x,20,W-20);P.y=clamp(P.y,20,H-20);
  for(const e of enemies){e.x=clamp(e.x,10,W-10);e.y=clamp(e.y,10,H-10);}
  for(const p of pickups){p.x=clamp(p.x,16,W-16);p.y=clamp(p.y,16,H-16);}
}

/* ============================== SPATIAL HASH ============================== */
const CELL=72;
class Hash{
  constructor(){this.m=new Map();this.used=[];}
  clear(){for(const k of this.used)this.m.get(k).length=0;this.used.length=0;}
  insert(e){
    const k=(Math.floor(e.x/CELL)+512)*2048+(Math.floor(e.y/CELL)+512);
    let a=this.m.get(k);
    if(!a){a=[];this.m.set(k,a);}
    if(!a.length)this.used.push(k);
    a.push(e);
  }
  near(x,y,r,fn){
    const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);
    for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){
      const a=this.m.get((cx+512)*2048+(cy+512));
      if(!a)continue;
      for(let i=0;i<a.length;i++)if(fn(a[i])===true)return;
    }
  }
}
const EH=new Hash(),BH=new Hash();

/* ============================== AUDIO ============================== */
let AC=null,master=null,sfxG=null,musG=null,delayN=null,sfxDelayN=null,noiseBuf=null;
const legacyMuted=LS.get('muted',false);
let musicOn=LS.get('musicOn',!legacyMuted),sfxOn=LS.get('sfxOn',!legacyMuted);
let nextT=0,mStep=0,arpIdx=2,intensity=0,lastBoom=0,lastShoot=0,lastGraze=0,lastHit=0,lastZap=0,frameVoices=8;
const SPB=60/118;
const mtof=m=>440*Math.pow(2,(m-69)/12);
function makeDelay(destination){
  const delay=AC.createDelay(.7);delay.delayTime.value=.29;
  const feedback=AC.createGain();feedback.gain.value=.34;
  delay.connect(feedback);feedback.connect(delay);delay.connect(destination);
  return delay;
}
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=6;
    master=AC.createGain();master.gain.value=1;
    master.connect(comp);comp.connect(AC.destination);
    sfxG=AC.createGain();sfxG.gain.value=sfxOn ? .9 : 0;sfxG.connect(master);
    musG=AC.createGain();musG.gain.value=musicOn ? .5 : 0;musG.connect(master);
    delayN=makeDelay(musG);
    sfxDelayN=makeDelay(sfxG);
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    nextT=AC.currentTime+.1;mStep=0;
    setInterval(schedule,30);
  }catch(e){AC=null;}
}
function setIntensity(n){intensity=n;}
function tone(o){
  const isMusic=o.dest===musG;
  if(!AC||(isMusic?!musicOn:!sfxOn))return;
  if(!isMusic){if(frameVoices<=0)return;frameVoices--;}
  try{
    const t=o.t||AC.currentTime;
    const osc=AC.createOscillator();osc.type=o.type||'sine';
    osc.frequency.setValueAtTime(Math.max(20,o.f0),t);
    if(o.f1)osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.f1),t+o.dur);
    const g=AC.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,o.vol),t+(o.att||.006));
    g.gain.exponentialRampToValueAtTime(.0001,t+o.dur);
    let node=osc;
    if(o.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp1)f.frequency.exponentialRampToValueAtTime(o.lp1,t+o.dur);osc.connect(f);node=f;}
    node.connect(g);g.connect(o.dest||sfxG);
    if(o.echo)g.connect(isMusic?delayN:sfxDelayN);
    osc.start(t);osc.stop(t+o.dur+.08);
  }catch(e){}
}
function noise(o){
  const isMusic=o.dest===musG;
  if(!AC||(isMusic?!musicOn:!sfxOn))return;
  if(!isMusic){if(frameVoices<=0)return;frameVoices--;}
  try{
    const t=o.t||AC.currentTime;
    const src=AC.createBufferSource();src.buffer=noiseBuf;
    const f=AC.createBiquadFilter();f.type=o.ft||'lowpass';
    f.frequency.setValueAtTime(o.f0||2000,t);
    if(o.f1)f.frequency.exponentialRampToValueAtTime(Math.max(30,o.f1),t+o.dur);
    const g=AC.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,o.vol),t+.005);
    g.gain.exponentialRampToValueAtTime(.0001,t+o.dur);
    src.connect(f);f.connect(g);g.connect(o.dest||sfxG);
    src.start(t);src.stop(t+o.dur+.05);
  }catch(e){}
}
const S={
  shoot(){if(!AC||!sfxOn)return;if(AC.currentTime-lastShoot<.05)return;lastShoot=AC.currentTime;tone({type:'square',f0:720*rand(.95,1.06),f1:380,dur:.06,vol:.06});},
  hit(){if(!AC||!sfxOn)return;if(AC.currentTime-lastHit<.05)return;lastHit=AC.currentTime;noise({ft:'highpass',f0:2600,dur:.04,vol:.05});},
  boom(sz){if(!AC||!sfxOn)return;if(AC.currentTime-lastBoom<.07)return;lastBoom=AC.currentTime;sz=sz||1;noise({f0:1900,f1:220,dur:.26+.16*sz,vol:.18+.1*sz});tone({type:'sine',f0:150,f1:45,dur:.22,vol:.2*sz});},
  zap(){if(!AC||!sfxOn)return;if(AC.currentTime-lastZap<.08)return;lastZap=AC.currentTime;tone({type:'sawtooth',f0:1400,f1:260,dur:.07,vol:.08,lp:3000});},
  graze(){if(!AC||!sfxOn)return;if(AC.currentTime-lastGraze<.08)return;lastGraze=AC.currentTime;tone({type:'triangle',f0:1500,f1:1900,dur:.05,vol:.06});},
  drain(){tone({type:'sawtooth',f0:600,f1:140,dur:.25,vol:.16,lp:1200});},
  pickup(){if(!AC)return;const t=AC.currentTime;tone({type:'triangle',f0:660,dur:.09,vol:.15,t});tone({type:'triangle',f0:990,dur:.13,vol:.15,t:t+.07});},
  mult(m){if(!AC)return;const t=AC.currentTime,f=330*Math.pow(1.12,m);tone({type:'triangle',f0:f,dur:.14,vol:.17,t});tone({type:'triangle',f0:f*1.5,dur:.2,vol:.15,t:t+.06,echo:true});},
  wave(){if(!AC)return;const t=AC.currentTime;[392,523,659].forEach((f,i)=>tone({type:'triangle',f0:f,dur:.13,vol:.14,t:t+i*.09,echo:true}));},
  clear(){if(!AC)return;const t=AC.currentTime;[523,659,784,1046].forEach((f,i)=>tone({type:'triangle',f0:f,dur:.11,vol:.14,t:t+i*.07,echo:true}));},
  upgrade(){if(!AC)return;const t=AC.currentTime;[523,659,784].forEach(f=>tone({type:'triangle',f0:f,dur:.5,vol:.09,t,echo:true}));tone({type:'triangle',f0:1568,dur:.3,vol:.08,t:t+.12,echo:true});},
  anom(){if(!AC)return;const t=AC.currentTime;tone({type:'sawtooth',f0:110,dur:1.1,vol:.16,t,lp:600,lp1:200});tone({type:'triangle',f0:880,f1:1760,dur:.5,vol:.1,t:t+.1,echo:true});tone({type:'triangle',f0:659,f1:1318,dur:.6,vol:.1,t:t+.3,echo:true});},
  pact(){if(!AC)return;const t=AC.currentTime;[220,330,440,660].forEach(f=>tone({type:'sawtooth',f0:f,dur:.7,vol:.07,t,lp:1800,echo:true}));noise({f0:4000,f1:400,dur:.5,vol:.12,t});},
  alarm(){if(!AC)return;const t=AC.currentTime;for(let i=0;i<4;i++)tone({type:'square',f0:i%2?494:660,dur:.13,vol:.1,t:t+i*.16});},
  hurt(){noise({f0:2600,f1:180,dur:.4,vol:.35});tone({type:'sawtooth',f0:240,f1:50,dur:.35,vol:.22});},
  die(){noise({f0:3000,f1:100,dur:.9,vol:.4});tone({type:'sine',f0:200,f1:28,dur:.9,vol:.35});},
  bomb(){tone({type:'sine',f0:190,f1:28,dur:.7,vol:.45});noise({f0:5000,f1:120,dur:.75,vol:.35});},
  bossDown(){S.bomb();if(!AC)return;const t=AC.currentTime+.3;[523,659,784,1046,1318].forEach((f,i)=>tone({type:'triangle',f0:f,dur:.14,vol:.15,t:t+i*.08,echo:true}));},
  shield(){tone({type:'square',f0:1150,f1:240,dur:.18,vol:.18});noise({ft:'highpass',f0:3000,dur:.12,vol:.12});},
  dry(){tone({type:'square',f0:180,dur:.07,vol:.1});},
  tick(){tone({type:'square',f0:900,dur:.05,vol:.08});},
  stab(){tone({type:'triangle',f0:880,f1:1320,dur:.12,vol:.13});},
  over(){if(!AC)return;const t=AC.currentTime;[330,262,208,165].forEach((f,i)=>tone({type:'sawtooth',f0:f,dur:.3,vol:.14,t:t+i*.22,lp:1400}));noise({f0:900,f1:90,dur:1.2,vol:.15,t});}
};
const BASS=[33,33,36,31];
const PADS=[[57,60,64],[57,60,64],[60,64,67],[55,59,62]];
const ARPS=[[57,60,64,67,69,72],[57,60,64,67,69,72],[60,64,67,71,72,76],[55,59,62,67,71,74]];
function schedule(){
  if(!AC)return;
  while(nextT<AC.currentTime+.16){stepMusic(mStep,nextT);mStep=(mStep+1)%64;nextT+=SPB/4;}
}
function stepMusic(s,t){
  if(!AC||!musicOn)return;
  const bar=Math.floor(s/16);
  if(s%4===0){const note=BASS[bar]+((s%16===12)?12:0);tone({type:'sawtooth',f0:mtof(note),dur:.24,vol:.3,t,lp:260,lp1:120,dest:musG,att:.004});}
  if(s%16===0)for(const n of PADS[bar])tone({type:'sine',f0:mtof(n),dur:3.4,vol:.045,t,att:.9,dest:musG});
  if(intensity>=1&&s%2===0){const tones=ARPS[bar];arpIdx=clamp(arpIdx+randi(-1,2),0,tones.length-1);tone({type:'triangle',f0:mtof(tones[arpIdx]+12),dur:.16,vol:.09,t,dest:musG,echo:true});}
  if(intensity>=1&&s%8===4)tone({type:'sine',f0:130,f1:42,dur:.12,vol:.22,t,dest:musG});
  if(intensity>=2&&s%4===2)noise({ft:'highpass',f0:7000,dur:.03,vol:.05,t,dest:musG});
}
function saveAudioSettings(){
  LS.set('musicOn',musicOn);LS.set('sfxOn',sfxOn);
}
function updateAudioGains(){
  if(!AC)return;
  sfxG.gain.setTargetAtTime(sfxOn ? .9 : 0,AC.currentTime,.02);
  musG.gain.setTargetAtTime(musicOn ? .5 : 0,AC.currentTime,.02);
}
function setAudioChannel(channel,enabled){
  if(channel==='music')musicOn=enabled;else sfxOn=enabled;
  saveAudioSettings();updateAudioGains();syncAudioControls();
}
function toggleMusic(){setAudioChannel('music',!musicOn);}
function toggleSfx(){setAudioChannel('sfx',!sfxOn);}
function toggleMute(){
  // M is a quick all-sound mute; the two channel toggles remain independent.
  const enable=!musicOn&&!sfxOn;
  musicOn=enable;sfxOn=enable;
  saveAudioSettings();updateAudioGains();syncAudioControls();
}
function syncAudioControls(){
  for(const btn of el.audioToggles){
    const enabled=btn.dataset.audioToggle==='music'?musicOn:sfxOn;
    btn.setAttribute('aria-pressed',String(enabled));
    const state=btn.querySelector('.audio-state');
    if(state)state.textContent=enabled?'ON':'OFF';
  }
  syncMuteIcon();
}
function syncMuteIcon(){
  const muted=!musicOn&&!sfxOn;
  el.icoOn.hidden=muted;el.icoOff.hidden=!muted;
  el.muteBtn.setAttribute('aria-label',muted?'Unmute all sound (M)':'Mute all sound (M)');
  el.muteBtn.title=muted?'Unmute all sound (M)':'Mute all sound (M)';
}

/* ============================== STATE ============================== */
let state='menu';
function setState(s){state=s;document.body.dataset.state=s;}
const DIFFS={
  rookie:{name:'ROOKIE',desc:'A gentler storm · 4 hull · 3 novas · score ×0.8',spawn:1.3,speed:.85,lives:4,bombs:3,score:.8,budget:.7,bossHp:.8},
  veteran:{name:'VETERAN',desc:'The intended storm · 3 hull · 2 novas · score ×1.0',spawn:1,speed:1,lives:3,bombs:2,score:1,budget:1,bossHp:1},
  overdrive:{name:'OVERDRIVE',desc:'Relentless, dense, meaner · 2 hull · score ×1.6',spawn:.7,speed:1.18,lives:2,bombs:2,score:1.6,budget:1.35,bossHp:1.25}
};
let selDiff=LS.get('diff','veteran');if(!DIFFS[selDiff])selDiff='veteran';
let diff=DIFFS[selDiff];
let best=LS.get('best',0),bestWave=LS.get('bestWave',0);
let score=0,displayScore=0,mult=1,comboKills=0,comboT=0,decayT=1.1,maxMult=1;
let wave=0,waveActive=false,spawnQ=[],spawnT=0,burstN=0,trickleT=0,bossIdx=0,bossRef=null,bossMax=1;
let spawnPattern=null,spawnPatternState={},spawnCursor=0,spawnBatch=0;
const waveDirector=createWaveDirector();
let kills=0,shots=0,hits=0,bombsUsed=0,grazes=0,runT=0,rerolls=1,lv={};
let elitesKilled=0,anomaliesTaken=0,anomPity=0,killPity=0,surge=false,enemyBoost=1;
let muts=[],weaponStacks={},curAnom=null,helixRot=0;
let time=0,shakeMag=0,shakeX=0,shakeY=0,zoomKick=0,flashA=0,flashC='255,255,255';
let cineT=0,cineF=1,cine=1,slowF=1,crossKick=0,ambT=0;
let choices=[],bannerTimer=null,eid=1,impBudget=5,fxb=220,Q=1;
const enemies=[],bullets=[],ebullets=[],pickups=[],rings=[],popups=[],pending=[],timers=[],zaps=[],zones=[];
const bpool=[],ebpool=[];
const PARTS=[];let partCur=0;const PCAP=Math.max(300,Math.round((COARSE?460:820)*(RM?.6:1)));
const droneT=[],droneTgt=[],droneRT=[];
const P={x:0,y:0,vx:0,vy:0,rot:-Math.PI/2,aim:-Math.PI/2,
  fireRate:6,dmg:1,bullets:1,pierce:0,speed:300,magnet:100,crit:0,critMul:2,
  bulletSpeed:720,bulletSize:1,bulletLife:1.5,ricochet:0,homing:0,orbitals:0,drones:0,
  chain:0,detonate:0,frost:0,lifesteal:0,thorns:0,backshot:0,splitshot:0,
  comboWin:5,scoreMul:1,grazeR:30,grazeMul:1,pickLife:1,
  cd:0,invuln:0,dead:false,shield:false,lives:3,bombs:2,bombMax:3,stabPerWave:0,stabCharges:0,
  triT:0,rapidT:0,slowT:0,bombCd:0,engineT:0,thT:0};
const mouse={x:W/2,y:H/2,active:false};
let mouseDown=false,firingNow=false,aimSrc='move';
let touchMode=COARSE,moveStick=null,aimStick=null;
const keys={};
let menuDeco=[],menuRipT=1;
const shakeScale=RM?.3:1;
const heatColor=m=>m>=8?C.magenta:m>=5?C.amber:m>=3?C.lime:C.cyan;
const TIPS=[
  'Anomaly pacts stack multiplicatively. Two Glass Cannons = ×9 damage.',
  'Shieldbearers have a heavy shield — break it, flank them, or use orbitals.',
  'Leeches drain your multiplier instead of your hull. Kill them at range.',
  'Kamikazes detonate on death — their blast kills other enemies too. Use it.',
  'Mortar zones telegraph for a full second. Walk out, then punish.',
  'Weapon protocols stack. Rail + Scattergun + Flak = a piercing explosive storm.',
  'Broodmothers spawn endlessly. Uncapped swarms cut both ways — detonate rounds love them.',
  'Stabilizer charges save your ×10 once per wave each. Stack them.',
  'Ricochet + Boomerang protocol turns the arena into a blender.',
  'The swarm is uncapped. So are your modules. Out-scale it.'
];
function after(sec,fn){timers.push({t:sec,fn});}
function clearTimers(){timers.length=0;}
function setCine(f,dur){cineF=f;cineT=Math.max(cineT,dur);}
function addShake(m){shakeMag=Math.min(26,Math.max(shakeMag,m));}
function flash(rgb,a){flashC=rgb;flashA=Math.max(flashA,a);}

// Content modules receive a small, explicit API instead of closing over the
// engine. This keeps their apply/hooks independently testable and makes the
// engine's state changes visible to content authors in one place.
function makeContentApi(){
  return {
    player:P, enemies, pending, wave, diff, stacks:weaponStacks, W, H,
    makeEnemy, explodeKam,
    addScore(amount){score+=amount;},
    showPopup(text,color,size){popup(P.x,P.y-30,text,color,size);},
    syncLives,syncBombs,
    installUpgrade(upgrade){
      upgrade.apply(P);
      lv[upgrade.id]=(lv[upgrade.id]||0)+1;
    },
    setHelixRotation(value){helixRot=value;},
    boostEnemies(multiplier){
      enemyBoost*=multiplier;
      for(const e of enemies)e.speed*=multiplier;
    }
  };
}

/* ============================== FX (pooled) ============================== */
function spawnPart(x,y,vx,vy,life,size,color,streak){
  let p;
  if(PARTS.length<PCAP){p={};PARTS.push(p);}else{p=PARTS[partCur];partCur=(partCur+1)%PCAP;}
  p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.life=life;p.max=life;p.size=size;p.color=color;p.streak=streak;p.on=true;
}
function burst(x,y,color,n,sp,life,size){
  life=life||.7;size=size||2.4;n=Math.max(2,Math.round(n*Q*(RM?.6:1)));
  for(let i=0;i<n;i++){
    const a=rand(0,TAU),s=rand(.25,1)*sp;
    spawnPart(x,y,Math.cos(a)*s,Math.sin(a)*s,rand(.5,1)*life,size*rand(.7,1.4),color,Math.random()<.7);
  }
}
function ring(x,y,color,r0,vr,life,width){
  if(Q<.7&&Math.random()<.5)return;
  if(rings.length>48)rings.shift();
  rings.push({x,y,r:r0,vr,life,max:life,color,width,dead:false});
}
function popup(x,y,txt,color,size,life,vy){
  if(popups.length>24)popups.shift();
  popups.push({x,y,txt,color,size:size||14,life:life||.9,max:life||.9,vy:vy===undefined?-46:vy,dead:false});
}
function centerPopup(txt,color,size){popup(W/2,H*.3,txt,color,size||26,1.25,-24);}
function addZap(x1,y1,x2,y2){
  if(zaps.length>40)zaps.shift();
  zaps.push({x1,y1,x2,y2,mx:(x1+x2)/2+rand(-14,14),my:(y1+y2)/2+rand(-14,14),life:.14,max:.14,dead:false});
}
function updateFx(dt){
  for(const p of PARTS){if(!p.on)continue;p.life-=dt;if(p.life<=0){p.on=false;continue;}
    p.x+=p.vx*dt;p.y+=p.vy*dt;const dr=Math.exp(-2.6*dt);p.vx*=dr;p.vy*=dr;}
  for(const r of rings){r.life-=dt;if(r.life<=0){r.dead=true;continue;}r.r+=r.vr*dt;r.vr*=Math.exp(-1.6*dt);}
  for(const p of popups){p.life-=dt;if(p.life<=0){p.dead=true;continue;}p.y+=p.vy*dt;}
  for(const z of zaps){z.life-=dt;if(z.life<=0)z.dead=true;}
  compact(rings);compact(popups);compact(zaps);
}
function compact(a){let w=0;for(let i=0;i<a.length;i++)if(!a[i].dead)a[w++]=a[i];a.length=w;}

/* ============================== ENTITIES ============================== */
function makeEnemy(type,x,y){
  const d=ETYPES[type];
  const scale=(1+Math.min(1.1,wave*.045))*enemyBoost;
  const hpMul=1+wave*.10;
  const e={id:eid++,type,x,y,vx:0,vy:0,r:d.r,hp:scaleEnemyHealth(d.hp,wave,d.oneShot),maxHp:0,shieldHp:0,shieldMax:0,score:d.score,color:d.color,
    speed:d.speed*scale*diff.speed,rot:rand(0,TAU),t:rand(0,9),phase:rand(0,TAU),
    spawnT:.35,flash:0,dead:false,elite:false,ds:'aim',st:rand(.3,.6),fireT:rand(.7,1.4),
    atkT:2.2,atk2T:1.8,spawnMinT:5,phT:rand(1.4,2.4),lockA:0,frost:0,bladeCd:0,trailT:0,
    armRot:rand(0,TAU),zoneT:3,stage1:false,stage2:false,bounces:0};
  e.maxHp=e.hp;
  if(d.boss){
    const baseHp=d.hp+60*(bossIdx-1)+wave*8;
    e.hp=e.maxHp=scaleBossHealth(baseHp,bossIdx,diff.bossHp);
    e.spawnT=1;
  }
  if(d.bossAdd){e.hp=e.maxHp=Math.max(20,Math.round(bossMax*.22));e.elite=true;}
  if(!e.elite&&!d.oneShot&&wave>=5&&!d.boss&&!d.bossAdd&&Math.random()<(surge?.25:.12)){
    e.elite=true;e.hp=e.maxHp=e.hp*3;e.r*=1.3;e.score*=4;e.speed*=.9;
  }
  if(d.shieldHp&&!d.oneShot)e.shieldMax=e.shieldHp=Math.ceil(d.shieldHp*hpMul*(e.elite?3:1));
  return e;
}
const SPAWN_MARGIN=30;
function edgePoint(side,t){
  t=clamp(t,0,1);
  const x0=SPAWN_MARGIN,x1=W-SPAWN_MARGIN,y0=SPAWN_MARGIN,y1=H-SPAWN_MARGIN;
  if(side===0)return [lerp(x0,x1,t),y0];
  if(side===1)return [lerp(x0,x1,t),y1];
  if(side===2)return [x0,lerp(y0,y1,t)];
  return [x1,lerp(y0,y1,t)];
}
function randomEdgePoint(){return edgePoint(randi(0,4),Math.random());}
function spawnSafeDistance(){return Math.min(170,Math.min(W,H)*.32);}
function spawnDistance2(x,y){const dx=x-P.x,dy=y-P.y;return dx*dx+dy*dy;}
function farthestEdgePoint(){
  const m=SPAWN_MARGIN;
  const points=[[m,m],[W-m,m],[m,H-m],[W-m,H-m]];
  let best=points[0],bestD=-1;
  for(const p of points){
    const d=spawnDistance2(p[0],p[1]);
    if(d>bestD){bestD=d;best=p;}
  }
  return best;
}
function closestEdgePoint(){
  const m=SPAWN_MARGIN;
  const candidates=[
    {d:P.y-m,p:[clamp(P.x,m,W-m),m]},
    {d:H-m-P.y,p:[clamp(P.x,m,W-m),H-m]},
    {d:P.x-m,p:[m,clamp(P.y,m,H-m)]},
    {d:W-m-P.x,p:[W-m,clamp(P.y,m,H-m)]}
  ];
  let best=candidates[0];
  for(let i=1;i<candidates.length;i++)if(candidates[i].d<best.d)best=candidates[i];
  return best.p;
}
function safeEdgePoint(x,y){
  const m=SPAWN_MARGIN,minD=spawnSafeDistance();
  x=clamp(x,m,W-m);y=clamp(y,m,H-m);
  if(spawnDistance2(x,y)>=minD*minD)return [x,y];
  // If the player has moved onto the preferred edge, find another safe edge
  // instead of materializing an enemy on top of them.
  for(let i=0;i<12;i++){
    const p=randomEdgePoint();
    if(spawnDistance2(p[0],p[1])>=minD*minD)return p;
  }
  return farthestEdgePoint();
}
function edgePos(){const p=randomEdgePoint();return safeEdgePoint(p[0],p[1]);}
function safeSpawnPoint(x,y){
  const m=SPAWN_MARGIN,minD=spawnSafeDistance();
  x=clamp(x,m,W-m);y=clamp(y,m,H-m);
  if(spawnDistance2(x,y)>=minD*minD)return [x,y];
  // Interior formations (the spiral) can be pushed away from the player while
  // preserving their general shape. Edge formations use safeEdgePoint instead.
  const base=spawnDistance2(x,y)>1?Math.atan2(y-P.y,x-P.x):rand(0,TAU);
  for(let i=0;i<16;i++){
    const a=base+i*TAU/16;
    const cx=P.x+Math.cos(a)*minD,cy=P.y+Math.sin(a)*minD;
    if(cx>=m&&cx<=W-m&&cy>=m&&cy<=H-m&&spawnDistance2(cx,cy)>=minD*minD)return [cx,cy];
  }
  return edgePos();
}
function spawnEnemy(type,x,y){
  if(enemies.length>2000)return null;
  const e=makeEnemy(type,x,y);
  enemies.push(e);
  if(ETYPES[type].boss){
    bossRef=e;bossMax=e.hp;trickleT=4;
    el.bossBar.hidden=false;
    el.bossLabel.textContent=BOSS_NAMES[type]+' MK.'+bossIdx;
    el.bossBar.classList.remove('enrage');
  }
  return e;
}
function spawnCluster(x,y,type='swarmling',count=clusterSize(type,wave)){
  const n=count;
  for(let i=0;i<n;i++){
    if(enemies.length+pending.length>2000)break;
    const e=makeEnemy(type,clamp(x+rand(-34,34),12,W-12),clamp(y+rand(-34,34),12,H-12));
    pending.push(e);
  }
}
function spawnPickup(x,y,type){
  if(pickups.length>8)pickups.shift();
  pickups.push({x:clamp(x,20,W-20),y:clamp(y,20,H-20),vx:rand(-40,40),vy:rand(-40,40),type:type||pickPickup(),t:rand(0,9),life:9*P.pickLife,dead:false});
}
function fireEbullet(x,y,a,sp){
  let eb;
  if(ebullets.length>=400){eb=ebullets[0];ebullets[0]=ebullets[ebullets.length-1];ebullets.pop();}
  else eb=ebpool.pop()||{};
  eb.x=x;eb.y=y;eb.vx=Math.cos(a)*sp;eb.vy=Math.sin(a)*sp;eb.life=8;eb.grazed=false;eb.dead=false;
  ebullets.push(eb);
}
function newBullet(x,y,a,spd,dmg,crit,pierce,size,life,flags){
  let b;
  if(bullets.length>=1600){b=bullets[0];bullets[0]=bullets[bullets.length-1];bullets.pop();}
  else b=bpool.pop()||{};
  b.x=x;b.y=y;b.a=a;b.spd=spd;b.vx=Math.cos(a)*spd;b.vy=Math.sin(a)*spd;
  b.dmg=dmg;b.crit=crit;b.pierce=pierce;b.size=size;b.life=life;b.maxLife=life;
  b.hit={};b.hasHit=false;b.t=0;b.ret=false;b.homT=0;b.tgt=null;b.child=false;
  b.drone=false;b.boom=false;b.flak=false;b.flakDone=false;b.pierceMax=pierce;b.ric=P.ricochet;b.hom=P.homing>0?(1.4+P.homing*1.5):0;
  if(flags)Object.assign(b,flags);
  bullets.push(b);
  return b;
}

/* ============================== COMBAT ============================== */
function comboNeed(){return 6+mult*3;}
function comboKill(){
  comboKills++;comboT=P.comboWin;decayT=1.1;
  if(comboKills>=comboNeed()&&mult<10){
    mult++;maxMult=Math.max(maxMult,mult);comboKills=0;
    centerPopup('×'+mult,heatColor(mult),30);
    ring(P.x,P.y,heatColor(mult),14,420,.5,3);
    S.mult(mult);syncMult();
  }
}
function breakEnemyShield(e){
  e.shieldHp=0;
  burst(e.x,e.y,C.ice,18,320,.7,2.8);
  ring(e.x,e.y,C.blue,e.r,420,.5,3);
  popup(e.x,e.y-e.r-10,'SHIELD BROKEN',C.ice,14);
  addShake(4);
  S.shield();
}
function hitEnemy(e,dmg,kx,ky,crit,depth){
  if(e.dead||e.spawnT>0)return;
  e.hp-=dmg;e.flash=.09;
  const definition=ETYPES[e.type];
  const kn=definition.knockback||.06;
  const bossScale=definition.boss?.1:1;
  e.vx+=(kx||0)*kn*bossScale;e.vy+=(ky||0)*kn*bossScale;
  if(e.hp<=0)killEnemy(e,true,false,crit,depth||0);
}
function chainZap(x,y,depth){
  if(P.chain<=0||fxb<=0)return;
  if(Math.random()>Math.min(.9,.12*P.chain))return;
  fxb--;
  let cx=x,cy=y;const hitIds={};
  const hops=1+P.chain,dmg=P.dmg*.6+P.chain;
  for(let h=0;h<hops;h++){
    let bestE=null,bestD=170*170;
    EH.near(cx,cy,170,e=>{
      if(e.dead||e.spawnT>0||hitIds[e.id])return;
      const dx=e.x-cx,dy=e.y-cy,d2=dx*dx+dy*dy;
      if(d2<bestD){bestD=d2;bestE=e;}
    });
    if(!bestE)break;
    hitIds[bestE.id]=1;
    addZap(cx,cy,bestE.x,bestE.y);
    cx=bestE.x;cy=bestE.y;
    hitEnemy(bestE,dmg,0,0,false,depth+1);
  }
  S.zap();
}
function detonate(x,y,depth,dmg,rad){
  if(fxb<=0)return;fxb--;
  ring(x,y,C.orange,8,460,.4,3);
  burst(x,y,C.orange,10,260,.5,2.4);
  EH.near(x,y,rad+46,e=>{
    if(e.dead||e.spawnT>0)return;
    const dx=e.x-x,dy=e.y-y,rr=rad+e.r;
    if(dx*dx+dy*dy<rr*rr)hitEnemy(e,dmg,dx*4,dy*4,false,depth+1);
  });
  S.boom(.5);
}
function explodeKam(e,depth){
  if(depth>4||fxb<=0)return;fxb--;
  burst(e.x,e.y,C.orange,24,380,.7,3);
  ring(e.x,e.y,C.orange,10,560,.5,4);
  grid.impulse(e.x,e.y,180,200);
  addShake(5);S.boom(.8);
  EH.near(e.x,e.y,86+46,o=>{
    if(o.dead||o===e||o.spawnT>0)return;
    const dx=o.x-e.x,dy=o.y-e.y,rr=86+o.r;
    if(dx*dx+dy*dy<rr*rr)hitEnemy(o,4+wave*.3,dx*5,dy*5,false,depth+1);
  });
  if(state==='playing'&&!P.dead&&P.invuln<=0){
    const dx=P.x-e.x,dy=P.y-e.y;
    if(dx*dx+dy*dy<92*92)playerHit();
  }
}
function killEnemy(e,scored,noSplit,crit,depth){
  if(e.dead)return;
  depth=depth||0;
  e.dead=true;kills++;killPity++;
  if(e.elite)elitesKilled++;
  if(!ETYPES[e.type].boss){
    burst(e.x,e.y,e.elite?C.gold:e.color,(12+(e.r>14?8:0)),300,.7,2.5);
    ring(e.x,e.y,e.elite?C.gold:e.color,e.r*.5,420,.4,2.6);
    grid.impulse(e.x,e.y,120+e.r*3,100+e.r*4);
    grid.pulse=Math.min(1,grid.pulse+.15);
    addShake(e.r>16?4:1.6);
    S.boom(e.r/22);
    if(e.r>=18)setCine(.55,.06);
  }
  const definition=ETYPES[e.type];
  if(definition.onKill)definition.onKill(e,makeContentApi(),depth,noSplit);
  if(definition.boss){bossDeath(e);return;}
  if(scored){
    const pts=Math.round(e.score*mult*diff.score*P.scoreMul*(surge?2:1));
    score+=pts;
    if(enemies.length<120||Math.random()<.12)popup(e.x,e.y-e.r-6,'+'+fmt(pts),crit?C.amber:(e.elite?C.gold:e.color),crit?16:13);
    comboKill();
    if(depth<5&&fxb>0){
      if(P.chain>0)chainZap(e.x,e.y,depth);
      if(P.detonate>0&&Math.random()<Math.min(.9,.1*P.detonate))detonate(e.x,e.y,depth,P.dmg*.4+P.detonate*.8,46+P.detonate*7);
      if(P.lifesteal>0&&Math.random()<Math.min(.8,.04*P.lifesteal)){P.lives++;popup(P.x,P.y-26,'+HULL',C.lime,13);syncLives();}
      if(P.frost>0){}
      if(Math.random()<.012||killPity>=70){killPity=0;spawnPickup(e.x,e.y);}
    }
  }
}
function bossDeath(e){
  const pts=Math.round(e.score*mult*diff.score*P.scoreMul*(surge?2:1));
  score+=pts;comboKill();
  bossRef=null;el.bossBar.hidden=true;
  ebullets.length=0;
  setCine(.25,1.1);addShake(20);flash('255,255,255',.35);
  grid.impulse(e.x,e.y,620,540);grid.pulse=1;
  popup(e.x,e.y,'+'+fmt(pts),C.amber,20);
  for(let i=0;i<8;i++){
    after(i*.11,()=>{
      if(state!=='playing'&&state!=='dying')return;
      const bx=e.x+rand(-55,55),by=e.y+rand(-55,55);
      burst(bx,by,pick([C.magenta,C.amber,C.violet]),20,380,.8,3);
      ring(bx,by,C.magenta,10,520,.5,3);
      S.boom(.8);addShake(6);
    });
  }
  // A boss kill ends the encounter, rather than leaving an escort queue or
  // pending minions to make the player wait for another cleanup wave.
  spawnQ.length=0;
  pending.length=0;
  for(const o of enemies)if(!o.dead&&!ETYPES[o.type].boss)killEnemy(o,true,true);
  P.bombs=Math.min(P.bombMax,P.bombs+1);
  rerolls=Math.min(3,rerolls+1);
  spawnPickup(e.x-34,e.y);spawnPickup(e.x+34,e.y);
  S.bossDown();
  showBanner((ETYPES[e.type].boss?.name||'BOSS')+' DOWN','SECTOR SECURED — MODULE INBOUND','clear');
  syncBombs();
}
function playerHit(){
  if(P.invuln>0||P.dead||state!=='playing')return;
  if(P.shield){
    P.shield=false;P.invuln=1;
    ring(P.x,P.y,C.lime,16,560,.5,3);burst(P.x,P.y,C.lime,18,320,.6,2.6);
    S.shield();addShake(6);syncLives();return;
  }
  P.lives--;
  if(P.stabCharges>0){P.stabCharges--;centerPopup('STABILIZER HELD',C.lime,18);S.stab();}
  else{mult=1;comboKills=0;comboT=0;syncMult();}
  P.invuln=1.6;
  addShake(15);flash('255,70,90',.32);setCine(.4,.18);
  grid.impulse(P.x,P.y,280,340);
  ring(P.x,P.y,C.cyan,10,760,.6,4);
  burst(P.x,P.y,C.cyan,26,420,.8,3);
  ebullets.length=0;
  for(const e of enemies){
    if(e.dead||ETYPES[e.type].boss||ETYPES[e.type].bossAdd)continue;
    const dx=e.x-P.x,dy=e.y-P.y;
    if(dx*dx+dy*dy<200*200)killEnemy(e,false,true);
  }
  S.hurt();syncLives();
  if(P.lives<=0)die();
}
function die(){
  P.dead=true;setState('dying');waveActive=false;
  moveStick=null;aimStick=null;mouseDown=false;
  burst(P.x,P.y,C.cyan,50,520,1.1,3.4);
  burst(P.x,P.y,C.magenta,30,420,1,3);
  ring(P.x,P.y,C.cyan,10,860,.8,5);
  after(.15,()=>ring(P.x,P.y,C.magenta,10,660,.7,4));
  setCine(.22,1.4);addShake(22);flash('255,255,255',.4);
  grid.impulse(P.x,P.y,500,480);
  S.die();setIntensity(0);
  after(1.6,showGameOver);
}
function bomb(){
  if(state!=='playing'||P.dead||P.bombCd>0)return;
  if(P.bombs<=0){popup(P.x,P.y-26,'NO CHARGES',C.red,13);S.dry();P.bombCd=.3;return;}
  P.bombs--;bombsUsed++;P.bombCd=.6;syncBombs();
  flash('255,255,255',.38);addShake(19);
  if(!RM)zoomKick=.05;
  setCine(.3,.4);
  ring(P.x,P.y,C.amber,20,1500,.7,6);
  after(.08,()=>ring(P.x,P.y,C.cyan,20,1200,.6,4));
  impBudget=8;
  grid.impulse(P.x,P.y,Math.hypot(W,H)*.6,560);grid.pulse=1;
  for(const eb of ebullets)burst(eb.x,eb.y,C.hot,2,160,.3,2);
  ebullets.length=0;
  const bd=12+P.dmg*4;
  for(const e of enemies){
    if(e.dead)continue;
    if(ETYPES[e.type].boss){
      e.hp-=bd;e.flash=.12;
      popup(e.x,e.y-e.r-10,'-'+fmt(bd),C.amber,16);
      if(e.hp<=0)killEnemy(e,true);
    }else killEnemy(e,true,true);
  }
  S.bomb();
}
function applyPickup(type){
  const p=PICKS[type];
  if(p.apply)p.apply(makeContentApi());
  popup(P.x,P.y-24,p.name,C.gold,14);
  ring(P.x,P.y,C.gold,10,380,.4,2.5);
  S.pickup();
}

function composeWave(n){return composeWaveFromContent(n,diff,waveDirector);}

/* ============================== SPAWN DIRECTOR ============================== */
// A pattern is chosen for a whole wave, then each spawn burst follows that
// formation. This keeps a burst readable instead of scattering every enemy.
const SPAWN_PATTERNS=[
  {id:'point',name:'SINGLE POINT'},
  {id:'spiral',name:'SPIRAL'},
  {id:'nearest',name:'NEAREST EDGE'},
  {id:'farthest',name:'FARTHEST EDGE'},
  {id:'line',name:'EDGE LINE'},
  {id:'pincer',name:'PINCER'},
  {id:'random',name:'RANDOM EDGE'}
];
function beginSpawnPattern(){
  const previous=spawnPattern?spawnPattern.id:null;
  const pool=SPAWN_PATTERNS.filter(p=>p.id!==previous);
  // Avoid repeating the previous formation so consecutive waves feel distinct.
  spawnPattern=pick(pool);
  spawnPatternState={};spawnCursor=0;spawnBatch=0;
  const s=spawnPatternState,id=spawnPattern.id;
  if(id==='line'){
    s.lineSide=randi(0,4);s.lineOffset=Math.random();s.lineDir=Math.random()<.5?-1:1;
  }else if(id==='spiral'){
    s.spiralAngle=rand(0,TAU);s.spiralDir=Math.random()<.5?-1:1;
  }else if(id==='pincer'){
    const topBottom=Math.random()<.5;
    s.pincerASide=topBottom?0:2;s.pincerBSide=topBottom?1:3;
    s.pincerOffsetA=Math.random();s.pincerOffsetB=Math.random();
  }
  el.spawnPattern.textContent='SPAWN PATTERN // '+spawnPattern.name;
  el.spawnPattern.title='Enemy focus: '+waveDirector.focus+' · Current enemy spawn formation';
}
function edgeSideAt(x,y){
  const m=SPAWN_MARGIN;
  const ds=[Math.abs(y-m),Math.abs(y-(H-m)),Math.abs(x-m),Math.abs(x-(W-m))];
  let side=0;
  for(let i=1;i<ds.length;i++)if(ds[i]<ds[side])side=i;
  return side;
}
function spreadEdgePoint(side,p,index,count,spacing){
  const horizontal=side===0||side===1;
  const min=SPAWN_MARGIN,max=horizontal?W-SPAWN_MARGIN:H-SPAWN_MARGIN;
  const center=horizontal?p[0]:p[1];
  const step=count>1?Math.min(spacing,(max-min)/(count-1)):0;
  const half=(count-1)*step/2;
  const c=clamp(center,min+half,max-half);
  const offset=(index-(count-1)/2)*step;
  if(horizontal)return [c+offset,p[1]];
  return [p[0],c+offset];
}
function spiralPoint(index){
  const s=spawnPatternState;
  // Start outside the safe radius, then wind outward around the player.
  const minR=spawnSafeDistance()+24,maxR=Math.max(minR+100,Math.min(W,H)*.48);
  const r=lerp(minR,maxR,(index%24)/23);
  const a=s.spiralAngle+index*.48*s.spiralDir;
  return [P.x+Math.cos(a)*r,P.y+Math.sin(a)*r];
}
function spawnPositions(count){
  const pattern=spawnPattern||SPAWN_PATTERNS[0],s=spawnPatternState,id=pattern.id;
  const raw=[];
  if(id==='point'&&(!s.anchor||spawnBatch-s.anchorBatch>=3)){
    // Relocate occasionally so one wave does not become an endless camp spot.
    s.anchor=edgePos();s.anchorBatch=spawnBatch;
  }
  if((id==='nearest'||id==='farthest')&&s.anchorBatch!==spawnBatch){
    // Re-evaluate as the player moves; each burst has one coherent anchor.
    s.anchor=id==='nearest'?closestEdgePoint():farthestEdgePoint();
    s.anchorBatch=spawnBatch;
  }
  if(id==='line'&&s.lineBatch!==spawnBatch){
    const t=((s.lineOffset+spawnBatch*.17*s.lineDir)%1+1)%1;
    s.lineAnchor=edgePoint(s.lineSide,t);s.lineBatch=spawnBatch;
  }
  if(id==='pincer'&&s.pincerBatch!==spawnBatch){
    // Keep two opposite streams, but drift them along their edges between bursts.
    const a=((s.pincerOffsetA+spawnBatch*.13)%1+1)%1;
    const b=((s.pincerOffsetB+spawnBatch*.13)%1+1)%1;
    s.pincerA=edgePoint(s.pincerASide,a);s.pincerB=edgePoint(s.pincerBSide,b);
    s.pincerBatch=spawnBatch;
  }
  for(let i=0;i<count;i++){
    const index=spawnCursor+i;
    let p,side;
    switch(id){
      case 'point':{
        const a=rand(0,TAU),r=rand(0,22);
        p=[s.anchor[0]+Math.cos(a)*r,s.anchor[1]+Math.sin(a)*r];break;
      }
      case 'spiral':
        p=spiralPoint(index);break;
      case 'nearest':case 'farthest':
        side=edgeSideAt(s.anchor[0],s.anchor[1]);
        p=spreadEdgePoint(side,s.anchor,i,count,18);break;
      case 'line':
        p=spreadEdgePoint(s.lineSide,s.lineAnchor,i,count,36);break;
      case 'pincer':{
        const first=i%2===0;
        side=first?s.pincerASide:s.pincerBSide;
        const anchor=first?s.pincerA:s.pincerB;
        const sideCount=first?Math.ceil(count/2):Math.floor(count/2);
        p=spreadEdgePoint(side,anchor,Math.floor(i/2),sideCount,24);break;
      }
      case 'random':
      default:
        p=randomEdgePoint();break;
    }
    raw.push(p);
  }
  spawnCursor+=count;
  return raw.map(p=>id==='spiral'?safeSpawnPoint(p[0],p[1]):safeEdgePoint(p[0],p[1]));
}

function startWave(n){
  wave=n;waveActive=true;
  P.stabCharges=P.stabPerWave;syncLives();
  grid.impulse(W/2,H/2,420,180);
  surge=n>=3&&Math.random()<.18;
  const bossWave=n%5===0;
  spawnQ=composeWave(n);
  beginSpawnPattern();
  burstN=0;spawnT=.25;
  if(bossWave){
    bossIdx=n/5;
    const bt=bossTypeFor(n);
    spawnEnemy(bt,W/2,H*.3);
    showBanner('⚠ '+BOSS_NAMES[bt]+' MK.'+bossIdx,'DESTROY THE CORE'+(surge?' — SWARM SURGE ×2':''),'danger');
    S.alarm();setIntensity(2);
  }else{
    const sub=(surge?'SWARM SURGE — DOUBLE SCORE':waveName(n))+' · '+waveDirector.focus;
    showBanner('WAVE '+pad2(n),sub,surge?'gold':'');
    S.wave();setIntensity(n>=5?2:1);
  }
  el.waveNum.textContent='WAVE '+pad2(n);
  el.waveName.textContent=waveName(n);
}
function updateSpawns(edt){
  if(!waveActive||!spawnQ.length)return;
  if(enemies.length>2000)return;
  spawnT-=edt;
  if(spawnT<=0){
    burstN++;
    let k=Math.min(10,1+Math.floor(wave/3));
    // Small opening waves arrive in a few readable bursts instead of making
    // the player wait for one enemy at a time between shots.
    if(wave<5)k=Math.min(4,spawnQ.length);
    if(surge)k*=2;
    if(burstN%4===0)k+=2;
    k=Math.min(k,spawnQ.length,14);
    const positions=spawnPositions(k);
    for(let i=0;i<k;i++){
      const t=spawnQ.pop();
      const[x,y]=positions[i];
      if(clusterSize(t,wave)>1)spawnCluster(x,y,t);
      else spawnEnemy(t,x,y);
    }
    spawnBatch++;
    let iv=clamp(.55-wave*.02,.1,.55)*diff.spawn;
    if(wave<5)iv*=.65;
    if(surge)iv*=.55;
    if(bossRef)iv*=1.7;
    spawnT=iv;
  }
}

/* ============================== UPGRADES (uncapped) ============================== */
function getChoices(){return shuffle(UPG.slice()).slice(0,4);}
function renderCards(){
  el.cards.innerHTML='';
  choices.forEach((c,i)=>{
    const b=document.createElement('button');
    b.className='upcard';
    b.style.setProperty('--acc',c.color);
    b.style.animationDelay=(i*60)+'ms';
    const lvl=lv[c.id]||0;
    b.innerHTML='<span class="card-key">'+(i+1)+'</span><span class="card-lv">LV '+lvl+' / ∞</span><span class="card-icon">'+c.icon+'</span><span class="card-name">'+c.name+'</span><span class="card-desc">'+c.desc+'</span><span class="card-flavor">'+c.flavor+'</span>';
    b.addEventListener('click',()=>{b.blur();chooseUpgrade(i);});
    el.cards.appendChild(b);
  });
  el.rerollCount.textContent='×'+rerolls;
  el.rerollBtn.disabled=rerolls<=0;
}
function afterWaveChoice(){
  if(state!=='playing')return;
  if(wave>=2&&Math.random()<.2+anomPity*.12){anomPity=0;openAnomaly();}
  else{anomPity=Math.min(4,anomPity+1);openUpgrades();}
}
function openUpgrades(){
  if(state!=='playing')return;
  setState('upgrade');
  choices=getChoices();renderCards();
  show(el.upgrade);setIntensity(1);
  const first=el.cards.querySelector('button');
  if(first)first.focus({preventScroll:true});
}
function chooseUpgrade(i){
  if(state!=='upgrade'||!choices[i])return;
  const c=choices[i];
  c.apply(P);
  lv[c.id]=(lv[c.id]||0)+1;
  S.upgrade();
  hide(el.upgrade);setState('playing');
  syncLives();syncBombs();
  startWave(wave+1);
}
function reroll(){
  if(state!=='upgrade'||rerolls<=0)return;
  rerolls--;choices=getChoices();renderCards();S.tick();
}

/* ============================== ANOMALIES ============================== */
function openAnomaly(){
  if(state!=='playing')return;
  curAnom=rollAnomaly();
  const d=curAnom.def,api=makeContentApi();
  const buff=typeof d.displayBuff==='function'?d.displayBuff(api):(typeof d.buff==='function'?d.buff(api):d.buff);
  setState('anomaly');
  el.anomTag.textContent=curAnom.type==='PACT'?'PACT · PERMANENT':curAnom.type==='WEAPON'?'WEAPON PROTOCOL · STACKS':'BOON';
  el.anomName.textContent=d.name;
  el.anomBuff.textContent=buff;
  if(curAnom.type==='BOON'){el.anomPenRow.hidden=true;}
  else{el.anomPenRow.hidden=false;el.anomPen.textContent=d.pen;}
  el.anomFlavor.textContent='“'+d.flavor+'”';
  el.anomDecline.textContent='DECLINE · +'+fmt(150*wave*diff.score);
  show(el.anomaly);
  S.anom();
  el.anomAccept.focus({preventScroll:true});
}
function acceptAnomaly(){
  if(state!=='anomaly'||!curAnom)return;
  const d=curAnom.def,api=makeContentApi();
  const buff=typeof d.buff==='function'?d.buff(api):d.buff;
  if(curAnom.type==='PACT'){
    d.apply(api);
    muts.push({code:d.code,name:d.name,desc:buff+' — '+d.pen});
  }else if(curAnom.type==='WEAPON'){
    // Keep every protocol in the run. Duplicate pacts and protocols both
    // increase their stack count instead of replacing an earlier choice.
    if(d.onAccept)d.onAccept(api);
    weaponStacks[d.id]=(weaponStacks[d.id]||0)+1;
    const existing=muts.find(m=>m.code===d.code);
    if(existing)existing.count=(existing.count||1)+1;
    else muts.push({code:d.code,name:d.name,desc:buff+' — '+d.pen,type:'WEAPON',count:1});
  }else{
    d.apply(api);
    muts.push({code:d.code,name:d.name,desc:buff});
  }
  anomaliesTaken++;
  S.pact();
  hide(el.anomaly);setState('playing');
  syncLives();syncBombs();syncMuts();
  openUpgrades();
}
function declineAnomaly(){
  if(state!=='anomaly')return;
  score+=Math.round(150*wave*diff.score);
  S.tick();
  hide(el.anomaly);setState('playing');
  openUpgrades();
}

/* ============================== RUN LIFECYCLE ============================== */
function resetWorld(){
  clearTimers();
  enemies.length=0;bullets.length=0;ebullets.length=0;pickups.length=0;
  rings.length=0;popups.length=0;pending.length=0;zaps.length=0;zones.length=0;
  for(const p of PARTS)p.on=false;
  EH.clear();BH.clear();
  bossRef=null;el.bossBar.hidden=true;
  spawnPattern=null;spawnPatternState={};spawnCursor=0;spawnBatch=0;
  Object.assign(waveDirector,createWaveDirector());
  el.spawnPattern.textContent='SPAWN · STANDBY';
  moveStick=null;aimStick=null;mouseDown=false;
  shakeMag=0;zoomKick=0;flashA=0;cineT=0;cine=1;slowF=1;
  droneT.length=0;droneTgt.length=0;droneRT.length=0;
  muts=[];weaponStacks={};curAnom=null;surge=false;enemyBoost=1;
  anomPity=0;anomaliesTaken=0;elitesKilled=0;killPity=0;helixRot=0;
  syncMuts();
  if(bannerTimer){clearTimeout(bannerTimer);bannerTimer=null;}
  el.banner.classList.remove('show');
}
function toMenu(){
  resetWorld();setState('menu');
  hideOverlays();show(el.menu);
  setIntensity(0);
  el.menuBestVal.textContent=fmt(best);
  el.menuBestWave.textContent=bestWave>0?' · WAVE '+pad2(bestWave):'';
  el.dangerVeil.classList.remove('on');
  menuDeco=[];
  for(let i=0;i<10;i++){
    const t=pick(['drone','weaver','splitter','dart','bulwark','spinner','kamikaze']);
    menuDeco.push({type:t,x:rand(0,W),y:rand(0,H),vx:rand(-30,30),vy:rand(-30,30),rot:rand(0,TAU),vr:rand(-.8,.8)});
  }
}
function startRun(){
  initAudio();
  resetWorld();
  diff=DIFFS[selDiff];
  lv={};score=0;displayScore=0;mult=1;comboKills=0;comboT=0;maxMult=1;
  kills=0;shots=0;hits=0;bombsUsed=0;grazes=0;runT=0;rerolls=1;bossIdx=0;wave=0;
  Object.assign(P,{x:W/2,y:H*.62,vx:0,vy:0,rot:-Math.PI/2,aim:-Math.PI/2,
    fireRate:6,dmg:1,bullets:1,pierce:0,speed:300,magnet:100,crit:0,critMul:2,
    bulletSpeed:720,bulletSize:1,bulletLife:1.5,ricochet:0,homing:0,orbitals:0,drones:0,
    chain:0,detonate:0,frost:0,lifesteal:0,thorns:0,backshot:0,splitshot:0,
    comboWin:5,scoreMul:1,grazeR:30,grazeMul:1,pickLife:1,
    cd:0,invuln:1.2,dead:false,shield:false,lives:diff.lives,bombs:diff.bombs,bombMax:3,
    stabPerWave:0,stabCharges:0,triT:0,rapidT:0,slowT:0,bombCd:0,engineT:0,thT:0});
  hideOverlays();setState('playing');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  syncMult();syncLives();syncBombs();syncMuts();
  el.bestBlock.classList.remove('record');
  startWave(1);
}
function pauseGame(){
  if(state!=='playing')return;
  setState('paused');
  el.pauseStats.textContent='WAVE '+pad2(wave)+' · SCORE '+fmt(score)+' · ×'+mult+' · '+enemies.length+' HOSTILES';
  let mh='';
  for(const m of muts)mh+='<div class="pm"><b>'+m.code+'</b>'+m.name+(m.count>1?' ×'+m.count:'')+' — '+m.desc+'</div>';
  el.pauseMuts.innerHTML=mh;
  show(el.pause);setIntensity(0);
  mouseDown=false;
  el.resumeBtn.focus({preventScroll:true});
}
function resumeGame(){
  if(state!=='paused')return;
  hide(el.pause);setState('playing');
  setIntensity(bossRef||wave>=5?2:1);
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
}
function showGameOver(){
  setState('over');
  const isRecord=score>best&&score>0;
  el.newRecord.hidden=!isRecord;
  el.finalScore.textContent=fmt(score);
  const acc=shots>0?Math.min(100,Math.round(hits/shots*100)):0;
  const mm=Math.floor(runT/60),ss=Math.floor(runT%60);
  const stats=[
    ['WAVE',pad2(wave)],['KILLS',fmt(kills)],['BEST COMBO','×'+maxMult],['ACCURACY',acc+'%'],
    ['TIME',mm+':'+pad2(ss)],['GRAZES',fmt(grazes)],['ANOMALIES',anomaliesTaken],['ELITES',fmt(elitesKilled)]
  ];
  el.overStats.innerHTML=stats.map(s=>'<div class="stat"><b>'+s[1]+'</b><span>'+s[0]+'</span></div>').join('');
  if(score>best){best=score;LS.set('best',best);}
  if(wave>bestWave){bestWave=wave;LS.set('bestWave',bestWave);}
  el.tipLine.textContent='TIP — '+pick(TIPS);
  show(el.over);
  S.over();
  el.againBtn.focus({preventScroll:true});
}

/* ============================== HUD SYNC ============================== */
let lastScoreShown=-1,lastBestShown=-1,lastHostiles=-1,chipSig='',chipRefs=[],lastDanger=null;
const SHIP_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 19 20 12 16 5 20Z"/></svg>';
const BOMB_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="14" r="6"/><path d="M15 8l3-3M18 5l1.5-1.5"/></svg>';
function syncMult(){
  el.multVal.textContent='×'+mult;
  el.multWrap.dataset.tier=mult>=8?4:mult>=5?3:mult>=3?2:1;
}
function syncLives(){
  const n=Math.max(0,P.lives);
  el.livesRow.innerHTML=SHIP_SVG.repeat(Math.min(n,8))+(n>8?'<span id="livesMore">+'+(n-8)+'</span>':'');
  el.shieldDot.classList.toggle('on',P.shield);
  el.stabPips.textContent='◆'.repeat(Math.min(6,P.stabCharges))+(P.stabCharges>6?'+':'');
}
function syncBombs(){
  let h='';
  const slots=Math.min(P.bombMax,8);
  for(let i=0;i<slots;i++)h+=BOMB_SVG.replace('<svg ',i<P.bombs?'<svg ':'<svg class="empty" ');
  if(P.bombMax>8)h+='<span id="bombMore">+'+(P.bombs>8?P.bombs-8:0)+'</span>';
  el.bombRow.innerHTML=h;
  el.bombBtnCount.textContent=P.bombs;
}
function syncMuts(){
  let h='';
  const shown=muts.slice(0,6);
  for(const m of shown){
    const count=m.count>1?' ×'+m.count:'';
    const weapon=m.type==='WEAPON'?' weapon':'';
    h+='<span class="mut'+weapon+'" title="'+m.name+' — '+m.desc+'">'+m.code+count+'</span>';
  }
  if(muts.length>6)h+='<span class="mut" title="'+muts.slice(6).map(m=>m.name+(m.count>1?' ×'+m.count:'')).join(', ')+'">+'+(muts.length-6)+'</span>';
  el.mutRow.innerHTML=h;
}
function syncFrameHUD(dt){
  displayScore+=(score-displayScore)*Math.min(1,dt*12);
  const s=Math.round(displayScore);
  if(s!==lastScoreShown){el.scoreVal.textContent=fmt(s);lastScoreShown=s;}
  const b=Math.max(best,score);
  if(b!==lastBestShown){el.bestVal.textContent=fmt(b);lastBestShown=b;}
  el.bestBlock.classList.toggle('record',score>best&&best>0);
  const prog=mult>=10?1:comboKills/comboNeed();
  el.comboFill.style.transform='scaleX('+clamp(prog,0,1).toFixed(3)+')';
  el.multWrap.classList.toggle('decay',comboT>0&&comboT<1.2&&mult>1);
  const n=spawnQ.length+enemies.length;
  if(n!==lastHostiles){el.hostiles.textContent=fmt(n)+' HOSTILE'+(n===1?'':'S');lastHostiles=n;}
  if(bossRef){
    el.bossFill.style.transform='scaleX('+Math.max(0,bossRef.hp/bossMax).toFixed(3)+')';
    el.bossBar.classList.toggle('enrage',bossRef.hp/bossMax<.33);
  }
  const act=[];
  if(P.triT>0)act.push(['TRI-SHOT',P.triT/10,C.cyan]);
  if(P.rapidT>0)act.push(['RAPID',P.rapidT/10,C.amber]);
  if(P.slowT>0)act.push(['SLOW-FIELD',P.slowT/4,C.violet]);
  const sig=act.map(a=>a[0]).join('|');
  if(sig!==chipSig){
    chipSig=sig;el.powerChips.innerHTML='';chipRefs=[];
    for(const a of act){
      const d=document.createElement('div');d.className='chip';d.style.setProperty('--pc',a[2]);
      d.innerHTML='<b>'+a[0]+'</b><div class="ct"><div class="cf"></div></div>';
      el.powerChips.appendChild(d);chipRefs.push(d.querySelector('.cf'));
    }
  }
  act.forEach((a,i)=>{if(chipRefs[i])chipRefs[i].style.transform='scaleX('+clamp(a[1],0,1).toFixed(3)+')';});
  const danger=state==='playing'&&P.lives===1&&!P.dead;
  if(danger!==lastDanger){el.dangerVeil.classList.toggle('on',danger);lastDanger=danger;}
  document.body.classList.toggle('aiming',mouse.active&&!touchMode&&state==='playing');
}
function showBanner(title,sub,cls){
  if(bannerTimer)clearTimeout(bannerTimer);
  el.banner.className=cls||'';
  el.bannerTitle.textContent=title;
  el.bannerSub.textContent=sub;
  void el.banner.offsetWidth;
  el.banner.classList.add('show');
  bannerTimer=setTimeout(()=>{el.banner.classList.remove('show');bannerTimer=null;},2650);
}

/* ============================== INPUT ============================== */
function moveInput(){
  let x=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  let y=(keys.KeyS?1:0)-(keys.KeyW?1:0);
  if(moveStick){x=moveStick.dx/60;y=moveStick.dy/60;}
  const l=Math.sqrt(x*x+y*y);
  if(l>1){x/=l;y/=l;}
  return[x,y];
}
function arrowInput(){
  const x=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
  const y=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
  return[x,y];
}
window.addEventListener('keydown',e=>{
  initAudio();
  const code=e.code;
  const ui=e.target&&e.target.closest&&e.target.closest('button,a,input,select,textarea');
  if(ui&&(code==='Space'||code==='Enter'))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))e.preventDefault();
  keys[code]=true;
  if(e.repeat)return;
  if(code==='KeyM'){toggleMute();return;}
  switch(state){
    case 'menu':
      if(code==='Enter')startRun();
      else if(code==='ArrowLeft'||code==='ArrowRight'){
        const order=['rookie','veteran','overdrive'];
        const i=order.indexOf(selDiff)+(code==='ArrowRight'?1:-1);
        setDiff(order[(i+3)%3]);
      }
      break;
    case 'playing':
      if(code==='KeyP'||code==='Escape')pauseGame();
      else if(code==='Space')bomb();
      break;
    case 'paused':
      if(code==='KeyP'||code==='Escape'||code==='Enter')resumeGame();
      else if(code==='KeyR')startRun();
      break;
    case 'upgrade':
      if(code==='Digit1'||code==='Numpad1')chooseUpgrade(0);
      else if(code==='Digit2'||code==='Numpad2')chooseUpgrade(1);
      else if(code==='Digit3'||code==='Numpad3')chooseUpgrade(2);
      else if(code==='Digit4'||code==='Numpad4')chooseUpgrade(3);
      else if(code==='KeyR')reroll();
      break;
    case 'anomaly':
      if(code==='Digit1'||code==='Numpad1'||code==='Enter')acceptAnomaly();
      else if(code==='Digit2'||code==='Numpad2'||code==='Escape')declineAnomaly();
      break;
    case 'over':
      if(code==='Enter'||code==='KeyR')startRun();
      else if(code==='Escape')toMenu();
      break;
  }
});
window.addEventListener('keyup',e=>{keys[e.code]=false;});
cv.addEventListener('pointerdown',e=>{
  initAudio();
  if(e.pointerType==='touch'){
    if(!touchMode){touchMode=true;document.body.classList.add('touch');buildLegend();}
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    const x=e.clientX,y=e.clientY;
    if(x<W*.5&&!moveStick)moveStick={id:e.pointerId,bx:x,by:y,dx:0,dy:0};
    else if(!aimStick)aimStick={id:e.pointerId,bx:x,by:y,dx:0,dy:0};
  }else{
    mouse.active=true;mouse.x=e.clientX;mouse.y=e.clientY;
    if(e.button===0)mouseDown=true;
    if(e.button===2)bomb();
  }
});
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'){
    for(const s of[moveStick,aimStick]){
      if(s&&s.id===e.pointerId){
        let dx=e.clientX-s.bx,dy=e.clientY-s.by;
        const l=Math.sqrt(dx*dx+dy*dy);
        if(l>60){dx=dx/l*60;dy=dy/l*60;}
        s.dx=dx;s.dy=dy;
      }
    }
  }else{mouse.x=e.clientX;mouse.y=e.clientY;mouse.active=true;}
});
function releasePointer(e){
  if(e.pointerType==='touch'){
    if(moveStick&&moveStick.id===e.pointerId)moveStick=null;
    if(aimStick&&aimStick.id===e.pointerId)aimStick=null;
  }else if(e.button===0)mouseDown=false;
}
window.addEventListener('pointerup',releasePointer);
window.addEventListener('pointercancel',releasePointer);
cv.addEventListener('contextmenu',e=>e.preventDefault());
el.bombBtn.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();bomb();});
window.addEventListener('blur',()=>{
  for(const k in keys)keys[k]=false;
  mouseDown=false;moveStick=null;aimStick=null;
  if(state==='playing')pauseGame();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(state==='playing')pauseGame();if(AC)AC.suspend();}
  else if(AC)AC.resume();
});
function bindBtn(btn,fn){btn.addEventListener('click',e=>{initAudio();fn();e.currentTarget.blur();});}
bindBtn(el.startBtn,startRun);
bindBtn(el.muteBtn,toggleMute);
for(const btn of el.audioToggles)bindBtn(btn,()=>{
  if(btn.dataset.audioToggle==='music')toggleMusic();else toggleSfx();
});
bindBtn(el.pauseBtn,()=>{if(state==='playing')pauseGame();else if(state==='paused')resumeGame();});
bindBtn(el.restartBtn,()=>{if(state!=='dying'&&state!=='menu')startRun();});
bindBtn(el.resumeBtn,resumeGame);
bindBtn(el.pauseRestartBtn,startRun);
bindBtn(el.pauseMenuBtn,toMenu);
bindBtn(el.againBtn,startRun);
bindBtn(el.overMenuBtn,toMenu);
bindBtn(el.rerollBtn,reroll);
bindBtn(el.anomAccept,acceptAnomaly);
bindBtn(el.anomDecline,declineAnomaly);
function setDiff(d){
  selDiff=d;LS.set('diff',d);
  el.diffDesc.textContent=DIFFS[d].desc;
  for(const b of el.diffSeg.querySelectorAll('button'))b.classList.toggle('sel',b.dataset.diff===d);
}
for(const b of el.diffSeg.querySelectorAll('button'))b.addEventListener('click',e=>{initAudio();S.tick();setDiff(b.dataset.diff);e.currentTarget.blur();});
function buildLegend(){
  if(touchMode){
    el.controlsLegend.innerHTML=
      '<span class="ctl"><kbd>LEFT HALF</kbd> MOVE STICK</span>'+
      '<span class="ctl"><kbd>RIGHT HALF</kbd> AIM + FIRE</span>'+
      '<span class="ctl"><kbd>◉</kbd> NOVA BOMB</span>';
  }else{
    el.controlsLegend.innerHTML=
      '<span class="ctl"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> MOVE</span>'+
      '<span class="ctl"><kbd>MOUSE</kbd> AIM · <kbd>LMB</kbd> FIRE</span>'+
      '<span class="ctl"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> 8-WAY FIRE</span>'+
      '<span class="ctl"><kbd>SPACE</kbd> NOVA</span>'+
      '<span class="ctl"><kbd>P</kbd> PAUSE</span>';
  }
}
el.pickupLegend.innerHTML='<span class="pl-title">GOLD CACHES = SUPPLIES</span>'+Object.keys(PICKS).map(k=>{
  const p=PICKS[k];
  return '<span class="pl"><b><i>'+p.letter+'</i></b>'+p.name+'</span>';
}).join('');

/* ============================== UPDATE ============================== */
function updatePlayer(dt){
  if(P.dead||dt<=0)return;
  P.invuln=Math.max(0,P.invuln-dt);
  const[mx,my]=moveInput();
  const steer=1-Math.exp(-8*dt);
  P.vx=lerp(P.vx,mx*P.speed,steer);
  P.vy=lerp(P.vy,my*P.speed,steer);
  P.x=clamp(P.x+P.vx*dt,18,W-18);
  P.y=clamp(P.y+P.vy*dt,18,H-18);
  const spd=Math.sqrt(P.vx*P.vx+P.vy*P.vy);
  if(spd>60)grid.impulse(P.x,P.y,90,-140*dt*(spd/300));
  const[ax,ay]=arrowInput();
  let aimX=0,aimY=0;
  firingNow=false;
  if(aimStick&&Math.sqrt(aimStick.dx*aimStick.dx+aimStick.dy*aimStick.dy)>18){
    aimX=aimStick.dx;aimY=aimStick.dy;firingNow=true;aimSrc='stick';
    const a=Math.atan2(aimY,aimX);
    let bestD=1e9,bestA=null;
    EH.near(P.x,P.y,420,e=>{
      if(e.dead||e.spawnT>0)return;
      const dx=e.x-P.x,dy=e.y-P.y,d2=dx*dx+dy*dy;
      if(d2<420*420&&d2<bestD){
        const da=angDiff(Math.atan2(dy,dx),a);
        if(Math.abs(da)<.4){bestD=d2;bestA=a+da*.45;}
      }
    });
    if(bestA!==null){aimX=Math.cos(bestA);aimY=Math.sin(bestA);}
  }else if(ax||ay){aimX=ax;aimY=ay;firingNow=true;aimSrc='keys';}
  else if(mouse.active){aimX=mouse.x-P.x;aimY=mouse.y-P.y;firingNow=mouseDown;aimSrc='mouse';}
  else if(mx||my){aimX=mx;aimY=my;aimSrc='move';}
  if(aimX||aimY){
    P.aim=Math.atan2(aimY,aimX);
    P.rot+=angDiff(P.aim,P.rot)*Math.min(1,dt*16);
  }
  P.engineT-=dt;
  if(spd>80&&P.engineT<=0){
    P.engineT=.028;
    const ba=P.rot+Math.PI;
    spawnPart(P.x+Math.cos(ba)*10,P.y+Math.sin(ba)*10,
      Math.cos(ba)*rand(60,120)+rand(-20,20),Math.sin(ba)*rand(60,120)+rand(-20,20),
      rand(.2,.4),rand(1.5,2.6),mult>=5?heatColor(mult):C.cyan,false);
  }
  P.cd-=dt;
  if(firingNow&&P.cd<=0)shoot();
}
// Build one shot profile from every installed protocol. Protocol counts are
// permanent for the run, so accepting another anomaly never discards the
// previous protocol's effects. Multiplicative effects compose; additive
// effects (pellets and pierce) add as well.
function shoot(){
  const profile=getShotProfile(weaponStacks,P);
  let {rateMul,dmgMul,spdMul,lifeMul,sizeMul,n,spread,pierce}=profile;
  const flags=profile.flags;
  if(P.triT>0)n+=profile.scat?4*profile.scat:2;
  const rate=P.fireRate*(P.rapidT>0?1.8:1)*rateMul;
  P.cd=1/Math.max(1,rate);
  let baseA=P.aim;
  if(profile.hlx){helixRot+=.37*profile.hlx;baseA=helixRot;}
  const spd=P.bulletSpeed*spdMul;
  const life=P.bulletLife*lifeMul;
  const size=P.bulletSize*sizeMul;
  for(let i=0;i<n;i++){
    const off=profile.scat?rand(-spread/2,spread/2):(i-(n-1)/2)*spread;
    const a=baseA+off+rand(-.012,.012);
    const crit=Math.random()<P.crit;
    const sp=profile.scat?spd*rand(.85,1.1):spd;
    newBullet(P.x+Math.cos(baseA)*16,P.y+Math.sin(baseA)*16,a,sp,P.dmg*dmgMul*(crit?P.critMul:1),crit,pierce,size,life,flags);
    shots++;
  }
  for(let i=0;i<P.backshot;i++){
    const a=baseA+Math.PI+(i-(P.backshot-1)/2)*.1;
    const crit=Math.random()<P.crit;
    newBullet(P.x,P.y,a,spd,P.dmg*dmgMul*(crit?P.critMul:1),crit,pierce,size,life,flags);
    shots++;
  }
  burst(P.x+Math.cos(baseA)*18,P.y+Math.sin(baseA)*18,C.cyan,2,120,.2,1.8);
  P.vx-=Math.cos(baseA)*12;P.vy-=Math.sin(baseA)*12;
  crossKick=1;S.shoot();
}
function updateEnemies(edt){
  const STEER=1-Math.exp(-3*edt);
  const px=P.x,py=P.y;
  const behaviorContext={
    P,W,H,wave,diff,bossIdx,state,enemies,pending,zones,
    fireEbullet,makeEnemy,spawnPart,ring,burst,spawnPositions,showBanner,grid,S,
    explodeKam
  };
  for(const e of enemies){
    if(e.dead)continue;
    e.flash=Math.max(0,e.flash-edt);
    e.bladeCd=Math.max(0,e.bladeCd-edt);
    e.frost=Math.max(0,e.frost-edt);
    e.t+=edt;
    if(e.spawnT>0){e.spawnT-=edt;e.rot+=2*edt;continue;}
    const sm=e.frost>0?.5:1;
    const dx=px-e.x,dy=py-e.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    const nx=dx/d,ny=dy/d;
    const sp=e.speed*sm;
    const definition=ETYPES[e.type];
    const frame={steer:STEER,px,py,dx,dy,d,nx,ny,sp,sm};
    if(definition.update)definition.update(e,edt,behaviorContext,frame);
    else{
      // Metadata-only enemies get a useful chase behavior by default.
      e.vx=lerp(e.vx,nx*sp,STEER);e.vy=lerp(e.vy,ny*sp,STEER);
      e.rot=Math.atan2(e.vy,e.vx);
    }

    e.x+=e.vx*edt;e.y+=e.vy*edt;
    if(e.x<-30||e.x>W+30){
      if(definition.bounce&&e.ds==='dash'&&e.bounces>0){e.bounces--;e.x=clamp(e.x,10,W-10);}
      else{e.vx*=-1;e.x=clamp(e.x,-30,W+30);}
    }
    if(e.y<-30||e.y>H+30){
      if(definition.bounce&&e.ds==='dash'&&e.bounces>0){e.bounces--;e.y=clamp(e.y,10,H-10);}
      else{e.vy*=-1;e.y=clamp(e.y,-30,H+30);}
    }
    if(state==='playing'&&!P.dead&&P.invuln<=0){
      const rr=e.r+11;
      if(dx*dx+dy*dy<rr*rr){
        if(definition.collision==='drain'){
          mult=Math.max(1,Math.floor(mult/2));comboKills=0;syncMult();
          popup(P.x,P.y-26,'DRAINED ×'+mult,C.mint,14);
          S.drain();killEnemy(e,false,true);
        }else if(definition.collision==='kamikaze'){
          killEnemy(e,false,true);
        }else if(definition.collision==='heavy'){
          P.vx-=nx*380;P.vy-=ny*380;
          playerHit();
        }else{
          killEnemy(e,false,true);
          playerHit();
        }
      }
    }
  }
}
function detonateFlak(b){
  if(!b.flak||fxb<=0||state!=='playing')return;
  const blasts=typeof b.flak==='number'?b.flak:1;
  for(let n=0;n<blasts&&fxb>0;n++)detonate(b.x,b.y,1,b.dmg*.5,44*b.size);
}
function killBullet(i,b){
  // An impact blast is handled by updateBullets before a piercing or
  // boomerang bullet continues. End-of-flight bullets still detonate here.
  if(!b.flakDone)detonateFlak(b);
  b.dead=true;
  bullets[i]=bullets[bullets.length-1];bullets.pop();
  if(bpool.length<1800)bpool.push(b);
}
function updateBullets(wdt){
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i];
    b.t+=wdt;b.life-=wdt;
    if(b.boom){
      if(!b.ret&&b.t>.4){b.ret=true;b.hit={};b.pierce=b.pierceMax;b.flakDone=false;}
      if(b.ret){
        const dx=P.x-b.x,dy=P.y-b.y,d=Math.sqrt(dx*dx+dy*dy)||1;
        b.vx+=dx/d*2600*wdt;b.vy+=dy/d*2600*wdt;
        const v=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
        if(v>900){b.vx=b.vx/v*900;b.vy=b.vy/v*900;}
        b.a=Math.atan2(b.vy,b.vx);
        if(d<26){killBullet(i,b);continue;}
      }
    }
    if(b.hom>0&&!b.drone){
      b.homT-=wdt;
      if(b.homT<=0){
        b.homT=.12;b.tgt=null;
        let bestD=230*230;
        EH.near(b.x,b.y,230,e=>{
          if(e.dead||e.spawnT>0||b.hit[e.id])return;
          const dx=e.x-b.x,dy=e.y-b.y,d2=dx*dx+dy*dy;
          if(d2<bestD){bestD=d2;b.tgt=e;}
        });
      }
      if(b.tgt&&!b.tgt.dead){
        const ta=Math.atan2(b.tgt.y-b.y,b.tgt.x-b.x);
        b.a+=clamp(angDiff(ta,b.a),-b.hom*wdt,b.hom*wdt);
        b.vx=Math.cos(b.a)*b.spd;b.vy=Math.sin(b.a)*b.spd;
      }
    }
    b.x+=b.vx*wdt;b.y+=b.vy*wdt;
    let wall=false;
    if(b.x<6||b.x>W-6){if(b.ric>0||b.boom){b.vx*=-1;b.ric=Math.max(0,b.ric-1);b.x=clamp(b.x,6,W-6);b.a=Math.atan2(b.vy,b.vx);wall=true;}else{killBullet(i,b);continue;}}
    if(b.y<6||b.y>H-6){if(b.ric>0||b.boom){b.vy*=-1;b.ric=Math.max(0,b.ric-1);b.y=clamp(b.y,6,H-6);b.a=Math.atan2(b.vy,b.vx);wall=true;}else{killBullet(i,b);continue;}}
    if(b.life<=0){killBullet(i,b);continue;}
    let dead=false,flakImpact=false;
    EH.near(b.x,b.y,52,e=>{
      if(dead||e.dead||e.spawnT>0||b.hit[e.id])return;
      const dx=e.x-b.x,dy=e.y-b.y,rr=e.r+5*b.size;
      if(dx*dx+dy*dy>=rr*rr)return;
      if(b.flak&&!b.flakDone&&fxb>0&&state==='playing'){
        b.flakDone=true;flakImpact=true;
      }
      if(ETYPES[e.type].shielded&&e.shieldHp>0&&Math.abs(angDiff(Math.atan2(b.vy,b.vx),e.rot+Math.PI))<1.15){
        b.hit[e.id]=1;
        e.shieldHp=Math.max(0,e.shieldHp-b.dmg);
        e.flash=.09;
        burst(b.x,b.y,e.shieldHp>0?'#ffffff':C.ice,e.shieldHp>0?3:10,180,.4,2);
        if(e.shieldHp<=0)breakEnemyShield(e);else S.hit();
        dead=true;return true;
      }
      b.hit[e.id]=1;
      if(P.frost>0&&Math.random()<Math.min(.95,.12*P.frost))e.frost=1.2+.15*P.frost;
      if(!b.hasHit&&!b.drone){hits++;b.hasHit=true;}
      if(P.splitshot>0&&!b.child&&fxb>0&&Math.random()<Math.min(.9,.1*P.splitshot)){
        fxb--;
        for(const o of[-.5,.5]){
          const cb=newBullet(b.x,b.y,b.a+o,b.spd*.9,b.dmg*.5,false,0,b.size*.7,.45,{child:true,hom:0,ric:0});
          cb.flak=false;cb.boom=false;
        }
      }
      hitEnemy(e,b.dmg,b.vx,b.vy,b.crit,0);
      // FLAK must not cancel Rail pierce. A boomerang enters its return
      // leg when outbound pierce is exhausted instead of disappearing.
      if(b.flak&&!b.pierce&&!b.boom){dead=true;return true;}
      if(b.pierce>0)b.pierce--;
      else if(b.boom&&!b.ret){
        b.ret=true;b.hit={};b.pierce=b.pierceMax;b.flakDone=false;
        return true;
      }else{dead=true;return true;}
    });
    if(flakImpact)detonateFlak(b);
    if(dead){killBullet(i,b);continue;}
  }
}
function updateEbullets(edt){
  // Player hits can clear this array. Mark deaths instead of removing entries
  // by index during iteration, then compact after iteration.
  for(const eb of ebullets){
    if(eb.dead)continue;
    eb.x+=eb.vx*edt;eb.y+=eb.vy*edt;eb.life-=edt;
    let dead=eb.life<=0||eb.x<-40||eb.x>W+40||eb.y<-40||eb.y>H+40;
    if(!dead&&state==='playing'&&!P.dead){
      const dx=P.x-eb.x,dy=P.y-eb.y,d2=dx*dx+dy*dy;
      if(P.invuln<=0&&d2<17*17){playerHit();dead=true;}
      else if(!eb.grazed&&P.invuln<=0&&d2<P.grazeR*P.grazeR){
        eb.grazed=true;grazes++;
        const pts=Math.round(5*mult*P.grazeMul*diff.score);
        score+=pts;
        popup(P.x+rand(-10,10),P.y-20,'GRAZE +'+pts,C.ice,11,.6,-36);
        comboT=Math.max(comboT,Math.min(3,P.comboWin));
        S.graze();
      }
    }
    if(!dead){
      BH.near(eb.x,eb.y,14,b=>{
        if(b.dead)return;
        const dx=b.x-eb.x,dy=b.y-eb.y;
        if(dx*dx+dy*dy<12*12){
          dead=true;b.dead=true;
          burst(eb.x,eb.y,C.hot,4,160,.35,2);
          S.hit();
          return true;
        }
      });
    }
    if(dead)eb.dead=true;
  }
  let w=0;
  for(let i=0;i<ebullets.length;i++){
    const eb=ebullets[i];
    if(eb.dead){if(ebpool.length<450)ebpool.push(eb);}
    else ebullets[w++]=eb;
  }
  ebullets.length=w;
}
function updateZones(edt){
  for(let i=zones.length-1;i>=0;i--){
    const z=zones[i];
    z.t-=edt;
    if(z.t<=0){
      burst(z.x,z.y,C.red,20,340,.6,2.8);
      ring(z.x,z.y,C.red,10,520,.5,4);
      grid.impulse(z.x,z.y,z.r*2.4,220);
      S.boom(.7);addShake(4);
      if(state==='playing'&&!P.dead&&P.invuln<=0){
        const dx=P.x-z.x,dy=P.y-z.y;
        if(dx*dx+dy*dy<z.r*z.r)playerHit();
      }
      EH.near(z.x,z.y,z.r+46,e=>{
        if(e.dead||e.spawnT>0)return;
        const dx=e.x-z.x,dy=e.y-z.y,rr=z.r+e.r;
        if(dx*dx+dy*dy<rr*rr)hitEnemy(e,3+wave*.25,dx*4,dy*4,false,1);
      });
      zones[i]=zones[zones.length-1];zones.pop();
    }
  }
}
function updateSupport(wdt){
  // orbital blades
  if(P.orbitals>0&&!P.dead){
    const bandR=54,dmg=(1+P.dmg*.5)*(1+(P.orbitals-1)*.25);
    EH.near(P.x,P.y,bandR+22,e=>{
      if(e.dead||e.spawnT>0||e.bladeCd>0)return;
      const dx=e.x-P.x,dy=e.y-P.y,d=Math.sqrt(dx*dx+dy*dy);
      if(Math.abs(d-bandR)<16+e.r*.5){
        e.bladeCd=.22;
        hitEnemy(e,dmg,dx*3,dy*3,false,1);
      }
    });
  }
  // thorns aura
  if(P.thorns>0&&!P.dead){
    P.thT-=wdt;
    if(P.thT<=0){
      P.thT=.3;
      const r=70+P.thorns*12;
      EH.near(P.x,P.y,r+46,e=>{
        if(e.dead||e.spawnT>0)return;
        const dx=e.x-P.x,dy=e.y-P.y,rr=r+e.r;
        if(dx*dx+dy*dy<rr*rr)hitEnemy(e,P.thorns,dx*2,dy*2,false,1);
      });
    }
  }
  // drones
  if(P.drones>0&&!P.dead){
    const n=P.drones;
    for(let i=0;i<n;i++){
      const ang=time*1.1+i*TAU/Math.min(n,24);
      const dx0=P.x+Math.cos(ang)*34,dy0=P.y+Math.sin(ang)*34;
      droneRT[i]=(droneRT[i]||0)-wdt;
      if(droneRT[i]<=0){
        droneRT[i]=.2;droneTgt[i]=null;
        let bestD=430*430;
        EH.near(dx0,dy0,430,e=>{
          if(e.dead||e.spawnT>0)return;
          const dx=e.x-dx0,dy=e.y-dy0,d2=dx*dx+dy*dy;
          if(d2<bestD){bestD=d2;droneTgt[i]=e;}
        });
      }
      droneT[i]=(droneT[i]||rand(0,.5))-wdt;
      const tgt=droneTgt[i];
      if(droneT[i]<=0&&tgt&&!tgt.dead){
        droneT[i]=.5;
        const a=Math.atan2(tgt.y-dy0,tgt.x-dx0);
        const b=newBullet(dx0,dy0,a,640,Math.max(.5,P.dmg*.5),false,0,P.bulletSize*.8,.9,{drone:true,hom:0,ric:0});
        b.flak=false;b.boom=false;
      }
    }
  }
}
function updatePickups(wdt){
  for(let i=pickups.length-1;i>=0;i--){
    const p=pickups[i];
    p.t+=wdt;p.life-=wdt;
    let dead=p.life<=0;
    if(!dead){
      const dx=P.x-p.x,dy=P.y-p.y,d=Math.sqrt(dx*dx+dy*dy)||1;
      if(!P.dead&&d<P.magnet){
        p.vx+=dx/d*1400*wdt;p.vy+=dy/d*1400*wdt;
        const v=Math.sqrt(p.vx*p.vx+p.vy*p.vy);
        if(v>560){p.vx=p.vx/v*560;p.vy=p.vy/v*560;}
      }else{const dr=Math.exp(-1.2*wdt);p.vx*=dr;p.vy*=dr;}
      p.x=clamp(p.x+p.vx*wdt,16,W-16);p.y=clamp(p.y+p.vy*wdt,16,H-16);
      if(!P.dead&&d<26){applyPickup(p.type);dead=true;}
    }
    if(dead){pickups[i]=pickups[pickups.length-1];pickups.pop();}
  }
}
function updateMenu(dt){
  for(const d of menuDeco){
    d.x+=d.vx*dt;d.y+=d.vy*dt;d.rot+=d.vr*dt;
    if(d.x<-40)d.x=W+40;if(d.x>W+40)d.x=-40;
    if(d.y<-40)d.y=H+40;if(d.y>H+40)d.y=-40;
  }
  menuRipT-=dt;
  if(menuRipT<=0){menuRipT=rand(1.8,3.2);grid.impulse(rand(0,W),rand(0,H),260,150);grid.pulse=Math.min(1,grid.pulse+.3);}
  ambT-=dt;
  if(ambT<=0){ambT=.4;spawnPart(rand(0,W),H+10,rand(-8,8),rand(-30,-14),rand(2,4),rand(1,2),pick([C.cyan,C.violet,C.magenta]),false);}
}
function update(dt){
  time+=dt;
  frameVoices=8;impBudget=5;fxb=220;
  Q=enemies.length>500?.45:enemies.length>250?.7:1;
  // Gameplay timers must freeze with the run. In particular, a wave-clear
  // callback must not expire and abandon the transition while paused.
  if(state==='playing'||state==='dying'){
    for(let i=timers.length-1;i>=0;i--){
      timers[i].t-=dt;
      if(timers[i].t<=0){const fn=timers[i].fn;timers.splice(i,1);fn();}
    }
  }
  cineT=Math.max(0,cineT-dt);
  cine+=((cineT>0?cineF:1)-cine)*Math.min(1,dt*10);
  slowF+=((P.slowT>0?.45:1)-slowF)*Math.min(1,dt*8);
  const wdt=dt*cine,edt=wdt*slowF;
  shakeMag*=Math.exp(-5*dt);zoomKick*=Math.exp(-6*dt);
  flashA=Math.max(0,flashA-2.4*dt);crossKick*=Math.exp(-9*dt);
  shakeX=rand(-1,1)*shakeMag*shakeScale;shakeY=rand(-1,1)*shakeMag*shakeScale;
  grid.update(dt);updateFx(dt);
  if(state==='menu'){updateMenu(dt);return;}
  if(state==='playing'||state==='dying'){
    if(state==='playing'){
      runT+=wdt;
      P.triT=Math.max(0,P.triT-wdt);P.rapidT=Math.max(0,P.rapidT-wdt);P.slowT=Math.max(0,P.slowT-wdt);
      P.bombCd=Math.max(0,P.bombCd-dt);
      if(comboT>0)comboT-=wdt;
      else if(mult>1){decayT-=wdt;if(decayT<=0){mult--;comboKills=0;decayT=1.1;syncMult();}}
      updateSpawns(edt);
      updatePlayer(wdt);
    }
    updateEnemies(edt);
    EH.clear();
    for(const e of enemies)if(!e.dead)EH.insert(e);
    updateBullets(wdt);
    BH.clear();
    for(const b of bullets)if(!b.dead)BH.insert(b);
    updateEbullets(edt);
    updateZones(edt);
    if(state==='playing')updateSupport(wdt);
    updatePickups(wdt);
    if(pending.length){for(const e of pending)enemies.push(e);pending.length=0;}
    compact(enemies);
    ambT-=dt;
    if(ambT<=0){ambT=.55;spawnPart(rand(0,W),H+10,rand(-8,8),rand(-26,-12),rand(2,3.5),rand(1,1.8),C.cyan,false);}
    if(state==='playing'&&waveActive&&!spawnQ.length&&!enemies.length&&!pending.length&&!bossRef){
      waveActive=false;
      const bonus=Math.round(100*wave*diff.score*P.scoreMul*(surge?2:1));
      score+=bonus;
      centerPopup('SECTOR CLEAR  +'+fmt(bonus),C.lime,24);
      S.clear();
      after(1,afterWaveChoice);
    }
  }
  syncFrameHUD(dt);
}

/* ============================== RENDER ============================== */
function setCam(){
  const z=1+zoomKick;
  const drift=RM?0:1;
  const ox=W/2+shakeX+Math.sin(time*.13)*4*drift;
  const oy=H/2+shakeY+Math.cos(time*.1)*3*drift;
  cam.s=DPR*z;
  cam.tx=DPR*ox-DPR*z*W/2;
  cam.ty=DPR*oy-DPR*z*H/2;
}
function worldTransform(){ctx.setTransform(cam.s,0,0,cam.s,cam.tx,cam.ty);}
function spr(s,x,y,rot,alpha,scale){
  const sc=scale||1;
  const cs=Math.cos(rot)*sc*cam.s,sn=Math.sin(rot)*sc*cam.s;
  ctx.globalAlpha=alpha===undefined?1:alpha;
  ctx.setTransform(cs,sn,-sn,cs,cam.s*x+cam.tx,cam.s*y+cam.ty);
  ctx.drawImage(s.c,-s.size/2,-s.size/2,s.size,s.size);
}
function render(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.globalAlpha=1;
  ctx.drawImage(bgCv,0,0,W,H);
  setCam();
  worldTransform();
  grid.render();
  // mortar zones
  for(const z of zones){
    const pr=1-z.t/z.max;
    ctx.fillStyle=colA(C.red,.08+.07*Math.sin(time*12));
    ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.fill();
    ctx.strokeStyle=colA(C.red,.5);ctx.lineWidth=1.6;
    ctx.setLineDash([8,6]);ctx.lineDashOffset=-time*30;
    ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,TAU);ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle=colA(C.red,.85);ctx.lineWidth=2.4;
    ctx.beginPath();ctx.arc(z.x,z.y,z.r*pr,-Math.PI/2,-Math.PI/2+TAU*pr);ctx.stroke();
  }
  // rings + zaps (additive)
  ctx.globalCompositeOperation='lighter';
  for(const r of rings){
    const a=r.life/r.max;
    ctx.strokeStyle=colA(r.color,a*.8);
    ctx.lineWidth=r.width*a+.8;
    ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,TAU);ctx.stroke();
  }
  for(const z of zaps){
    const a=z.life/z.max;
    ctx.strokeStyle=colA(C.amber,a*.9);
    ctx.lineWidth=2.2*a+.6;
    ctx.beginPath();ctx.moveTo(z.x1,z.y1);ctx.lineTo(z.mx,z.my);ctx.lineTo(z.x2,z.y2);ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';
  // gold caches
  for(const p of pickups){
    const d=PICKS[p.type],bob=Math.sin(p.t*3)*3;
    const a=p.life<2?(Math.sin(p.t*14)>0?1:.35):1;
    ctx.globalAlpha=a*.5;
    worldTransform();
    ctx.globalCompositeOperation='lighter';
    const bg=ctx.createLinearGradient(p.x,p.y-52,p.x,p.y);
    bg.addColorStop(0,colA(C.gold,0));bg.addColorStop(1,colA(C.gold,.5));
    ctx.fillStyle=bg;ctx.fillRect(p.x-2,p.y-52+bob,4,52);
    ctx.globalCompositeOperation='source-over';
    spr(SPR.cache,p.x,p.y+bob,p.t*.9,a);
    worldTransform();
    ctx.globalAlpha=a;
    ctx.font='700 12px Orbitron, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#241500';ctx.fillText(d.letter,p.x,p.y+bob+.5);
    ctx.globalAlpha=1;
  }
  if(state==='menu'){
    for(const d of menuDeco)spr(ETYPES[d.type].spr,d.x,d.y,d.rot,.55);
    ctx.globalAlpha=1;
  }else{
    // enemy bullets
    ctx.globalCompositeOperation='lighter';
    for(const eb of ebullets)spr(SPR.ebullet,eb.x,eb.y,0,1);
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    // enemies
    worldTransform();
    for(const e of enemies){
      if(e.dead)continue;
      const d=ETYPES[e.type];
      if(e.spawnT>0){
        const total=d.boss?1:.35;
        const pr=clamp(1-e.spawnT/total,0,1);
        ctx.globalAlpha=1;
        ctx.strokeStyle=colA(e.color,.55*(1-pr)+.15);
        ctx.lineWidth=1.4;
        ctx.beginPath();ctx.arc(e.x,e.y,e.r+30*(1-pr),0,TAU);ctx.stroke();
        spr(d.spr,e.x,e.y,e.rot,pr*.8,.6+.4*pr);
        continue;
      }
      let ox=0,oy=0;
      if(d.telegraph&&e.ds==='aim'){
        if(d.telegraph==='dart'&&e.st<.3){ox=rand(-1.5,1.5);oy=rand(-1.5,1.5);}
        worldTransform();
        ctx.globalAlpha=1;
        ctx.strokeStyle=colA(e.color,d.telegraph==='juggernaut'?.22:.13);
        ctx.lineWidth=d.telegraph==='juggernaut'?2:1;
        ctx.beginPath();ctx.moveTo(e.x,e.y);
        ctx.lineTo(e.x+Math.cos(e.rot)*(d.telegraph==='juggernaut'?420:110),e.y+Math.sin(e.rot)*(d.telegraph==='juggernaut'?420:110));
        ctx.stroke();
      }
      if(d.laser&&e.fireT<.7){
        worldTransform();
        ctx.globalAlpha=1;
        ctx.strokeStyle=colA(C.red,.12+(0.7-e.fireT)/.7*.25);
        ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.lockA)*560,e.y+Math.sin(e.lockA)*560);ctx.stroke();
      }
      const isBoss=!!d.boss;
      const s=isBoss&&e.hp/e.maxHp<.33&&d.spr2?d.spr2:(d.shielded&&e.shieldHp<=0&&d.brokenSpr?d.brokenSpr:d.spr);
      let alpha=1;
      if(d.flicker)alpha=.55+.3*Math.sin(e.t*7);
      if(d.blink){
        const dd=Math.sqrt((e.x-P.x)*(e.x-P.x)+(e.y-P.y)*(e.y-P.y));
        if(dd<160)alpha=Math.sin(e.t*(14+(160-dd)*.1))>0?1:.5;
      }
      spr(s,e.x+ox,e.y+oy,e.rot,alpha);
      if(d.shielded&&e.shieldHp>0&&e.shieldHp<e.shieldMax){
        worldTransform();
        const ratio=e.shieldHp/e.shieldMax;
        ctx.globalAlpha=.85;
        ctx.fillStyle='rgba(4,6,16,.8)';
        ctx.fillRect(e.x-16,e.y-e.r-13,32,3);
        ctx.fillStyle=C.blue;
        ctx.fillRect(e.x-16,e.y-e.r-13,32*ratio,3);
        ctx.globalAlpha=1;
      }
      if(e.elite){
        worldTransform();
        ctx.globalAlpha=.85;
        ctx.strokeStyle=C.gold;ctx.lineWidth=1.6;
        ctx.beginPath();ctx.arc(e.x,e.y,e.r+6,0,TAU);ctx.stroke();
      }
      if(e.frost>0){
        worldTransform();
        ctx.globalAlpha=.5;
        ctx.strokeStyle=C.ice;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(e.x,e.y,e.r+3,0,TAU);ctx.stroke();
      }
      if(isBoss){
        worldTransform();
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha=.25+.2*Math.sin(e.t*6);
        ctx.fillStyle='#fff';
        ctx.beginPath();ctx.arc(e.x,e.y,10,0,TAU);ctx.fill();
        ctx.globalCompositeOperation='source-over';
      }
      if(d.muzzle&&e.fireT<.4){
        worldTransform();
        const t=(0.4-e.fireT)/.4;
        ctx.globalAlpha=t*.9;ctx.fillStyle='#fff';
        ctx.beginPath();ctx.arc(e.x+Math.cos(e.rot)*e.r*1.4,e.y+Math.sin(e.rot)*e.r*1.4,2+t*3,0,TAU);ctx.fill();
      }
      if(e.flash>0)spr(d.white,e.x+ox,e.y+oy,e.rot,e.flash/.09*.9);
    }
    ctx.globalAlpha=1;
    // player bullets
    ctx.globalCompositeOperation='lighter';
    for(const b of bullets)spr(b.crit?SPR.bulletCrit:SPR.bullet,b.x,b.y,b.a,1,b.size);
    // orbital blades
    if(P.orbitals>0&&!P.dead){
      const n=Math.min(P.orbitals,48);
      for(let i=0;i<n;i++){
        const a=time*3.4+i*TAU/n;
        spr(SPR.blade,P.x+Math.cos(a)*54,P.y+Math.sin(a)*54,a+Math.PI/2,.95,1);
      }
    }
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    // drones
    if(P.drones>0&&!P.dead){
      const n=P.drones;
      for(let i=0;i<Math.min(n,60);i++){
        const a=time*1.1+i*TAU/Math.min(n,24);
        const dx0=P.x+Math.cos(a)*34,dy0=P.y+Math.sin(a)*34;
        const tgt=droneTgt[i];
        spr(SPR.drone,dx0,dy0,tgt&&!tgt.dead?Math.atan2(tgt.y-dy0,tgt.x-dx0):a,.9);
      }
      ctx.globalAlpha=1;
    }
    // thorns ring
    if(P.thorns>0&&!P.dead){
      worldTransform();
      ctx.globalAlpha=.14+.06*Math.sin(time*4);
      ctx.strokeStyle=C.violet;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(P.x,P.y,70+P.thorns*12,0,TAU);ctx.stroke();
      ctx.globalAlpha=1;
    }
    // player
    if(!P.dead){
      const a=P.invuln>0?(Math.sin(time*30)>0?.35:.9):1;
      spr(SPR.player,P.x,P.y,P.rot,a);
      if(P.shield){
        worldTransform();
        ctx.globalAlpha=1;
        ctx.strokeStyle=colA(C.lime,.8);ctx.lineWidth=2;
        ctx.setLineDash([6,5]);ctx.lineDashOffset=-time*40;
        ctx.beginPath();ctx.arc(P.x,P.y,20,0,TAU);ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  // particles
  worldTransform();
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='lighter';
  for(const p of PARTS){
    if(!p.on)continue;
    const a=p.life/p.max;
    if(p.streak){
      ctx.strokeStyle=colA(p.color,a*.9);
      ctx.lineWidth=p.size*a+.4;
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.028,p.y-p.vy*.028);ctx.stroke();
    }else{
      ctx.fillStyle=colA(p.color,a*.8);
      ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.4,p.size*a),0,TAU);ctx.fill();
    }
  }
  ctx.globalCompositeOperation='source-over';
  // popups
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  for(const p of popups){
    const a=Math.min(1,p.life/p.max*1.6);
    ctx.font='700 '+p.size+'px Rajdhani, sans-serif';
    ctx.lineWidth=3;ctx.strokeStyle='rgba(4,6,16,'+(a*.75)+')';
    ctx.strokeText(p.txt,p.x,p.y);
    ctx.fillStyle=colA(p.color,a);
    ctx.fillText(p.txt,p.x,p.y);
  }
  // screen-space
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.globalAlpha=1;
  if(flashA>0){ctx.fillStyle='rgba('+flashC+','+flashA.toFixed(3)+')';ctx.fillRect(0,0,W,H);}
  ctx.drawImage(vigCv,0,0,W,H);
  if(state==='playing'&&mouse.active&&!touchMode&&aimSrc==='mouse'){
    const r=9+crossKick*5;
    ctx.strokeStyle=colA(C.cyan,.85);ctx.lineWidth=1.6;
    ctx.beginPath();ctx.arc(mouse.x,mouse.y,r,0,TAU);ctx.stroke();
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+time*.8;
      ctx.beginPath();
      ctx.moveTo(mouse.x+Math.cos(a)*(r+3),mouse.y+Math.sin(a)*(r+3));
      ctx.lineTo(mouse.x+Math.cos(a)*(r+8),mouse.y+Math.sin(a)*(r+8));
      ctx.stroke();
    }
    if(firingNow){ctx.fillStyle=C.magenta;ctx.beginPath();ctx.arc(mouse.x,mouse.y,2,0,TAU);ctx.fill();}
  }
  if(touchMode&&state==='playing'){
    for(const s of[moveStick,aimStick]){
      if(!s)continue;
      const col=s===moveStick?C.cyan:C.magenta;
      ctx.fillStyle='rgba(8,12,28,.3)';
      ctx.strokeStyle=colA(col,.35);ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(s.bx,s.by,54,0,TAU);ctx.fill();ctx.stroke();
      ctx.fillStyle=colA(col,.28);ctx.strokeStyle=colA(col,.8);
      ctx.beginPath();ctx.arc(s.bx+s.dx,s.by+s.dy,24,0,TAU);ctx.fill();ctx.stroke();
    }
  }
}

/* ============================== BOOT ============================== */
resize();
window.addEventListener('resize',resize);
if(touchMode)document.body.classList.add('touch');
buildLegend();
setDiff(selDiff);
// Persist the migrated channel preferences so the old global mute cannot override them.
saveAudioSettings();
syncAudioControls();
el.bestVal.textContent=fmt(best);
toMenu();
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  let dt=(now-last)/1000;last=now;
  if(dt>.05)dt=.05;if(dt<0)dt=0;
  update(dt);
  render();
}
requestAnimationFrame(frame);
})();
