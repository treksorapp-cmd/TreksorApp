import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuthStore } from "@/store/auth-store";
import { loadContentNotificationState, saveContentRead, type ContentKind, type ContentRead } from "@/api/content-notification-state";
import { isEligibleNovelty, MAX_NEW_CONTENT_AGE_MS } from "@/lib/content-notification-rules";

export type PillarName = "Body" | "Mind" | "Balance" | "Purpose";
export type PillarUpdate = {
  id: string;
  title: string;
  pillar: PillarName;
  href: string;
  kind?: string;
  summary?: string;
  image?: string;
  publishedAt: string;
  contentId?: string;
};

const CONTENT_FEED = "https://treksor-admin-production.up.railway.app/api/public/pillar-updates";
export const MAX_NEW_AGE_MS = MAX_NEW_CONTENT_AGE_MS;
const PILLARS: Record<string, PillarName> = {
  body: "Body",
  mind: "Mind",
  mental: "Mind",
  balance: "Balance",
  spiritual: "Balance",
  purpose: "Purpose",
};



function normalizeUpdate(value: any, now: number,trackingStartedAt:number): PillarUpdate | null {
  if (!value || typeof value !== "object") return null;
  if (value.status != null && value.status !== "published") return null;
  if (value.published === false) return null;

  const id = typeof value.id === "string" ? value.id : "";
  const title = typeof value.title === "string" ? value.title.trim() : "";
  const rawPillar = typeof value.pillar === "string" ? value.pillar.trim().toLowerCase() : "";
  const pillar = PILLARS[rawPillar];
  const href = typeof value.href === "string" ? value.href : "";
  const rawPublishedAt = value.publishedAt ?? value.published_at ?? value.publish_date;
  const publishedTime = typeof rawPublishedAt === "string" ? Date.parse(rawPublishedAt) : NaN;
  const hrefIsAppContent = /^\/(?:body|mental|spiritual|purpose|article|\(tabs\))\//.test(href);

  // Only dated, published content after account creation can be a novelty.
  if (!id || !title || !pillar || !hrefIsAppContent || !Number.isFinite(publishedTime)) return null;
  if (!isEligibleNovelty(publishedTime,now,trackingStartedAt)) return null;

  return {
    id,
    title,
    pillar,
    href,
    kind: typeof value.kind === "string" ? value.kind : undefined,
    summary: typeof value.summary === "string" ? value.summary : undefined,
    image: typeof value.image === "string" ? value.image : undefined,
    publishedAt: new Date(publishedTime).toISOString(),
    contentId: [value.contentId,value.content_id,value.sourceId,value.source_id].find(v=>typeof v==="string"&&v.length>0),
  };
}

export function countPendingByPillar(items: PillarUpdate[], seen: string[]) {
  const seenIds = new Set(seen);
  const counts: Record<PillarName, number> = { Body: 0, Mind: 0, Balance: 0, Purpose: 0 };
  for (const item of items) {
    if (!seenIds.has(item.id)) counts[item.pillar] += 1;
  }
  return counts;
}

export function countPendingByKind(items:PillarUpdate[],seen:string[],target:"thought"|"article") {
  const seenIds=new Set(seen);
  return items.filter(item=>{
    if(seenIds.has(item.id)||item.pillar!=="Mind")return false;
    return updateKind(item)===target;
  }).length;
}

type PillarUpdateState = {
  owner?: string;
  loadedOwner?: string;
  trackingStartedAt?: string;
  items: PillarUpdate[];
  seen: string[];
  refresh: () => Promise<void>;
  markSeen: (ids: string[]) => Promise<void>;
  markContentSeen: (kind: "thought"|"article", contentId: string) => Promise<boolean>;
};

