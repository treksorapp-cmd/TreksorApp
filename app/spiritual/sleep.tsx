import React,{useCallback,useState} from "react";
import {Alert,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {useFocusEffect} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors,surface,type, layout } from "@/theme/architect";
import BodyPageHeading from "@/components/BodyPageHeading";
import {useAuthStore} from "@/store/auth-store";
import {healthAvailability,previewHealthSleep} from "@/lib/ecosystem/health-native";
import {sleepNights,sleepOverview,sleepDuration,SleepNight} from "@/lib/balance/sleep";
import {getSleepSnapshot,saveSleepSnapshot,deleteSleepSnapshot} from "@/api/sleep-snapshot";
export default function Sleep({embedded=false}:{embedded?:boolean}={}){
 const owner=useAuthStore(s=>s.user?.id),insets=useSafeAreaInsets(),available=healthAvailability();
 const [saved,setSaved]=useState<{owner:string;rows:SleepNight[];at:string}|null>(null),[draft,setDraft]=useState<{owner:string;rows:SleepNight[]}|null>(null),[source,setSource]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{if(!owner)return;try{const snapshot=await getSleepSnapshot(owner);if(useAuthStore.getState().user?.id===owner){setSaved(snapshot?{owner,rows:snapshot.snapshot.nights,at:snapshot.updatedAt}:null);setError("")}}catch{if(useAuthStore.getState().user?.id===owner)setError("Unable to refresh saved sleep records. Please retry.")}},[owner]);
 useFocusEffect(useCallback(()=>{setDraft(null);void load();return()=>setDraft(null)},[load]));
 const own=saved?.owner===owner?saved:null,preview=draft?.owner===owner?draft:null,rows=preview?.rows??own?.rows??[],sources=[...new Map(rows.map(r=>[r.sourceId,r])).values()],selected=sources.find(r=>r.sourceId===source)?.sourceId||sources[0]?.sourceId||"",overview=sleepOverview(rows,selected);
 async function action(fn:()=>Promise<void>){if(busy)return;setBusy(true);setError("");try{await fn()}catch(e){if(useAuthStore.getState().user?.id===owner)setError(e instanceof Error?e.message:"Please try again")}finally{setBusy(false)}}
 const button=(label:string,run:()=>void,disabled=false)=><TouchableOpacity disabled={disabled} onPress={run} style={{minHeight:48,justifyContent:"center",alignItems:"center",backgroundColor:colors.gold,padding:14,borderRadius:13,opacity:disabled?.45:1}}><Text style={{fontSize:12,fontWeight:"800",color:"#17120B"}}>{label}</Text></TouchableOpacity>;
 function confirmSave(){if(!owner||!preview)return;Alert.alert("Save sleep duration privately?","Your last 30 days of available sleep-day totals, dates and source labels will be saved to your Treksor account for the app and website. No raw sleep stages, heart rate or morning ratings are uploaded. This replaces the previous sleep import.",[{text:"Cancel",style:"cancel"},{text:"Save privately",onPress:()=>void action(async()=>{await saveSleepSnapshot(owner,preview.rows);if(useAuthStore.getState().user?.id===owner){setDraft(null);await load()}})}])}
 const content=<View style={{paddingHorizontal:embedded?0:22,paddingVertical:embedded?0:22,gap:14}}>
 <View style={{...surface.card,gap:12,borderColor:"#59533F"}}>
 <Text style={type.eyebrow}>APPLE HEALTH · SLEEP</Text>
 <Text style={type.caption}>{available==="ready"?"Import your sleep records to see the last 7 nights. Nothing is saved without your confirmation.":"Sleep import requires a compatible Health-enabled iPhone build."}</Text>
 {button(busy?"READING SLEEP…":preview?"REFRESH PREVIEW":"REVIEW SLEEP DATA",()=>void action(async()=>{if(!owner)throw Error("Sign in to your Treksor account first.");const next=sleepNights(await previewHealthSleep());if(useAuthStore.getState().user?.id===owner)setDraft({owner,rows:next})}),busy||available!=="ready")}
 {preview&&<View style={{gap:10,borderTopWidth:1,borderTopColor:colors.border,paddingTop:12}}>
  <Text style={type.caption}>{preview.rows.length?`Preview ready · ${preview.rows.length} sleep records · Not saved yet`:"No sleep records found. Check Apple Health permissions and sleep tracking."}</Text>
  {preview.rows.length>0&&button("SAVE SLEEP DATA",confirmSave,busy)}
  <TouchableOpacity accessibilityRole="button" onPress={()=>setDraft(null)} style={{paddingVertical:8,alignSelf:"flex-start"}}><Text style={{color:colors.gold,fontSize:12}}>Discard preview</Text></TouchableOpacity>
 </View>}
 {!!error&&<Text accessibilityRole="alert" style={{color:colors.danger}}>{error}</Text>}
 </View>
 <View style={{...surface.card,gap:14}}>
  <Text style={type.section}>Last 7 nights</Text>
  <Text style={type.caption}>{preview?"Preview · not saved":own?"Your latest saved sleep records":"Connect Apple Health to see your sleep pattern."}</Text>
  {sources.length>1&&<View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{sources.map(r=><TouchableOpacity key={r.sourceId} onPress={()=>setSource(r.sourceId)} accessibilityRole="tab" accessibilityState={{selected:r.sourceId===selected}} style={{padding:10,minHeight:40,borderWidth:1,borderColor:r.sourceId===selected?colors.gold:colors.border,borderRadius:12}}><Text style={{color:colors.gold,fontSize:12}}>{r.sourceName}</Text></TouchableOpacity>)}</View>}
  {overview.nights>0?<View style={{gap:4}}>
   <Text style={[type.page,{color:colors.gold}]}>{sleepDuration(overview.average)}</Text>
   <Text style={type.caption}>Average time asleep · {overview.nights} of 7 nights recorded</Text>
  </View>:<Text style={type.caption}>No recorded sleep for these seven nights.</Text>}
  <View style={{flexDirection:"row",alignItems:"flex-end",gap:7,height:158,paddingTop:12}}>
   {overview.days.map(d=>{
    const weekday=new Date(d.date+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"});
    const h=d.minutes===null?0:Math.min(100,Math.max(3,d.minutes/600*100));
    return <View key={d.date} style={{flex:1,alignItems:"center",justifyContent:"flex-end",gap:8,height:"100%"}}>
     <View style={{height:108,width:"100%",justifyContent:"flex-end",alignItems:"center",borderBottomWidth:1,borderBottomColor:colors.border}}>
      {d.minutes===null?<View style={{width:"65%",height:3,borderRadius:3,backgroundColor:colors.border,marginBottom:2}}/>:<View accessibilityLabel={`${weekday}: ${sleepDuration(d.minutes)} asleep`} style={{width:"65%",height:`${h}%`,minHeight:4,borderTopLeftRadius:6,borderTopRightRadius:6,backgroundColor:colors.gold}}/>}
     </View>
     <Text style={[type.caption,{fontSize:11}]}>{weekday}</Text>
    </View>
   })}
  </View>
  <Text style={type.caption}>Gold = recorded sleep · Grey = no data. Bar height compares time asleep, up to 10 hours.</Text>
 </View>
 {own&&<TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>{if(!owner)return;Alert.alert("Delete your sleep import?","Remove the saved sleep totals from Treksor and the website. Originals in Apple Health stay unchanged. Revoke future reading in iPhone Health settings separately.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:()=>void action(async()=>{await deleteSleepSnapshot(owner);if(useAuthStore.getState().user?.id===owner){setDraft(null);setSaved(null)}})}])}} style={{alignSelf:"center",padding:12}}><Text style={type.caption}>Delete saved sleep data</Text></TouchableOpacity>}

 </View>;
 if(embedded)return content;
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingTop:insets.top + layout.pageTop,paddingBottom:insets.bottom+35}}><BodyPageHeading title="Your sleep journal" trail="BALANCE / SLEEP" subtitle="Your rest, at a glance."/>{content}</ScrollView>;
}
