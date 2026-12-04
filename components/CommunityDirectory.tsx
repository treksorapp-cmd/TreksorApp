import React,{useCallback,useState} from "react";
import {ActivityIndicator,StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {useFocusEffect} from "expo-router";
import Icon from "@/components/ui/BrandIcon";
import {colors,surface,type} from "@/theme/architect";
import {useAuthStore} from "@/store/auth-store";
import {openTreksorWeb} from "@/lib/treksor-links";
import {communityRoute} from "@/lib/community-location";
import {incomingInvitations,loadDirectory,type CommunityPath,type DirectoryCard} from "@/lib/community-directory";
const paths=[
 {id:"groups",label:"Groups",icon:"people-outline",title:"A shared plan. Your people.",description:"Find a group around something you enjoy, or start the first one.",route:"community",action:"Explore or create groups"},
 {id:"people",label:"One-to-one",icon:"chatbubbles-outline",title:"Two is a great start.",description:"A walk, a coffee, a shared interest. Connect at your own pace.",route:"community/one-to-one",action:"Find a companion"},
 {id:"mentors",label:"Mentors",icon:"compass-outline",title:"People helping people.",description:"Find guidance for your next step, or share your own experience.",route:"community/mentors",action:"Find or become a mentor"},
] as const;
export default function CommunityDirectory({city=""}:{city?:string}){
 const owner=useAuthStore(s=>s.isAuthenticated&&s.isVerified?s.user?.id||"":"");
 const [path,setPath]=useState<CommunityPath>("groups"),[retry,setRetry]=useState(0);
 const [result,setResult]=useState<{owner:string;path:CommunityPath;city:string;rows:DirectoryCard[];error:boolean}|null>(null);
 const [invitations,setInvitations]=useState<{owner:string;count:number}|null>(null);
 const selected=paths.find(p=>p.id===path)!;
 const snapshot=result?.owner===owner&&result.path===path&&result.city===city?result:null;
 useFocusEffect(useCallback(()=>{
  const controller=new AbortController();let active=true;
  const timer=setTimeout(()=>controller.abort(),12000);
  if(path!=="groups"&&!owner){clearTimeout(timer);return()=>controller.abort();}
  void loadDirectory(path,city,owner,controller.signal).then(rows=>{if(active)setResult({owner,path,city,rows,error:false})}).catch(()=>{if(active)setResult({owner,path,city,rows:[],error:true})}).finally(()=>clearTimeout(timer));
  return()=>{active=false;clearTimeout(timer);controller.abort()};
 },[path,city,owner,retry]));
 useFocusEffect(useCallback(()=>{
  if(!owner)return;
  const controller=new AbortController();let active=true;const timer=setTimeout(()=>controller.abort(),12000);
  void incomingInvitations(owner,controller.signal).then(count=>{if(active)setInvitations({owner,count})}).catch(()=>{if(active)setInvitations(null)}).finally(()=>clearTimeout(timer));
  return()=>{active=false;clearTimeout(timer);controller.abort()};
 },[owner,retry]));
 const count=invitations?.owner===owner?invitations.count:0;
 const go=(route:string)=>void openTreksorWeb(route);
 return <View style={s.section}>
  <View style={s.tabs}>{paths.map(p=><TouchableOpacity key={p.id} accessibilityRole="tab" accessibilityState={{selected:path===p.id}} onPress={()=>setPath(p.id)} style={[s.tab,path===p.id&&s.active]}><Icon name={p.icon} size={22} color={path===p.id?colors.gold:colors.muted}/><Text style={[s.tabText,path===p.id&&s.activeText]}>{p.label}</Text></TouchableOpacity>)}</View>
  <View style={s.panel}>
   <Text style={type.section}>{selected.title}</Text><Text style={type.caption}>{selected.description}</Text>
   {!!city&&<Text style={type.eyebrow}>{city.toUpperCase()}</Text>}
   {path!=="groups"&&!owner?<Text style={type.caption}>Use your verified Treksor account to explore profiles.</Text>:!snapshot?<ActivityIndicator color={colors.gold} style={{padding:12}}/>:snapshot.error?<TouchableOpacity onPress={()=>setRetry(x=>x+1)}><Text style={s.link}>Listings unavailable · Tap to retry</Text></TouchableOpacity>:snapshot.rows.length===0?<Text style={type.caption}>No matching listings in this preview yet.</Text>:snapshot.rows.map(row=><TouchableOpacity accessibilityRole="link" key={row.id} onPress={()=>go(row.route)} style={s.item}><View style={{flex:1,minWidth:0,gap:4}}><Text style={type.card} numberOfLines={2}>{row.title}</Text><Text style={type.eyebrow} numberOfLines={2}>{row.detail}</Text>{!!row.description&&<Text style={type.caption} numberOfLines={2}>{row.description}</Text>}</View><Icon name="chevron-forward" size={18} color={colors.gold}/></TouchableOpacity>)}
   <TouchableOpacity accessibilityRole="link" onPress={()=>go(city?communityRoute(selected.route,city):selected.route)} style={s.primary}><Text style={s.primaryText}>{selected.action}</Text><Icon name="open-outline" size={18} color={colors.background}/></TouchableOpacity>
   <Text style={type.caption}>Continue on Treksor web to join, send invitations or apply. Sign in with the same account.</Text>
  </View>
  <TouchableOpacity accessibilityRole="link" onPress={()=>go("space")} style={s.space}><Icon name="people-outline" size={25} color={colors.gold}/><View style={{flex:1,gap:3}}><Text style={type.card}>My community space</Text><Text style={type.caption}>Invitations · connections · groups · profile</Text></View>{count>0&&<View style={s.badge}><Text style={s.badgeText}>{count>=100?"99+":count}</Text></View>}<Icon name="open-outline" size={18} color={colors.gold}/></TouchableOpacity>
 </View>;
}
const s=StyleSheet.create({section:{gap:10,marginBottom:15},tabs:{flexDirection:"row",gap:7},tab:{flex:1,minWidth:0,minHeight:68,borderRadius:13,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,alignItems:"center",justifyContent:"center",gap:5,paddingVertical:9},active:{backgroundColor:colors.goldSoft,borderColor:colors.gold},tabText:{fontSize:14,fontWeight:"600",color:colors.secondary},activeText:{color:colors.gold},panel:{...surface.card,gap:11,padding:16},item:{flexDirection:"row",alignItems:"center",gap:10,borderTopWidth:1,borderColor:colors.border,paddingVertical:10},primary:{backgroundColor:colors.gold,borderRadius:12,padding:13,minHeight:46,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10},primaryText:{color:colors.background,fontSize:15,fontWeight:"700",flexShrink:1},link:{color:colors.gold,fontSize:14,fontWeight:"600"},space:{...surface.card,flexDirection:"row",alignItems:"center",padding:14,gap:10},badge:{backgroundColor:"#FF3B30",borderRadius:11,minWidth:22,height:22,paddingHorizontal:4,justifyContent:"center",alignItems:"center"},badgeText:{color:"#FFFFFF",fontSize:13,fontWeight:"800"}});
