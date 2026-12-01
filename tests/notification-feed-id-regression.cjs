"use strict";
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const ago=hours=>new Date(Date.now()-hours*3600000).toISOString();
const createdAt=ago(240);
const stamp='2026-10-28T12:51:08.158655+00:00';
const first='6a47eab4-0292-4af3-bc67-9f123d752c52';
const second='c66bd834-6994-44ae-af73-145e2912b348';
const article='df69c31c-7ffe-4bf1-a76a-e586d4774418';
const thoughts=[first,second].map(id=>({id:`thought:${id}:${stamp}`,kind:'thought',pillar:'Mind',href:'/mental/thoughts',title:id,publishedAt:ago(2)}));
const articleRow={id:`article:${article}:2026-10-28T12:54:18.554941+00:00`,kind:'article',pillar:'Mind',href:'/mental/articles/'+article,title:'Article',publishedAt:ago(2)};
const feed=[...thoughts,articleRow];
let owner='account-a',remoteFail=true;
const remote=[];
const mem=new Map();
const store={getItem:async key=>mem.get(key)??null,setItem:async(key,value)=>{mem.set(key,value)}};
mem.set(`treksor.thoughts.read.${owner}.v2`,JSON.stringify({[first]:true}));
const create=init=>{let state;const get=()=>state;const set=value=>{state={...state,...(typeof value==='function'?value(state):value)}};state=init(set,get);return {getState:get,setState:set}};
const mocks={
  'zustand':{create},
  '@react-native-async-storage/async-storage':store,
  '@/store/auth-store':{useAuthStore:{getState:()=>({user:owner?{id:owner,createdAt}:null})}},
  '@/api/content-notification-state':{
    loadContentNotificationState:async user=>{if(remoteFail)throw Error('offline');return {trackingStartedAt:createdAt,reads:remote.filter(r=>r.user===user)}},
    saveContentRead:async (user,kind,id)=>{if(remoteFail)throw Error('offline');remote.push({user,content_kind:kind,content_id:id,read_at:ago(0)})}
  },
  '@/lib/content-notification-rules':{MAX_NEW_CONTENT_AGE_MS:14*86400000,isEligibleNovelty:(time,now,started)=>time>=started&&time<=now&&now-time<=14*86400000}
};
function load(){
 const mod={exports:{}};
 const source=fs.readFileSync(process.argv[2]||'store/pillar-updates-store.ts','utf8');
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
 assert(!compiled.diagnostics.some(d=>d.category===ts.DiagnosticCategory.Error),'TypeScript compiles');
 vm.runInNewContext(compiled.outputText,{module:mod,exports:mod.exports,require:name=>{if(!(name in mocks))throw Error('Unexpected import '+name);return mocks[name]},console,Date,Map,Set,AbortController,setTimeout,clearTimeout,fetch:async()=>({ok:true,json:async()=>({items:feed})})});
 return mod.exports;
}
async function main(){
 let m=load(),updates=m.usePillarUpdates;
 await updates.getState().refresh();
 let state=updates.getState();
 assert.equal(state.items.length,3,'Live-like feed accepted');
 assert(state.seen.includes(thoughts[0].id),'Existing legacy read resolves composite ID');
 assert(!state.seen.includes(thoughts[1].id),'Different thought stays unread');
 assert.equal(m.countPendingByKind(state.items,state.seen,'thought'),1);
 assert.equal(m.countPendingByKind(state.items,state.seen,'article'),1);
 assert.equal(m.countPendingByPillar(state.items,state.seen).Mind,2);
 assert.equal(await updates.getState().markContentSeen('thought',second),false,'Server failure reported');
 state=updates.getState();
 assert(state.seen.includes(thoughts[1].id),'Badge clears locally while offline');
 assert.equal(m.countPendingByKind(state.items,state.seen,'thought'),0);
 assert.equal(m.countPendingByPillar(state.items,state.seen).Mind,1);
 assert(!state.seen.includes(articleRow.id),'Article still unread');
 assert.equal(await updates.getState().markContentSeen('article',article),false);
 state=updates.getState();
 assert.equal(m.countPendingByPillar(state.items,state.seen).Mind,0,'The last badge clears');
 m=load();updates=m.usePillarUpdates;await updates.getState().refresh();
 state=updates.getState();assert.equal(m.countPendingByPillar(state.items,state.seen).Mind,0,'Read stays cleared after reboot with no network');
 remoteFail=false;
 m=load();updates=m.usePillarUpdates;await updates.getState().refresh();
 await new Promise(resolve=>setTimeout(resolve,35));
 assert(remote.some(r=>r.content_kind==='thought'&&r.content_id===second),'Unsent reads are retried');
 assert(remote.some(r=>r.content_kind==='article'&&r.content_id===article),'Article reads are retried');
 owner='account-b';m=load();updates=m.usePillarUpdates;await updates.getState().refresh();
 state=updates.getState();assert.equal(m.countPendingByPillar(state.items,state.seen).Mind,3,'Other account is isolated');
 console.log('PASS: real feed compound IDs, exact thought matching, immediate badge decrement, article read, offline reboot, remote retry and account isolation');
}
main().catch(err=>{console.error(err);process.exitCode=1});
