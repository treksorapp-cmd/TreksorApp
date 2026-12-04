import React,{useCallback,useState} from "react";
import {Alert,Linking,Platform,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import Ionicons from "@/components/ui/BrandIcon";
import {colors,surface,type,layout} from "@/theme/architect";
import {healthAvailability,expandedHealthSourcesAvailable} from "@/lib/ecosystem/health-native";
import {getHealthSnapshot} from "@/api/health-snapshot";
import {useAuthStore} from "@/store/auth-store";
import type {HealthWorkout} from "@/lib/ecosystem/activity";

export default function ConnectedDevices(){
 const insets=useSafeAreaInsets(),health=healthAvailability(),owner=useAuthStore(s=>s.user?.id);
 const [saved,setSaved]=useState<{owner:string;rows:HealthWorkout[];at:string}|null>(null);
 const [status,setStatus]=useState<{owner?:string;loading:boolean;error:boolean}>({loading:true,error:false});
 const current=saved?.owner===owner?saved:null;
 const load=useCallback(async()=>{
  setStatus({owner,loading:true,error:false});
  if(!owner){setSaved(null);setStatus({owner,loading:false,error:false});return}
  try{const value=await getHealthSnapshot(owner);if(useAuthStore.getState().user?.id===owner){setSaved(value?{owner,rows:value.snapshot.workouts,at:value.updatedAt}:null);setStatus({owner,loading:false,error:false})}}
  catch{if(useAuthStore.getState().user?.id===owner)setStatus({owner,loading:false,error:true})}
 },[owner]);
 useFocusEffect(useCallback(()=>{void load()},[load]));
 const expanded=expandedHealthSourcesAvailable();
 const detected=[...new Map((current?.rows??[]).map(row=>[row.sourceId,row])).values()];
 const count=(prefix:string)=>current?.rows.filter(row=>row.sourceId.toLowerCase().startsWith(prefix)).length??0;
 const garmin=count("com.garmin.");
 const goWorkouts=()=>router.push("/progress/connections");
 const goSleep=()=>router.push("/spiritual/sleep");
 const setupGarmin=()=>Alert.alert("Connect Garmin through Apple Health","In Garmin Connect, open More → Settings → Connected Apps → Apple Health and enable workout sharing. Sync your watch, then return to Treksor to review and save workouts.",[{text:"Setup guide",onPress:()=>void Linking.openURL("https://support.garmin.com/en-US/?faq=lK5FPB9iPF5PXFkIpFlFPA").catch(()=>Alert.alert("Unable to open guide","Open Garmin Connect settings on your iPhone."))},{text:"Review workouts",onPress:goWorkouts},{text:"Cancel",style:"cancel"}]);
 const card=(name:string,description:string,caption:string,icon:React.ComponentProps<typeof Ionicons>["name"],action:string,onPress:()=>void)=><TouchableOpacity accessibilityRole="button" accessibilityLabel={action} onPress={onPress} style={{...surface.card,padding:17,gap:9}}>
  <View style={{flexDirection:"row",alignItems:"center",gap:12}}><View style={{width:42,height:42,borderRadius:13,backgroundColor:colors.goldSoft,alignItems:"center",justifyContent:"center"}}><Ionicons name={icon} color={colors.gold} size={23}/></View><View style={{flex:1}}><Text style={type.card}>{name}</Text><Text style={[type.caption,{color:colors.gold,marginTop:3}]}>{caption}</Text></View><Ionicons name="chevron-forward" color={colors.gold} size={18}/></View>
  <Text style={type.caption}>{description}</Text><Text style={{color:colors.gold,fontSize:14,fontWeight:"700"}}>{action}</Text>
 </TouchableOpacity>;
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingTop:insets.top+layout.pageTop,paddingHorizontal:22,paddingBottom:insets.bottom+24,gap:14}}>
  <Text style={type.page}>Connected devices</Text>
  <Text style={type.caption}>Import real activity and sleep records into your private Treksor account.</Text>
  {Platform.OS==="android"&&card("Health Connect","Share steps, heart rate and active calories from compatible Android apps. Enable each metric in Connected devices.","Requires compatible Android health build","fitness-outline","Manage health metrics",goWorkouts)}
  {Platform.OS!=="android"&&card("Apple Watch & Health","Review and save workouts from Apple Health. Your saved activity appears in Progress.",current?.rows.length?current.rows.length+" saved workouts":health==="ready"?"Ready to review workouts":"Requires Health-enabled iPhone build","watch-outline","Manage & import workouts",goWorkouts)}
  {card("Garmin Connect","Share compatible Garmin workouts with Apple Health, then review and save them in Treksor.",garmin?garmin+" saved Garmin workouts":"Via Apple Health","fitness-outline","Set up Garmin",setupGarmin)}
  {card("Oura Ring","In Oura, enable Apple Health sharing, then sync your ring and review workouts or sleep in Treksor.",count("com.ouraring.")?count("com.ouraring.")+" saved workouts":expanded?"Via Apple Health":"Updated iPhone build required","fitness-outline","Setup guide",()=>void Linking.openURL("https://support.ouraring.com/hc/en-us/articles/360025438734-Apple-Health-Integration"))}
  {card("WHOOP","Enable Apple Health sharing in WHOOP. Review the available workouts and sleep records in Treksor.",count("com.whoop.")?count("com.whoop.")+" saved workouts":expanded?"Via Apple Health":"Updated iPhone build required","fitness-outline","Setup guide",()=>void Linking.openURL("https://support.whoop.com/s/article/Apple-Health-Integration?language=en_US"))}
  {detected.length>0&&<View style={{...surface.card,gap:10}}><Text style={type.eyebrow}>DETECTED WORKOUT SOURCES</Text>{detected.map(row=><TouchableOpacity key={row.sourceId} accessibilityRole="button" onPress={()=>router.push({pathname:"/progress/connections",params:{source:row.sourceId}})} style={{flexDirection:"row",alignItems:"center",gap:12,paddingVertical:8}}><Ionicons name="checkmark-circle-outline" size={22} color={colors.success}/><View style={{flex:1}}><Text style={type.card}>{row.sourceName}</Text><Text style={type.caption}>{current?.rows.filter(r=>r.sourceId===row.sourceId).length} saved workouts{row.device?" · "+row.device:""}</Text></View><Ionicons name="chevron-forward" size={18} color={colors.gold}/></TouchableOpacity>)}</View>}
  {card("Sleep","Review and save supported sleep records to your Sleep Journal in Balance.",health==="ready"?"Via Apple Health":"Requires compatible iPhone","moon-outline","Manage sleep data",goSleep)}
  <View style={{...surface.card,gap:8}}><Text style={type.eyebrow}>SAVED ACTIVITY</Text><Text style={type.caption}>{current?"Last saved "+new Date(current.at).toLocaleString():status.owner!==owner||status.loading?"Checking saved workouts…":status.error?"Could not refresh saved records.":"No saved import yet."}</Text><TouchableOpacity accessibilityRole="button" onPress={()=>void load()}><Text style={{color:colors.gold,fontSize:14,fontWeight:"700"}}>Refresh saved status</Text></TouchableOpacity></View>
  <Text style={type.caption}>No separate provider account is linked. Direct provider logins are not supported. Android metrics require Health Connect and a compatible build. Health access and private imports require your permission.</Text>
 </ScrollView>;
}
