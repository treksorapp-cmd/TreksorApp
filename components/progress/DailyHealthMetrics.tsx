import React,{useCallback,useRef,useState} from "react";
import {AppState,Text,TouchableOpacity,View} from "react-native";
import {useFocusEffect} from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useAuthStore} from "@/store/auth-store";
import {colors,surface,type} from "@/theme/architect";
import {metrics,metricLabels,metricUnits,normalizeDailyHealth,type Metric,type DailyHealth} from "@/lib/ecosystem/daily-health";
import {authorizeMetric,fetchMetric,healthProvider,metricsAvailable,openHealthSettings} from "@/lib/ecosystem/metrics-native";
const prefix="treksor.daily-health.v1.";
export default function DailyHealthMetrics({owner,settings=false,reload=0}:{owner:string;settings?:boolean;reload?:number}){
 const [enabled,setEnabled]=useState<Metric[]>([]),[values,setValues]=useState<DailyHealth>({}),[available,setAvailable]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 const generation=useRef(0);
 const current=()=>useAuthStore.getState().isAuthenticated&&useAuthStore.getState().user?.id===owner;
 const refresh=useCallback(async()=>{
  const version=++generation.current;
  try{
   const ready=await metricsAvailable();
   const raw=await AsyncStorage.getItem(prefix+owner);
   const parsed=raw?JSON.parse(raw):[];
   const chosen=metrics.filter(m=>Array.isArray(parsed)&&parsed.includes(m));
   const result=ready?await Promise.allSettled(chosen.map(async m=>[m,await fetchMetric(m)] as const)):[];
   if(version!==generation.current||!current())return;
   setAvailable(ready);setEnabled(chosen);setValues(normalizeDailyHealth(Object.fromEntries(result.flatMap(r=>r.status==="fulfilled"?[r.value]:[]))));
  }catch{if(version===generation.current&&current())setValues({});}
 },[owner]);
 useFocusEffect(useCallback(()=>{
  if(owner)void refresh();
  const app=AppState.addEventListener("change",s=>{if(s==="active"&&owner)void refresh()});
  const timer=setInterval(()=>{if(AppState.currentState==="active"&&owner)void refresh()},60000);
  return()=>{generation.current++;app.remove();clearInterval(timer)};
 },[owner,refresh,reload]));
 async function toggle(m:Metric){
  if(busy||!available||!owner)return;
  setBusy(true);setStatus("");
  try{
   const next=enabled.includes(m)?enabled.filter(x=>x!==m):[...enabled,m];
   if(!enabled.includes(m)&&!await authorizeMetric(m)){if(current())setStatus("Access not granted yet. On Android, allow this metric in Health Connect settings, return and tap Enable again.");return;}
   if(!current())return;
   await AsyncStorage.setItem(prefix+owner,JSON.stringify(next));
   await refresh();
   if(current())setStatus(next.includes(m)?"Enabled. Data appears when available.":"Hidden from Progress.");
  }catch{if(current())setStatus("Could not update access. Check your health permissions.");}
  finally{if(current())setBusy(false)}
 }
 if(!owner)return null;
 const visible=metrics.filter(m=>values[m]!==undefined);
 if(!settings&&!visible.length)return null;
 return <View style={{...surface.card,gap:10,marginTop:settings?0:12}}>
  <Text style={type.eyebrow}>{settings?"OPTIONAL · HEALTH METRICS":"TODAY · HEALTH METRICS"}</Text>
  {settings?<><Text style={type.caption}>Choose what Treksor can read from {healthProvider}. Automatically refreshed while the app is open. Readings stay on this device.</Text>
  {!available&&<Text style={type.caption}>Requires a compatible updated build and health service.</Text>}
  {metrics.map(m=><TouchableOpacity key={m} accessibilityRole="button" accessibilityState={{disabled:busy||!available}} disabled={busy||!available} onPress={()=>void toggle(m)} style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:44,borderBottomWidth:1,borderColor:colors.border}}><Text style={type.body}>{metricLabels[m]}</Text><Text style={{color:colors.gold,fontSize:14,fontWeight:"700"}}>{enabled.includes(m)?"Turn off":"Enable"}</Text></TouchableOpacity>)}
  <TouchableOpacity accessibilityRole="button" onPress={()=>void openHealthSettings().catch(()=>setStatus("Open your phone health settings."))}><Text style={{color:colors.gold,fontSize:14}}>Manage health permissions</Text></TouchableOpacity>{!!status&&<Text style={type.caption}>{status}</Text>}</>:<>
  {visible.map(m=><View key={m} style={{borderBottomWidth:1,borderColor:colors.border,paddingBottom:9,gap:4}}><Text style={type.caption}>{metricLabels[m]}</Text><Text style={{color:colors.gold,fontSize:25,fontWeight:"700",fontVariant:["tabular-nums"]}}>{values[m]!.value.toLocaleString()} <Text style={type.caption}>{metricUnits[m]}</Text></Text><Text style={type.caption}>{values[m]!.source}{m==="heartRate"?" · "+new Date(values[m]!.date).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}):""}</Text></View>)}
  <Text style={type.caption}>Device estimates, not medical measurements. Active calories exclude resting energy.</Text></>}
 </View>;
}
