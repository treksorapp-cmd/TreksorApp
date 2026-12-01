import React,{useState} from "react";
import {Alert,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import Ionicons from "@/components/ui/BrandIcon";
import {colors,surface,type,layout} from "@/theme/architect";
import {healthAvailability,previewHealthWorkouts,previewHealthSleep} from "@/lib/ecosystem/health-native";

const providers=[
 {name:"Garmin Connect",description:"Garmin account and activity sync",icon:"fitness-outline" as const},
 {name:"Strava",description:"Activities and training history",icon:"bicycle-outline" as const},
 {name:"Other wearables",description:"More devices and services",icon:"hardware-chip-outline" as const},
];
export default function ConnectedDevices(){
 const insets=useSafeAreaInsets(),health=healthAvailability();
 const [busy,setBusy]=useState(false),[healthChecked,setHealthChecked]=useState(false);
 async function connectHealth(){
  if(busy)return;
  if(health!=="ready"){Alert.alert("Apple Health unavailable",health==="update"?"Install the Treksor iPhone development build with Apple Health support. Expo Go cannot access this integration.":"Apple Health requires a compatible iPhone.");return}
  setBusy(true);
  try{
   const results=await Promise.allSettled([previewHealthWorkouts(),previewHealthSleep()]);
   const successful=results.filter(r=>r.status==="fulfilled").length;
   if(successful===0)throw Error("Treksor could not read Health data. Check iPhone Settings → Health → Data Access & Devices → Treksor.");
   setHealthChecked(true);
   Alert.alert("Apple Health access checked",successful===2?"Treksor can request workout and sleep records. To import them into your account, use the review and save options in Progress and Balance → Sleep.":"At least one Health data category is available. Check Health permissions for any missing category. Review and save records from Progress or Balance → Sleep.");
  }catch(e){Alert.alert("Health access",e instanceof Error?e.message:"Unable to check Apple Health access.")}finally{setBusy(false)}
 }
 function unavailable(name:string){Alert.alert(`${name} · Coming soon`,"Direct account linking is not yet available in Treksor. This requires a secure provider authorization and sync service; opening the provider website would not connect your account.",[{text:"OK"}])}
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingTop:insets.top+layout.pageTop,paddingHorizontal:22,paddingBottom:insets.bottom+42,gap:14}}>
  <Text style={type.page}>Connected devices</Text>
  <Text style={type.caption}>Manage the health and activity sources you use with Treksor.</Text>
  <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>void connectHealth()} style={{...surface.card,borderColor:colors.gold,padding:18,gap:10}}>
   <View style={{flexDirection:"row",alignItems:"center",gap:12}}><Ionicons name="watch-outline" color={colors.gold} size={27}/><View style={{flex:1}}><Text style={type.section}>Apple Watch & Health</Text><Text style={[type.caption,{color:colors.gold,marginTop:4}]}>{healthChecked?"Access checked · Tap to check again":health==="ready"?"Tap to request Health access":"Requires compatible iPhone build"}</Text></View><Ionicons name="chevron-forward" color={colors.gold} size={20}/></View>
   <Text style={type.caption}>Access Apple Health workouts and sleep recorded by compatible devices. Review before saving to Treksor.</Text>
   <Text style={{color:colors.gold,fontSize:11,fontWeight:"800",letterSpacing:1}}>{busy?"CHECKING ACCESS…":"CHECK HEALTH ACCESS"}</Text>
  </TouchableOpacity>
  {providers.map(item=><TouchableOpacity key={item.name} accessibilityRole="button" accessibilityLabel={`${item.name}, connection not yet available`} onPress={()=>unavailable(item.name)} style={{...surface.card,padding:17,gap:8}}>
   <View style={{flexDirection:"row",alignItems:"center",gap:12}}><View style={{width:42,height:42,borderRadius:13,backgroundColor:colors.goldSoft,alignItems:"center",justifyContent:"center"}}><Ionicons name={item.icon} color={colors.gold} size={22}/></View><View style={{flex:1}}><Text style={type.card}>{item.name}</Text><Text style={[type.caption,{marginTop:3}]}>{item.description}</Text></View><Ionicons name="chevron-forward" color={colors.gold} size={18}/></View>
   <Text style={[type.caption,{color:colors.gold}]}>Direct connection · Coming soon</Text>
  </TouchableOpacity>)}
  <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/spiritual/sleep")} style={{paddingVertical:13,alignSelf:"flex-start"}}><Text style={{color:colors.gold,fontSize:12,fontWeight:"700"}}>REVIEW SLEEP DATA  →</Text></TouchableOpacity>
 </ScrollView>;
}
