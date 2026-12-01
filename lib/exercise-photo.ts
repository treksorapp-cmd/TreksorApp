import {Image} from "expo-image";

const endpoint="https://niakfwerfqmrmhuypkpd.supabase.co/functions/v1/treksor-exercise-photo";
const cache=new Map<string,{url:string;expires:number}>();
const pending=new Map<string,Promise<string>>();
const LIFE=50*60*1000;

export function cachedExercisePhoto(id:string):string|null {
 const entry=cache.get(id);
 return entry&&entry.expires>Date.now()?entry.url:null;
}

export async function preloadExercisePhoto(id:string,force=false):Promise<string> {
 if(!force){const existing=cachedExercisePhoto(id);if(existing)return existing;}
 const underway=pending.get(id);
 if(underway)return underway;
 const task=(async()=>{
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const response=await fetch(`${endpoint}?id=${encodeURIComponent(id)}`,{headers:{Accept:"application/json"},signal:controller.signal});
   if(!response.ok)throw Error(`Photo unavailable (${response.status})`);
   const result=await response.json();
   if(typeof result.url!=="string"||!result.url.startsWith("https://"))throw Error("Invalid photo URL");
   // Download and persist the image before the photo toggle is tapped.
   const ready=await Image.prefetch(result.url,"disk");
   if(!ready)throw Error("Photo prefetch failed");
   cache.set(id,{url:result.url,expires:Date.now()+LIFE});
   return result.url;
  }finally{clearTimeout(timeout);pending.delete(id);}
 })();
 pending.set(id,task);
 return task;
}
