'use strict';

// Run with: node --test tests/wave-composition.test.js
// The game is a single HTML file, so load its director section in a small VM.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'..','PulsarArena.html'),'utf8');
const helperStart=html.indexOf('const rand=');
const helperEnd=html.indexOf('const angDiff=',helperStart);
const shuffleStart=html.indexOf('function shuffle(a)');
const shuffleEnd=html.indexOf('/* ============================== DOM',shuffleStart);
const waveStart=html.indexOf('/* ============================== WAVES');
const waveEnd=html.indexOf('/* ============================== SPAWN DIRECTOR',waveStart);
assert.ok(helperStart>=0&&helperEnd>helperStart&&shuffleStart>=0&&shuffleEnd>shuffleStart&&waveStart>=0&&waveEnd>waveStart,'wave director source markers must exist');
const directorSource=html.slice(helperStart,helperEnd)+'\n'+
  html.slice(shuffleStart,shuffleEnd)+'\n'+
  html.slice(waveStart,waveEnd)+'\n'+
  'this.api={composeWave,waveDirector,ENEMY_UNLOCKS};';

function makeDirector(seed=1){
  let state=seed>>>0;
  const math=Object.create(Math);
  math.random=()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state/4294967296;
  };
  const context=vm.createContext({Math:math,diff:{budget:1}});
  vm.runInContext(directorSource,context,{filename:'PulsarArena.html:wave-director'});
  return {
    composeWave:context.api.composeWave,
    director:context.api.waveDirector,
    unlocks:context.api.ENEMY_UNLOCKS,
    setRandom(fn){math.random=fn;}
  };
}

test('director waves only contain enemies unlocked at that wave',()=>{
  const d=makeDirector(7);
  for(let n=1;n<=35;n++){
    const queue=d.composeWave(n);
    assert.ok(queue.length>0,`wave ${n} should have a spawn queue`);
    const allowed=new Set(n%5===0?
      ['drone','swarmling','weaver']:
      Object.entries(d.unlocks).filter(([,unlock])=>unlock<=n).map(([type])=>type));
    for(const type of queue){
      assert.ok(allowed.has(type),`wave ${n} contained locked or invalid enemy ${type}`);
    }
  }
});

test('focused waves contain one or two types and include both selected types',()=>{
  const d=makeDirector(19);
  let focused=0,single=0,duo=0,n=20;
  while(focused<30){
    if(n%5!==0){
      const queue=d.composeWave(n);
      if(d.director.focused){
        focused++;
        const types=new Set(queue);
        assert.ok(types.size>=1&&types.size<=2,`focused wave ${n} had ${types.size} types`);
        assert.equal(types.size,d.director.types.length,`wave ${n} omitted a selected type`);
        if(types.size===1)single++;else duo++;
      }
    }
    n++;
  }
  assert.ok(single>0,'focused waves should include single-type waves');
  assert.ok(duo>0,'focused waves should include two-type waves');
});

test('focused-wave pity guarantees a focused wave every six non-boss waves',()=>{
  const d=makeDirector(1);
  d.setRandom(()=>.99); // Disable random focused waves and wildcard additions.
  let normal=0;
  const focusedAt=[];
  for(let n=20;normal<12;n++){
    d.composeWave(n);
    if(n%5===0)continue;
    normal++;
    if(d.director.focused)focusedAt.push(normal);
  }
  assert.deepEqual(focusedAt,[6,12]);
});

test('consecutive normal waves do not repeat the same theme',()=>{
  const d=makeDirector(99);
  let previous=null;
  for(let n=20;n<50;n++){
    d.composeWave(n);
    if(n%5===0)continue;
    const theme=d.director.theme;
    if(previous!==null)assert.notEqual(theme,previous,`wave ${n} repeated ${theme}`);
    previous=theme;
  }
});
