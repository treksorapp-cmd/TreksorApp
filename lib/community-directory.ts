import {useAuthStore} from "@/store/auth-store";
import {matchesCity} from "@/lib/community-location";
const BASE="https://niakfwerfqmrmhuypkpd.supabase.co/rest/v1/";
const KEY="sb_publishable_WxFupUF8wM6SuEcTXYuqHw_dRoSpLs8";
export type CommunityPath="groups"|"people"|"mentors";
export type DirectoryCard={id:string;title:string;detail:string;description:string;route:string};
type Group={id:string;title:string;description:string;category:string;city:string;size_style:string};
type Person={user_id:string;display_name:string;city:string;bio:string;pace:string};
type Mentor={user_id:string;headline:string;specialty:string;format:string;description:string;profile:{display_name:string;city:string}|null};
const labels:Record<string,string>={"Deporte":"Sport","Café y charla":"Coffee & conversation","Bienestar":"Wellbeing","Voluntariado":"Volunteering","Tranquilo":"Relaxed","Intermedio":"Moderate","Activo":"Active","Presencial":"In person","Ambos":"Online & in person"};
const label=(value:string)=>labels[value]||value;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function session(owner:string){
 const auth=useAuthStore.getState();
 if(!owner||!auth.isAuthenticated||!auth.isVerified||auth.user?.id!==owner||!auth.token||!uuid.test(owner))throw Error("Sign in with your verified Treksor account.");
 return auth.token;
}
async function read<T>(table:string,params:Record<string,string>,signal:AbortSignal,owner?:string):Promise<T[]>{
 const token=owner?session(owner):null;
 const response=await fetch(BASE+table+"?"+new URLSearchParams(params).toString(),{signal,headers:{apikey:KEY,...(token?{Authorization:"Bearer "+token}:{})}});
 if(owner)session(owner);
 if(!response.ok)throw Error("Community could not be refreshed.");
 const rows=await response.json();
 if(!Array.isArray(rows))throw Error("Invalid community response.");
 return rows;
}
export async function loadDirectory(path:CommunityPath,city:string,owner:string,signal:AbortSignal):Promise<DirectoryCard[]>{
 if(path==="groups"){
  const rows=await read<Group>("web_groups",{select:"id,title,description,category,city,size_style",order:"created_at.desc,id.asc",limit:"60"},signal);
  return rows.filter(r=>uuid.test(r.id)&&matchesCity(r.city,city)).map(r=>({id:r.id,title:r.title,detail:label(r.category)+" · "+r.city,description:r.description,route:"group/"+r.id})).slice(0,3);
 }
 if(path==="people"){
  const rows=await read<Person>("web_profiles",{select:"user_id,display_name,city,bio,pace",discoverable:"eq.true",user_id:"neq."+owner,order:"created_at.desc,user_id.asc",limit:"60"},signal,owner);
  return rows.filter(r=>uuid.test(r.user_id)&&matchesCity(r.city,city)).map(r=>({id:r.user_id,title:r.display_name,detail:[r.city,label(r.pace)+" pace"].filter(Boolean).join(" · "),description:r.bio,route:"community/one-to-one"})).slice(0,3);
 }
 const rows=await read<Mentor>("web_mentors",{select:"user_id,headline,specialty,format,description,profile:web_profiles(display_name,city)",approved:"eq.true",order:"created_at.desc,user_id.asc",limit:"60"},signal,owner);
 return rows.filter(r=>uuid.test(r.user_id)&&r.profile&&matchesCity(r.profile.city,city)).map(r=>({id:r.user_id,title:r.profile!.display_name,detail:r.specialty+" · "+label(r.format),description:r.headline,route:"community/mentors"})).slice(0,3);
}
export async function incomingInvitations(owner:string,signal:AbortSignal){
 const rows=await read<{id:string}>("web_connections",{select:"id",to_user:"eq."+owner,status:"eq.pending",limit:"100"},signal,owner);
 return rows.length;
}
