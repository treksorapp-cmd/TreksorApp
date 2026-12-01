'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const pause=()=>new Promise(resolve=>setImmediate(resolve));
const now=Date.now();
const recent=new Date(now-3600000).toISOString();
const baseline=new Date(now-86400000).toISOString();
const row=(id,kind='thought',pillar='Mind',extra={})=>({id,title:id,kind,pillar,href:kind==='article'?'/article/'+id:'/mental/thoughts',publishedAt:recent,...extra});
let account='a', remoteFail=true, remoteReads=[], feed=[row('thought:t1'),row('power-thought-t2'),row('article:a1','article','Mind',{href:'/article/a1'}),row('beverage:b1','beverage','Body',{href:'/body/nutrition/beverages'}),row('thought:t3'),row('thought:t4'),row('opaque-id','thought','Mind',{content_id:'actual-id'})];
const memory=new Map();
const storage={getItem:async key=>memory.get(key)??null,setItem:async(key,value)=>{memory.set(key,value)}};
const put=(k,v)=>memory.set(k,JSON.stringify(v));
put('treksor.thoughts.read.a.v2',{t1:true});
put('treksor.article.read.a.v1',['a1']);
put('treksor.content-read-pending.a',[{content_kind:'thought',content_id:'t2',read_at:recent}]);
put('treksor.pillar-updates-feed.a',feed);
const mockCreate=init=>{let state; const get=()=>state; const set=next=>{state={...state,...(typeof next==='function'?next(state):next)}}; state=init(set,get);return {getState:get,setState:set}};
let blockSave=null,blockFeed=null;
const mocks={zustand:{create:mockCreate},'@react-native-async-storage/async-storage':storage,'@/store/auth-store':{useAuthStore:{getState:()=>({user:account?{id:account,createdAt:baseline}:undefined})}},'@/api/content-notification-state':{loadContentNotificationState:async()=>{if(remoteFail)throw Error('offline');return {trackingStartedAt:baseline,reads:remoteReads}},saveContentRead:async(owner,kind,id)=>{if(blockSave)await blockSave;if(remoteFail)throw Error('offline');remoteReads.push({content_kind:kind,content_id:id,read_at:recent})}},'@/lib/content-notification-rules':{MAX_NEW_CONTENT_AGE_MS:14*86400000,isEligibleNovelty:(p,n,b)=>p>b&&p<=n&&n-p<=14*86400000}};
function load(source){
 const module={exports:{}}; const transpiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
 assert(!transpiled.diagnostics.some(d=>d.category===ts.DiagnosticCategory.Error),'TypeScript syntax');
 vm.runInNewContext(transpiled.outputText,{module,exports:module.exports,require:n=>{if(n in mocks)return mocks[n];throw Error('Unexpected import '+n)},console,Date,Map,Set,AbortController,setTimeout,clearTimeout,fetch:async()=>{if(blockFeed)await blockFeed;return {ok:true,json:async()=>({items:feed})}}});return module.exports;
}
async function run(source){
 let mod=load(source), store=mod.usePillarUpdates;
 await store.getState().refresh();
 let state=store.getState();
 const seen=id=>store.getState().seen.includes(id);
 assert(seen('thought:t1'),'historical thought read recovered');assert(seen('power-thought-t2'),'offline queue recovered');assert(seen('article:a1'),'historical article recovered');
 assert.equal(mod.countPendingByPillar(state.items,state.seen).Mind,3);assert.equal(mod.countPendingByKind(state.items,state.seen,'thought'),3);assert.equal(mod.countPendingByKind(state.items,state.seen,'article'),0);
 let release;blockSave=new Promise(r=>release=r);
 const mark=store.getState().markContentSeen('thought','t3');
 await pause();await pause();assert(seen('thought:t3'),'badge cleared before server responds');assert(!seen('thought:t4'),'unrelated thought remains unread');
 const concurrent=store.getState().markContentSeen('thought','actual-id');await pause();await pause();assert(seen('opaque-id'),'explicit content ID matched');
 release();blockSave=null;assert.equal(await mark,false);assert.equal(await concurrent,false);
 await store.getState().markSeen(['beverage:b1']);assert(seen('beverage:b1'));
 // Reload from durable storage; the server is still unavailable.
 mod=load(source);store=mod.usePillarUpdates;await store.getState().refresh();assert(seen('thought:t3'));assert(seen('opaque-id'));assert(seen('beverage:b1'));assert(!seen('thought:t4'));
 // A read made during refresh must not be lost when the feed returns.
 mod=load(source);store=mod.usePillarUpdates;let resume;blockFeed=new Promise(r=>resume=r);const refreshing=store.getState().refresh();await pause();await pause();await store.getState().markContentSeen('thought','t4');resume();blockFeed=null;await refreshing;assert(seen('thought:t4'));state=store.getState();assert.equal(Object.values(mod.countPendingByPillar(state.items,state.seen)).reduce((a,b)=>a+b,0),0);
 // New publication still appears; remote receipts and account isolation work.
 account='b';remoteFail=false;remoteReads=[{content_kind:'thought',content_id:'t4',read_at:recent}];feed=[...feed,row('thought:new')];await store.getState().refresh();assert(!seen('thought:t1'));assert(seen('thought:t4'));assert(!seen('thought:new'));
 await store.getState().markContentSeen('thought','new');assert(seen('thought:new'));assert(!seen('thought:t1'));
 account='a';mod=load(source);store=mod.usePillarUpdates;remoteFail=true;await store.getState().refresh();assert(!seen('thought:new'),'other account read cannot leak');
 console.log('PASS: recovered old reads, immediate global counters, offline persistence, concurrent reads, refresh race, new content and account isolation');
}
if(require.main===module)run(fs.readFileSync(process.argv[2]||'store/pillar-updates-store.ts','utf8')).catch(error=>{console.error(error);process.exitCode=1});
