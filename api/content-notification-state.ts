import { useAuthStore } from "@/store/auth-store";
import { supabaseAuth } from "@/api/supabase-auth";

const BASE="https://niakfwerfqmrmhuypkpd.supabase.co/rest/v1";
const KEY="sb_publishable_WxFupUF8wM6SuEcTXYuqHw_dRoSpLs8";
export type ContentKind="thought"|"article"|"update";
export type ContentRead={content_kind:ContentKind;content_id:string;read_at:string};

async function request(owner:string,path:string,init:RequestInit={}):Promise<Response>{
  const state=useAuthStore.getState();
  if(!state.token||state.user?.id!==owner)throw Error("Account changed");
  const send=(token:string)=>fetch(`${BASE}/${path}`,{...init,headers:{apikey:KEY,Authorization:`Bearer ${token}`,"Content-Type":"application/json",...(init.headers||{})}});
  let response=await send(state.token);
  if(response.status===401&&state.refreshToken){
    const renewed=await supabaseAuth.refresh(state.refreshToken);
    if(!renewed.access_token||useAuthStore.getState().user?.id!==owner)throw Error("Session expired");
    useAuthStore.setState({token:renewed.access_token,refreshToken:renewed.refresh_token||state.refreshToken});
    response=await send(renewed.access_token);
  }
  if(useAuthStore.getState().user?.id!==owner)throw Error("Account changed");
  if(!response.ok)throw Error(`Content notification sync failed (${response.status})`);
  return response;
}

export async function loadContentNotificationState(owner:string){
  const [profileResponse,readsResponse]=await Promise.all([
    request(owner,`content_notification_profiles?select=tracking_started_at&user_id=eq.${encodeURIComponent(owner)}&limit=1`),
    request(owner,`content_notification_reads?select=content_kind,content_id,read_at&user_id=eq.${encodeURIComponent(owner)}`),
  ]);
  const [profiles,reads]=await Promise.all([profileResponse.json(),readsResponse.json()]);
  if(!Array.isArray(profiles)||!profiles[0]?.tracking_started_at||!Array.isArray(reads))throw Error("Invalid content notification state");
  return {trackingStartedAt:profiles[0].tracking_started_at as string,reads:reads as ContentRead[]};
}

export async function saveContentRead(owner:string,kind:ContentKind,id:string){
  await request(owner,"content_notification_reads?on_conflict=user_id,content_kind,content_id",{
    method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},
    body:JSON.stringify({user_id:owner,content_kind:kind,content_id:id}),
  });
}
