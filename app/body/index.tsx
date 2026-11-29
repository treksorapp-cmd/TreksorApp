import React,{useEffect} from "react";
import {Text,TouchableOpacity,View} from "react-native";
import {router} from "expo-router";
import Ionicons from "@/components/ui/BrandIcon";
import PillarMenuScreen from "@/components/PillarMenuScreen";
import {getGymCatalogue} from "@/lib/gym-catalogue";
import {colors} from "@/theme/architect";

const links=[
 {label:"Workout",icon:"barbell-outline",href:"/body/workout/selection"},
 {label:"Nutrition",icon:"nutrition-outline",href:"/body/nutrition"},
 {label:"Workout Plans",icon:"calendar-outline",href:"/body/workout/my-plan"},
 {label:"Gym Progress",icon:"stats-chart-outline",href:"/body/workout/progress"},
] as const;

export default function BodyScreen(){
 useEffect(()=>{void getGymCatalogue().catch(()=>{})},[]);
 return <PillarMenuScreen title="Body" trail="YOUR FOUNDATION" subtitle="Train. Fuel. Recover. Repeat." image={require("@/assets/images/Body_2.png")} compactHeader>
   <View style={{gap:9,marginTop:6}}>
     {links.map(item=><TouchableOpacity key={item.label} accessibilityRole="button" accessibilityLabel={item.label} onPress={()=>router.push(item.href)} style={{minHeight:60,borderRadius:12,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,paddingHorizontal:16,flexDirection:"row",alignItems:"center",gap:13}}>
       <Ionicons name={item.icon} size={21} color={colors.gold}/>
       <Text style={{flex:1,color:colors.text,fontSize:15,fontWeight:"700"}}>{item.label}</Text>
       <Ionicons name="chevron-forward" size={17} color={colors.secondary}/>
     </TouchableOpacity>)}
   </View>
 </PillarMenuScreen>;
}
