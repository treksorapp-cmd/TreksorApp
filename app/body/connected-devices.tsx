import React from "react";
import {ScrollView,Text,TouchableOpacity,View} from "react-native";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import Ionicons from "@/components/ui/BrandIcon";
import {colors,surface,type,layout} from "@/theme/architect";
import {healthAvailability} from "@/lib/ecosystem/health-native";

const providers=[
 {name:"Apple Watch & Apple Health",description:"Workouts and sleep through Apple Health on iPhone.",status:"available",icon:"watch-outline" as const},
 {name:"Garmin",description:"Direct account connection is not available yet.",status:"planned",icon:"fitness-outline" as const},
 {name:"Strava",description:"Direct activity sync is not available yet.",status:"planned",icon:"bicycle-outline" as const},
 {name:"Other wearables",description:"More compatible devices and services are being evaluated.",status:"planned",icon:"hardware-chip-outline" as const},
];
export default function ConnectedDevices(){
 const insets=useSafeAreaInsets();
 const health=healthAvailability();
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingTop:insets.top+layout.pageTop,paddingHorizontal:22,paddingBottom:insets.bottom+42,gap:16}}>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to Body" onPress={()=>router.back()} style={{minHeight:44,flexDirection:"row",alignItems:"center",gap:8,alignSelf:"flex-start"}}><Ionicons name="chevron-back" color={colors.gold} size={20}/><Text style={type.caption}>BODY</Text></TouchableOpacity>
  <Text style={type.eyebrow}>YOUR ECOSYSTEM</Text>
  <Text style={type.page}>Connected devices</Text>
  <Text style={type.body}>Bring your activity and recovery into one place.</Text>
  <View style={{...surface.card,gap:10,borderColor:colors.gold}}>
   <Text style={type.section}>Apple Health</Text>
   <Text style={type.caption}>{health==="ready"?"Health integration is available on this iPhone. Access to individual records depends on your Health permissions.":health==="update"?"A Health-enabled iPhone build is required to read Apple Health data.":"Apple Health is not available on this device."}</Text>
   <Text style={type.caption}>Treksor reads supported workouts and sleep records only when you request an import. This does not confirm a live device connection.</Text>
  </View>
  <Text style={type.eyebrow}>SOURCES & INTEGRATIONS</Text>
  {providers.map(item=><View key={item.name} style={{...surface.card,padding:17,gap:8}}>
   <View style={{flexDirection:"row",alignItems:"center",gap:12}}>
    <View style={{height:42,width:42,borderRadius:13,backgroundColor:colors.goldSoft,alignItems:"center",justifyContent:"center"}}><Ionicons name={item.icon} color={colors.gold} size={22}/></View>
    <View style={{flex:1}}><Text style={type.card}>{item.name}</Text><Text style={[type.caption,{color:colors.gold,marginTop:3}]}>{item.status==="available"?(health==="ready"?"Available on this iPhone":"Requires compatible iPhone build"):"Not connected · Planned"}</Text></View>
   </View>
   <Text style={type.caption}>{item.description}</Text>
  </View>)}
  <Text style={type.caption}>Amazon and other device ecosystems will be considered as supported integrations become available. No account connection is made from this screen.</Text>
 </ScrollView>;
}