type LedgerEntry = { receipt: ContentRead; synced: boolean };
const accountNow = () => useAuthStore.getState().user?.id;
const ledgerKey = (owner:string) => `treksor.content-read-ledger.v1.${owner}`;
const receiptKey = (r:ContentRead) => JSON.stringify([r.content_kind,r.content_id]);
const receipt = (kind:ContentKind,id:string):ContentRead => ({content_kind:kind,content_id:id,read_at:new Date().toISOString()});
const validReceipt = (r:any):r is ContentRead => !!r && ["thought","article","update"].includes(r.content_kind) && typeof r.content_id==="string" && r.content_id.length>0 && typeof r.read_at==="string";
const list = (value:unknown):any[] => Array.isArray(value)?value:[];
function parse(raw:string|null):any { try{return JSON.parse(raw||"null")}catch{return null} }
const readJSON = async (key:string) => parse(await AsyncStorage.getItem(key));

function updateKind(item:PillarUpdate):ContentKind {
  const kind=(item.kind||"").toLowerCase().replace(/[ _-]/g,"");
  if (["thought","thoughts","powerthought","powerthoughts"].includes(kind)) return "thought";
  if (["article","articles"].includes(kind)) return "article";
  if (/^(?:power[ _-]?)?thoughts?[:/_-]/i.test(item.id)) return "thought";
  if (/^articles?[:/_-]/i.test(item.id)||/^\/article\//i.test(item.href)) return "article";
  return "update";
}
function canonical(kind:ContentKind,id:string) {
  let value=id.trim().toLowerCase();
  if(kind==="thought")value=value.replace(/^(?:power[ _-]?)?thoughts?[:/_-]/i,"");
  if(kind==="article")value=value.replace(/^articles?[:/_-]/i,"");
  // The live feed sends "thought:<content-id>:<created-at>" and
  // "article:<content-id>:<created-at>", while the reader stores <content-id>.
  // Drop the feed timestamp ONLY when it is a recognizable ISO date.
  // Never infer identity from title or the shared /mental/thoughts route.
  const dated=value.match(/^(.*):\d{4}-\d{2}-\d{2}t\d{2}:\d{2}:\d{2}/);
  if(dated)value=dated[1];
  return value;
}
function sameContent(item:PillarUpdate,r:ContentRead) {
  if(r.content_kind==="update")return item.id===r.content_id;
  if(updateKind(item)!==r.content_kind)return false;
  const target=canonical(r.content_kind,r.content_id);
  if(!target)return false;
  const href=item.href.split(/[?#]/)[0].replace(/\/$/,"");
  const candidates=[item.id,item.contentId];
  if(r.content_kind==="article")candidates.push(href.split("/").pop());
  // A thought list route is shared by all thoughts: never match it by route alone.
  return candidates.some(id=>typeof id==="string"&&canonical(r.content_kind,id)===target);
}

// Serialize only local storage writes, not network requests. Every read is durable
// before any attempt to sync, and a failed network call cannot restore a badge.
const locks=new Map<string,Promise<unknown>>();
function serial<T>(owner:string,fn:()=>Promise<T>):Promise<T>{
  const task=(locks.get(owner)||Promise.resolve()).catch(()=>{}).then(fn);
  locks.set(owner,task);
  void task.finally(()=>{if(locks.get(owner)===task)locks.delete(owner)}).catch(()=>{});
  return task;
}
function mergeLedger(old:LedgerEntry[], additions:LedgerEntry[]) {
  const merged=new Map<string,LedgerEntry>();
  for(const entry of [...old,...additions]){
    const key=receiptKey(entry.receipt), previous=merged.get(key);
    merged.set(key,{receipt:previous?.receipt||entry.receipt,synced:!!previous?.synced||entry.synced});
  }
  return Array.from(merged.values());
}
async function loadLedger(owner:string, additions:LedgerEntry[]=[], recoverLegacy=false){
  return serial(owner,async()=>{
    const raw=await readJSON(ledgerKey(owner));
    let old:LedgerEntry[]=list(raw).filter(e=>validReceipt(e?.receipt)&&typeof e.synced==="boolean");
    if(recoverLegacy){
      const [thoughts,articles,pending]=await Promise.all([
        readJSON(`treksor.thoughts.read.${owner}.v2`),
        readJSON(`treksor.article.read.${owner}.v1`),
        readJSON(`treksor.content-read-pending.${owner}`),
      ]);
      const previous:ContentRead[]=[...list(pending).filter(validReceipt)];
      if(thoughts&&typeof thoughts==="object"&&!Array.isArray(thoughts)){
        for(const [id,read] of Object.entries(thoughts))if(read===true&&id)previous.push(receipt("thought",id));
      }
      for(const id of list(articles))if(typeof id==="string"&&id)previous.push(receipt("article",id));
      old=mergeLedger(old,previous.map(r=>({receipt:r,synced:false})));
    }
    const next=mergeLedger(old,additions);
    await AsyncStorage.setItem(ledgerKey(owner),JSON.stringify(next));
    return next;
  });
}
function withDeadline<T>(promise:Promise<T>,ms=8000):Promise<T>{
  let timer:ReturnType<typeof setTimeout>;
  return Promise.race([promise,new Promise<T>((_,reject)=>{timer=setTimeout(()=>reject(new Error("Notification sync timeout")),ms)})]).finally(()=>clearTimeout(timer));
}
const flushing=new Map<string,Promise<void>>();
function flushReads(owner:string):Promise<void>{
  const existing=flushing.get(owner);if(existing)return existing;
  const task=(async()=>{
    const entries=await loadLedger(owner);
    // Keep batches bounded, prioritising the most recent confirmations.
    const pending=entries.filter(e=>!e.synced).sort((a,b)=>b.receipt.read_at.localeCompare(a.receipt.read_at)).slice(0,24);
    for(let i=0;i<pending.length&&accountNow()===owner;i+=4){
      const saved=await Promise.all(pending.slice(i,i+4).map(async e=>{
        try{await withDeadline(saveContentRead(owner,e.receipt.content_kind,e.receipt.content_id));return {...e,synced:true}}catch{return null}
      }));
      const ok=saved.filter((e):e is LedgerEntry=>e!==null);
      if(ok.length)await loadLedger(owner,ok);
      if(!ok.length)break;
    }
  })();
  flushing.set(owner,task);
  void task.finally(()=>{if(flushing.get(owner)===task)flushing.delete(owner)}).catch(()=>{});
  return task;
}

const requests=new Map<string,Promise<void>>();
const lastRefresh=new Map<string,number>();
export const usePillarUpdates = create<PillarUpdateState>((set,get)=>{
  const active=(owner:string)=>accountNow()===owner&&get().owner===owner;
  const ensureOwner=(owner:string)=>{
    if(accountNow()!==owner)return false;
    if(get().owner!==owner)set({owner,loadedOwner:undefined,trackingStartedAt:undefined,items:[],seen:[]});
    return true;
  };
  function publish(owner:string,entries:LedgerEntry[],items:PillarUpdate[]=get().items,oldSeen:string[]=[],trackingStartedAt?:string){
    if(!active(owner))return;
    const seen=Array.from(new Set([...get().seen,...oldSeen,...items.filter(item=>entries.some(e=>sameContent(item,e.receipt))).map(item=>item.id)]));
    set({items,seen,...(trackingStartedAt?{trackingStartedAt,loadedOwner:owner}:{})});
  }
  // Re-read the latest ledger under the same local lock before publishing feed results.
  const reconcile=(owner:string,items?:PillarUpdate[],oldSeen?:string[],started?:string)=>serial(owner,async()=>{
    const entries=list(await readJSON(ledgerKey(owner))).filter(e=>validReceipt(e?.receipt)&&typeof e.synced==="boolean") as LedgerEntry[];
    publish(owner,entries,items,oldSeen,started);
  });
  const addReads=async(owner:string,reads:ContentRead[])=>{
    if(!ensureOwner(owner))return false;
    await loadLedger(owner,reads.map(r=>({receipt:r,synced:false})));
    await reconcile(owner);
    // The UI has already updated. Try the specific receipts now; failures stay
    // queued locally and are retried on the regular refresh.
    if(accountNow()!==owner)return false;
    const saved=await Promise.all(reads.map(async r=>{
      try{await withDeadline(saveContentRead(owner,r.content_kind,r.content_id));return {receipt:r,synced:true}}catch{return null}
    }));
    const ok=saved.filter((e):e is LedgerEntry=>e!==null);
    if(ok.length)await loadLedger(owner,ok);
    return ok.length===reads.length;
  };
  return {
    items:[],seen:[],
    refresh:async()=>{
      const owner=accountNow();
      if(!owner){set({owner:undefined,loadedOwner:undefined,trackingStartedAt:undefined,items:[],seen:[]});return}
      const changed=get().owner!==owner;
      if(!ensureOwner(owner))return;
      const existing=requests.get(owner);if(existing)return existing;
      if(!changed&&get().loadedOwner===owner&&Date.now()-(lastRefresh.get(owner)||0)<30000)return;
      const task=(async()=>{
        const feedKey=`treksor.pillar-updates-feed.${owner}`;
        try{
          await loadLedger(owner,[],true);
          const [stored,cached]=await Promise.all([readJSON(`treksor.pillar-updates.${owner}`),readJSON(feedKey)]);
          const oldSeen=list(stored).filter((id):id is string=>typeof id==="string");
          const created=Date.parse(useAuthStore.getState().user?.createdAt||"");
          let start=Number.isFinite(created)?created:Date.now();
          const startKey=`treksor.content-read-baseline.v1.${owner}`;
          const savedStart=Date.parse(await AsyncStorage.getItem(startKey)||"");
          if(Number.isFinite(savedStart))start=savedStart;
          const normalize=(source:unknown)=>Array.from(new Map(list(source).map(v=>normalizeUpdate(v,Date.now(),start)).filter((v):v is PillarUpdate=>!!v).map(v=>[v.id,v])).values());
          await reconcile(owner,normalize(cached),oldSeen,new Date(start).toISOString());
          if(!active(owner))return;
          // Existing local receipts must be reflected before slow network work.
          try{
            const remote=await withDeadline(loadContentNotificationState(owner));
            if(!active(owner))return;
            const remoteStart=Date.parse(remote.trackingStartedAt);
            if(Number.isFinite(remoteStart)){start=remoteStart;await AsyncStorage.setItem(startKey,new Date(start).toISOString())}
            await loadLedger(owner,list(remote.reads).filter(validReceipt).map(r=>({receipt:r,synced:true})));
            await reconcile(owner,normalize(cached),oldSeen,new Date(start).toISOString());
          }catch{}
          if(!active(owner))return;
          void flushReads(owner).catch(()=>{});
          const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
          try{
            const response=await fetch(CONTENT_FEED,{signal:controller.signal});
            if(!response.ok)return;
            const data=await response.json();if(!Array.isArray(data?.items))return;
            const items=normalize(data.items);
            if(!active(owner))return;
            await reconcile(owner,items,oldSeen,new Date(start).toISOString());
            lastRefresh.set(owner,Date.now());
            await AsyncStorage.setItem(feedKey,JSON.stringify(items));
          }finally{clearTimeout(timer)}
        }catch(error){console.warn("Content notification refresh failed",error)}
      })();
      requests.set(owner,task);
      void task.finally(()=>{if(requests.get(owner)===task)requests.delete(owner)}).catch(()=>{});
      return task;
    },
    markSeen:async ids=>{
      const owner=accountNow();if(!owner||!active(owner))return;
      const allowed=get().items.filter(item=>ids.includes(item.id));
      await addReads(owner,allowed.map(item=>receipt(updateKind(item),item.id)));
    },
    markContentSeen:async(kind,id)=>{
      const owner=accountNow();if(!owner||!id)return false;
      return addReads(owner,[receipt(kind,id)]);
    },
  };
});
