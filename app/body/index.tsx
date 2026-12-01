import React,{useEffect,useMemo} from "react";
import {Text,TouchableOpacity,View} from "react-native";
import {router} from "expo-router";
import Ionicons from "@/components/ui/BrandIcon";
import PillarMenuScreen from "@/components/PillarMenuScreen";
import {getGymCatalogue} from "@/lib/gym-catalogue";
import {useWorkoutStore} from "@/store/workout-store";
import {colors} from "@/theme/architect";

const GOLD="#D7B877",PANEL="rgba(9,14,21,.93)",BORDER="rgba(196,183,156,.19)";
const startOfWeek=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};
const tiles=[
 {label:"Nutrition",icon:"nutrition-outline",href:"/body/nutrition"},
 {label:"Workout plans",icon:"calendar-outline",href:"/body/workout/my-plan"},
 {label:"Gym progress",icon:"stats-chart-outline",href:"/body/workout/progress"},
] as const;
export default function BodyScreen(){
 const plan=useWorkoutStore(s=>s.trainingPlan);
 const active=useWorkoutStore(s=>s.activeGymWorkout);
 const sessions=useWorkoutStore(s=>s.completedGymSessions)||[];
 const week=useMemo(()=>startOfWeek().getTime(),[]);
 const workouts=sessions.filter(s=>Date.parse(s.date)>=week).length;
 useEffect(()=>{void getGymCatalogue().catch(()=>{})},[]);
 const day=plan?Math.floor((Date.now()-new Date(plan.savedAt).getTime())/86400000)%7:0;
 const recovery=!!plan&&!active&&day>=plan.days;
 const todayTitle=active?.dayName||(plan?(recovery?"Recovery day":"Your workout is ready"):"Build your training plan");
 const todayDescription=active?"Continue your current workout.":!plan?"Create a plan built around your goals.":recovery?"Your saved plan has a recovery day today.":"Your saved training plan is ready for today.";
 const todayHref=active?"/body/workout/session":"/body/workout/my-plan";
 return <PillarMenuScreen title="Body" trail="YOUR FOUNDATION" subtitle="Train. Fuel. Recover. Repeat." image={require("@/assets/images/Body_2.png")} compactHeader>
   <View style={{backgroundColor:"rgba(11,15,20,.93)",borderWidth:1,borderColor:"rgba(215,184,119,.5)",borderRadius:19,padding:15,marginTop:2,marginBottom:13}}>
     <View style={{flexDirection:"row",alignItems:"center",gap:13,marginBottom:17}}>
       <View style={{height:62,width:62,borderRadius:13,backgroundColor:"rgba(215,184,119,.11)",alignItems:"center",justifyContent:"center"}}><Ionicons name="barbell-outline" size={29} color={GOLD}/></View>
       <View style={{flex:1}}><Text style={{color:GOLD,fontWeight:"800",fontSize:13,letterSpacing:1.8}}>YOUR TRAINING TODAY</Text><Text style={{color:"white",fontSize:23,fontWeight:"800",marginTop:4}}>{todayTitle}</Text><Text style={{color:"#BDB9B2",fontSize:14,marginTop:5,lineHeight:17}}>{todayDescription}</Text></View>
     </View>
     <TouchableOpacity accessibilityRole="button" onPress={()=>router.push(todayHref)} style={{backgroundColor:GOLD,minHeight:57,borderRadius:12,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:12}}><Text style={{color:"#20180B",fontSize:13,fontWeight:"900",letterSpacing:1.2}}>{active?"CONTINUE WORKOUT":"VIEW TRAINING PLAN"}</Text><Ionicons name="chevron-forward" color="#20180B" size={20}/></TouchableOpacity>
   </View>
   <View style={{marginBottom:14}}>
     <Text style={{color:GOLD,fontSize:11,fontWeight:"800",letterSpacing:1.6,marginBottom:10}}>EXPLORE BODY</Text>
     <View style={{flexDirection:"row",gap:10,marginBottom:10}}>
       {tiles.slice(0,2).map(item=><TouchableOpacity key={item.label} accessibilityRole="button" accessibilityLabel={item.label} onPress={()=>router.push(item.href)} style={{flex:1,minWidth:0,minHeight:112,borderRadius:17,borderWidth:1,borderColor:BORDER,backgroundColor:PANEL,padding:15,justifyContent:"space-between"}}>
         <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Ionicons name={item.icon} color={GOLD} size={24}/><Ionicons name="arrow-forward" color={GOLD} size={17}/></View>
         <Text style={{color:"white",fontSize:16,fontWeight:"700"}}>{item.label}</Text>
       </TouchableOpacity>)}
     </View>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Gym progress" onPress={()=>router.push("/body/workout/progress")} style={{minHeight:67,borderRadius:16,borderWidth:1,borderColor:BORDER,backgroundColor:PANEL,paddingHorizontal:16,flexDirection:"row",alignItems:"center",gap:14}}>
       <View style={{width:39,height:39,borderRadius:12,backgroundColor:"rgba(215,184,119,.09)",alignItems:"center",justifyContent:"center"}}><Ionicons name="stats-chart-outline" color={GOLD} size={22}/></View>
       <View style={{flex:1}}><Text style={{color:"white",fontSize:16,fontWeight:"700"}}>Gym progress</Text><Text style={{color:"#BDB9B2",fontSize:12,marginTop:3}}>Strength and training history</Text></View>
       <Ionicons name="chevron-forward" color={GOLD} size={18}/>
     </TouchableOpacity>
   </View>
   <View style={{backgroundColor:PANEL,borderRadius:17,borderWidth:1,borderColor:BORDER,padding:16,marginBottom:15}}>
     <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:13}}>
       <Text style={{color:GOLD,fontSize:11,fontWeight:"800",letterSpacing:1.5}}>YOUR WEEK IN MOTION</Text>
       <Text style={{color:"#BDB9B2",fontSize:11}}>THIS WEEK</Text>
     </View>
     <View style={{flexDirection:"row",alignItems:"baseline",gap:7}}><Text style={{color:"white",fontSize:31,fontWeight:"700"}}>{workouts}</Text><Text style={{color:"#BDB9B2",fontSize:14}}>of {plan?.days||4} planned workouts</Text></View>
     <View style={{height:6,backgroundColor:"#19212C",borderRadius:4,marginTop:12,overflow:"hidden"}}><View style={{height:"100%",width:`${Math.min(100,100*workouts/(plan?.days||4))}%`,backgroundColor:GOLD,borderRadius:4}}/></View>
     <Text style={{color:"#BDB9B2",fontSize:12,marginTop:9}}>{workouts===0?"Your next session starts the momentum.":workouts>=(plan?.days||4)?"Your planned sessions are complete.":"Every session moves you forward."}</Text>
   </View>
   <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/(tabs)/progress")} style={{backgroundColor:PANEL,borderRadius:15,borderWidth:1,borderColor:BORDER,padding:16,flexDirection:"row",alignItems:"center",gap:13}}>
     <Ionicons name="watch-outline" size={25} color={GOLD}/><View style={{flex:1}}><Text style={{color:"white",fontSize:16,fontWeight:"700"}}>Connected devices</Text><Text style={{color:"#BDB9B2",fontSize:13,marginTop:4}}>Review saved activity and availability</Text></View><Ionicons name="chevron-forward" size={19} color={GOLD}/>
   </TouchableOpacity>
 </PillarMenuScreen>;
}
