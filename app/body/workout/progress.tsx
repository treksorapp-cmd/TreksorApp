import { colors, navyOverlay, layout } from "@/theme/architect";
import BodyPageHeading from "@/components/BodyPageHeading";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React,{useMemo} from "react";
import {Share,ScrollView,Text,TouchableOpacity,View} from "react-native";
import Ionicons from '@/components/ui/BrandIcon';
import Svg, { Circle, Line, Path } from "react-native-svg";
import {router} from "expo-router";
import {useWorkoutStore} from "@/store/workout-store";
const GOLD="#D7B877";
const oneRM=(kg:number,reps:number)=>kg*(1+Math.min(reps,12)/30);
function GymVolumeChart({sets}:{sets:ReturnType<typeof useWorkoutStore.getState>["gymSets"]}) {
 const today=new Date();today.setHours(12,0,0,0);
 const dates=Array.from({length:30},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()-29+i);return d.toLocaleDateString("en-CA",{year:"numeric",month:"2-digit",day:"2-digit"});});
 const volumes=new Map(dates.map(date=>[date,0]));
 for(const set of sets||[]){
  const date=new Date(set.recordedAt);
  if(!Number.isFinite(date.getTime())||!Number.isFinite(set.kg)||!Number.isFinite(set.reps)||set.kg<=0||set.reps<1||set.metric==="seconds")continue;
  const key=date.toLocaleDateString("en-CA",{year:"numeric",month:"2-digit",day:"2-digit"});
  if(volumes.has(key))volumes.set(key,(volumes.get(key)||0)+set.kg*set.reps);
 }
 const values=dates.map(date=>volumes.get(date)||0);
 const total=values.reduce((sum,value)=>sum+value,0);
 const trained=values.filter(value=>value>0).length;
 const max=Math.max(1,...values);
 const left=8,right=312,top=12,bottom=90;
 const points=values.map((value,i)=>({x:left+i*(right-left)/29,y:bottom-value/max*(bottom-top)}));
 const path=points.map((point,i)=>(i?"L":"M")+point.x.toFixed(1)+" "+point.y.toFixed(1)).join(" ");
 const format=(date:string)=>{const [y,m,d]=date.split("-").map(Number);return new Date(y,m-1,d,12).toLocaleDateString(undefined,{day:"numeric",month:"short"});};
 return <View style={{backgroundColor:navyOverlay(0.3),borderWidth:1,borderColor:"rgba(242,215,164,0.28)",borderRadius:15,padding:15,marginTop:12}}>
  <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8}}>
   <Text style={{color:GOLD,fontSize:12,fontWeight:"800",letterSpacing:1.2}}>GYM VOLUME</Text>
   <Text style={{color:"#BEB8AD",fontSize:12}}>LAST 30 DAYS</Text>
  </View>
  <View style={{flexDirection:"row",alignItems:"baseline",gap:8,marginTop:9}}>
   <Text style={{color:"#F4F0E8",fontSize:27,fontWeight:"700"}}>{Math.round(total).toLocaleString()} kg</Text>
   <Text style={{color:"#BEB8AD",fontSize:12}}>{trained} training {trained===1?"day":"days"}</Text>
  </View>
  <Svg width="100%" height={104} viewBox="0 0 320 104" accessibilityLabel={"Gym training volume over the last 30 days: "+Math.round(total)+" kilograms across "+trained+" days"}>
   <Line x1={left} x2={right} y1={bottom} y2={bottom} stroke={colors.border} strokeWidth={1}/>
   <Line x1={left} x2={right} y1={top} y2={top} stroke={colors.border} strokeWidth={0.6} strokeDasharray="3 5"/>
   {total>0&&<Path d={path+" L "+right+" "+bottom+" L "+left+" "+bottom+" Z"} fill="rgba(215,184,119,0.12)"/>}
   <Path d={path} stroke={GOLD} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" fill="none"/>
   {points.map((p,i)=>values[i]>0?<Circle key={dates[i]} cx={p.x} cy={p.y} r={2.6} fill={GOLD}/>:null)}
  </Svg>
  <View style={{flexDirection:"row",justifyContent:"space-between"}}>
   <Text style={{color:"#99948B",fontSize:11}}>{format(dates[0])}</Text>
   <Text style={{color:"#99948B",fontSize:11}}>{format(dates[29])}</Text>
  </View>
  <Text style={{color:"#AAA49B",fontSize:11,lineHeight:16,marginTop:8}}>{total>0?"Daily weight × reps from your recorded gym sets. Rest days stay at zero.":"Log your first weighted gym set to start your trend."}</Text>
 </View>;
}
export default function GymProgress(){
 const insets=useSafeAreaInsets();
 const sets=useWorkoutStore(s=>s.gymSets)||[];
 const checkIns=useWorkoutStore(s=>s.checkIns)||{};
 const plan=useWorkoutStore(s=>s.trainingPlan);
 const stats=useMemo(()=>{
  const recorded=sets.filter(s=>Number.isFinite(s.kg)&&s.kg>=0&&Number.isFinite(s.reps)&&s.reps>=1);
  const valid=recorded.filter(s=>s.kg>0&&s.metric!=="seconds").sort((a,b)=>a.recordedAt.localeCompare(b.recordedAt));
  const map=new Map<string,typeof valid>();
  for(const s of valid){const key=s.exerciseId||s.exerciseName;map.set(key,[...(map.get(key)||[]),s])}
  const exercises=Array.from(map.values()).map(history=>{
   const first=oneRM(history[0].kg,history[0].reps);
   const best=Math.max(...history.map(s=>oneRM(s.kg,s.reps)));
   const recent=history[history.length-1];const latest=oneRM(recent.kg,recent.reps);
   return {name:recent.exerciseName,first,best,latest,change:first>0?(latest/first-1)*100:0,sets:history.length};
  });
  const volume=valid.reduce((n,s)=>n+s.kg*s.reps,0);
  const positive=exercises.filter(e=>e.sets>=2);
  const meanChange=positive.length?positive.reduce((n,e)=>n+e.change,0)/positive.length:null;
  return {exercises,volume,meanChange,sets:recorded.length};
 },[sets]);
 const sessions=Object.values(checkIns).reduce((sum,arr)=>sum+arr.length,0);
 return <ScrollView style={{flex:1,backgroundColor: colors.background}} contentContainerStyle={{padding:20,paddingTop:insets.top + layout.pageTop,paddingBottom:100}}>
 
 <BodyPageHeading trail="BODY / WORKOUT / GYM" title="GYM PROGRESS" style={{paddingLeft:0,paddingRight:0}} />
 <Text style={{color:"#C7C1B5",marginTop:9,lineHeight:19}}>Your strength journey, built one set at a time.</Text>
 <GymVolumeChart sets={sets}/>
 <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/progress/connections")} style={{marginTop:12,minHeight:43,borderRadius:11,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,paddingHorizontal:13,flexDirection:"row",alignItems:"center",gap:9}}><Ionicons name="watch-outline" size={17} color={GOLD}/><Text style={{color:"#D5CFC3",fontSize:14,fontWeight:"700",flex:1}}>Watch & connected workouts</Text><Ionicons name="chevron-forward" size={16} color={GOLD}/></TouchableOpacity>
 <View style={{backgroundColor:navyOverlay(0.3),borderWidth:1,borderColor:"rgba(242,215,164,0.32)",borderRadius:14,padding:15,marginTop:13}}>
 <Text style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:1.5}}>TRAINING OVERVIEW</Text>
 <View style={{flexDirection:"row",gap:12,marginTop:17}}>
 {[[String(sessions),"Sessions"],[String(stats.sets),"Sets logged"],[Math.round(stats.volume).toLocaleString()+" kg","Total volume"]].map(([v,l])=><View key={l} style={{flex:1}}><Text style={{color:"white",fontSize:18,fontWeight:"800"}}>{v}</Text><Text style={{color:"#BAB4A9",fontSize:13,marginTop:6}}>{l}</Text></View>)}
 </View>
 {plan&&<Text style={{color:"#BEB8AD",marginTop:18,fontSize:14}}>Weekly goal: {plan.days} gym sessions</Text>}
 </View>
 <View style={{backgroundColor:navyOverlay(0.3),borderWidth:1,borderColor:"rgba(242,215,164,0.25)",borderRadius:14,padding:15,marginTop:10}}>
 <Text style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:1.5}}>ESTIMATED STRENGTH TREND</Text>
 <Text style={{color:stats.meanChange===null?"#BEB8AD":GOLD,fontSize:28,fontWeight:"800",marginTop:9}}>{stats.meanChange===null?"—":(stats.meanChange>=0?"+":"")+stats.meanChange.toFixed(1)+"%"}</Text>
 <Text style={{color:"#BEB8AD",lineHeight:17,fontSize:14,marginTop:8}}>Estimated change across exercises with multiple recorded sets.</Text>
 </View>
 <Text style={{color:"white",fontSize:19,lineHeight:26,fontWeight:"700",marginTop:22,marginBottom:10}}>By exercise</Text>
 {!stats.exercises.length?<View style={{padding:19,backgroundColor:navyOverlay(0.3),borderRadius:14}}><Text style={{color:"#D1CABE",lineHeight:19}}>No gym sets recorded yet. Open My Plan, select a training day and log your first completed set.</Text></View>:stats.exercises.map(e=><View key={e.name} style={{backgroundColor:navyOverlay(0.3),padding:14,borderRadius:12,marginBottom:8,borderWidth:1,borderColor:"#3F3A30"}}>
 <Text style={{color:"white",fontWeight:"700",fontSize:16}}>{e.name}</Text>
 <Text style={{color:GOLD,fontWeight:"800",fontSize:20,marginTop:8}}>{e.sets<2?"Baseline":(e.change>=0?"+":"")+e.change.toFixed(1)+"%"}</Text>
 <Text style={{color:"#C7C1B5",fontSize:14,marginTop:6}}>First estimated 1RM: {e.first.toFixed(1)} kg · Latest: {e.latest.toFixed(1)} kg</Text>
 <Text style={{color:"#AFA99F",fontSize:13,marginTop:5}}>Best: {e.best.toFixed(1)} kg · {e.sets} recorded sets</Text>
 </View>)}
 <View style={{marginTop:25,paddingTop:18,borderTopWidth:1,borderTopColor:colors.border}}>
 <Text style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:1.4}}>TREKSOR COMMUNITY</Text>
 <Text style={{color:"#C7C1B5",fontSize:13,lineHeight:17,marginTop:7}}>Celebrate your progress with the people who keep you moving. Sharing is always your choice.</Text>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel="Share my gym results" onPress={()=>{const message=`TREKSOR · GYM PROGRESS\n${sessions} sessions · ${stats.sets} sets logged · ${Math.round(stats.volume).toLocaleString()} kg total volume\nBuilt with purpose.`;void Share.share({message}).catch(()=>{});}} style={{marginTop:14,minHeight:47,borderRadius:11,backgroundColor:GOLD,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9}}>
 <Ionicons name="share-social-outline" size={19} color="#20190E"/><Text style={{color:"#20190E",fontSize:14,fontWeight:"800",letterSpacing:.6}}>SHARE MY RESULTS</Text>
 </TouchableOpacity>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Treksor community" onPress={()=>router.push("/(tabs)/community")} style={{marginTop:8,minHeight:42,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8}}>
 <Ionicons name="people-outline" size={18} color={GOLD}/><Text style={{color:GOLD,fontSize:14,fontWeight:"800"}}>CONNECT WITH COMMUNITY</Text><Ionicons name="arrow-forward" size={15} color={GOLD}/>
 </TouchableOpacity>
 </View>
 
 </ScrollView>;
}