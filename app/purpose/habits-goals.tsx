import React,{useCallback,useState} from "react";
import {Alert,ScrollView,Text,TextInput,TouchableOpacity,View} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useFocusEffect,router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import BodyPageHeading from "@/components/BodyPageHeading";
import WeeklyHabits from "@/components/WeeklyHabits";
import Ionicons from "@/components/ui/BrandIcon";
import {useAuthStore} from "@/store/auth-store";
import {colors,layout} from "@/theme/architect";
import {HabitPlan,parsePlan,localDay} from "@/lib/weekly-habits";
import {useTrackingStore} from "@/store/tracking-store";
import {useDailyActivities} from "@/hooks/useDailyActivities";
import {saveDailyActivity,removeDailyActivity} from "@/lib/daily-activities";

type Goal={id:string;title:string;done:boolean;createdAt:string};
const card={backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1 as const,borderRadius:17,padding:17};
export default function HabitsGoals(){
 const insets=useSafeAreaInsets(),userId=useAuthStore(s=>s.user?.id);
 const key=userId?"treksor.purpose.goals.v1."+userId:null;
 const [goals,setGoals]=useState<Goal[]>([]),[newGoal,setNewGoal]=useState(""),[adding,setAdding]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState("");
 useFocusEffect(useCallback(()=>{let active=true;setReady(false);setGoals([]);if(!key){setReady(true);return()=>{active=false}};void AsyncStorage.getItem(key).then(raw=>{if(!active)return;const parsed=raw?JSON.parse(raw):[];setGoals(Array.isArray(parsed)?parsed.filter(x=>x&&typeof x.id==="string"&&typeof x.title==="string").map(x=>({...x,done:!!x.done})):[])}).catch(()=>{if(active)setError("Unable to load goals.")}).finally(()=>{if(active)setReady(true)});return()=>{active=false}},[key]));
 const persist=async(next:Goal[])=>{if(!key)return;try{await AsyncStorage.setItem(key,JSON.stringify(next));setGoals(next);setError("")}catch{setError("Unable to save. Please try again.")}};
 const add=()=>{const title=newGoal.trim().slice(0,90);if(!title||!ready)return;void persist([{id:Date.now().toString(36)+Math.random().toString(36).slice(2),title,done:false,createdAt:new Date().toISOString()},...goals]);setNewGoal("");setAdding(false)};
 const [monthOffset,setMonthOffset]=useState(0),[selectedDay,setSelectedDay]=useState(localDay()),[habitPlan,setHabitPlan]=useState<HabitPlan>({version:1,habits:[],entries:[]});
 const trackers=useTrackingStore(s=>s.trackingData);
 const daily=useDailyActivities();
 const [activityPicker,setActivityPicker]=useState(false),[activityTitle,setActivityTitle]=useState(""),[customActivity,setCustomActivity]=useState(""),[savingActivity,setSavingActivity]=useState(false);
 const ideas=["Walk the dog","Visit the library","Mountain getaway","Beach day","Explore a new place","Hiking","Meet a friend","Read outdoors"];
 const recordActivity=async()=>{
  const title=(activityTitle==="Other"?customActivity:activityTitle).trim().replace(/\s+/g," ");
  if(!title||title.length>55||!daily.owner||selectedDay>localDay()||savingActivity)return;
  setSavingActivity(true);
  try{await saveDailyActivity(daily.owner,{id:"purpose-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),date:selectedDay,kind:"custom",title,minutes:null,createdAt:new Date().toISOString()},()=>useAuthStore.getState().user?.id===daily.owner);
   setActivityPicker(false);setActivityTitle("");setCustomActivity("");
  }catch(e){Alert.alert("Could not save activity",e instanceof Error?e.message:"Try again.")}finally{setSavingActivity(false)}
 };
 const removeActivity=(id:string)=>Alert.alert("Remove activity?","This also removes it from Progress.",[{text:"Cancel",style:"cancel"},{text:"Remove",style:"destructive",onPress:()=>{void removeDailyActivity(daily.owner,id,()=>useAuthStore.getState().user?.id===daily.owner).catch(()=>Alert.alert("Unable to remove","Please try again."))}}]);
 useFocusEffect(useCallback(()=>{let active=true;if(userId)void AsyncStorage.getItem("treksor.weekly-habits.v1."+userId).then(raw=>{if(active)setHabitPlan(parsePlan(raw))}).catch(()=>{});return()=>{active=false}},[userId]));
 const now=new Date(),month=new Date(now.getFullYear(),now.getMonth()+monthOffset,1,12),today=localDay(now);
 const first=(month.getDay()+6)%7,daysInMonth=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
 const monthDays=Array.from({length:daysInMonth},(_,i)=>localDay(new Date(month.getFullYear(),month.getMonth(),i+1,12)));
 const entriesFor=(date:string)=>{
  const habits=habitPlan.entries.filter(e=>e.date===date).map(e=>({id:"weekly:"+e.habitId,title:habitPlan.habits.find(h=>h.id===e.habitId)?.title||"Habit completed",source:"Weekly habit"}));
  const tracked=trackers.filter(t=>t.custom).flatMap(t=>t.items.filter(item=>item.record?.[date]===true).map(item=>({id:"tracker:"+t.id+":"+item.id,title:item.label,source:t.title})));
  const activities=daily.entries.filter(e=>e.date===date).map(e=>({id:"activity:"+e.id,title:e.title,source:"Life activity"}));
  return [...habits,...tracked,...activities];
 };
 const selectedEntries=entriesFor(selectedDay);
 const recordedDays=monthDays.filter(date=>entriesFor(date).length>0).length;
 const monthActivities=monthDays.reduce((total,date)=>total+entriesFor(date).length,0);
 const complete=goals.filter(g=>g.done).length;
 return <ScrollView keyboardShouldPersistTaps="handled" style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingHorizontal:20,paddingTop:insets.top+layout.pageTop,paddingBottom:insets.bottom+55}}>
  <BodyPageHeading title="Habits & goals" trail="PURPOSE" subtitle="Small actions. Meaningful direction." style={{paddingHorizontal:0}}/>
  <View style={{...card,marginTop:19,gap:13}}>
   <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><View><Text style={{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.4}}>YOUR MONTH</Text><Text style={{color:colors.text,fontSize:21,fontWeight:"700",marginTop:4}}>{month.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</Text></View><View style={{flexDirection:"row",gap:8}}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous month" onPress={()=>{const d=new Date(month.getFullYear(),month.getMonth()-1,1,12);setMonthOffset(v=>v-1);setSelectedDay(localDay(d))}} style={{padding:9}}><Ionicons name="chevron-back" size={20} color={colors.gold}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel="Next month" disabled={monthOffset>=0} onPress={()=>{const d=new Date(month.getFullYear(),month.getMonth()+1,1,12);setMonthOffset(v=>Math.min(0,v+1));setSelectedDay(localDay(d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()?now:d))}} style={{padding:9,opacity:monthOffset>=0?0.3:1}}><Ionicons name="chevron-forward" size={20} color={colors.gold}/></TouchableOpacity></View></View>
   <View style={{flexDirection:"row",alignItems:"center",gap:9,marginBottom:2}}><View style={{backgroundColor:colors.surfaceRaised,borderRadius:9,paddingVertical:8,paddingHorizontal:12}}><Text style={{color:colors.gold,fontSize:15,fontWeight:"800"}}>{recordedDays} <Text style={{color:colors.secondary,fontSize:11,fontWeight:"500"}}>active days</Text></Text></View><View style={{backgroundColor:colors.surfaceRaised,borderRadius:9,paddingVertical:8,paddingHorizontal:12}}><Text style={{color:colors.gold,fontSize:15,fontWeight:"800"}}>{monthActivities} <Text style={{color:colors.secondary,fontSize:11,fontWeight:"500"}}>records</Text></Text></View></View>
   <View style={{flexDirection:"row"}}>{["M","T","W","T","F","S","S"].map((d,i)=><Text key={i} style={{width:"14.2857%",textAlign:"center",color:colors.muted,fontSize:11}}>{d}</Text>)}</View>
   <View style={{flexDirection:"row",flexWrap:"wrap",rowGap:7}}>{Array.from({length:first},(_,i)=><View key={"blank"+i} style={{width:"14.2857%"}}/>)}{monthDays.map(date=>{const count=entriesFor(date).length,selected=selectedDay===date;return <TouchableOpacity key={date} accessibilityRole="button" accessibilityLabel={date+": "+count+" records"} onPress={()=>setSelectedDay(date)} style={{width:"14.2857%",alignItems:"center",gap:3,paddingVertical:2}}><View style={{width:36,height:36,borderRadius:11,alignItems:"center",justifyContent:"center",borderWidth:selected?1.5:date===today?1:0,borderColor:selected?colors.gold:colors.secondary,backgroundColor:selected?colors.gold:count?colors.surfaceRaised:"transparent"}}><Text style={{color:selected?colors.background:count?colors.gold:colors.secondary,fontSize:13,fontWeight:count?"800":"500"}}>{Number(date.slice(-2))}</Text></View><View style={{width:4,height:4,borderRadius:2,backgroundColor:count?colors.gold:"transparent"}}/></TouchableOpacity>})}</View>
   <View style={{borderTopWidth:1,borderTopColor:colors.border,paddingTop:13,gap:9}}><Text style={{color:colors.text,fontSize:15,fontWeight:"700"}}>{new Date(selectedDay+"T12:00:00").toLocaleDateString("en-US",{weekday:"long",day:"numeric",month:"long"})}</Text>{selectedEntries.length?selectedEntries.map(e=><View key={e.id} style={{flexDirection:"row",gap:10,alignItems:"center",paddingVertical:5}}><Ionicons name="checkmark-circle" color={colors.gold} size={19}/><View style={{flex:1}}><Text style={{color:colors.text,fontSize:14}}>{e.title}</Text><Text style={{color:colors.muted,fontSize:12,marginTop:2}}>{e.source}</Text></View>{e.id.startsWith("activity:")&&<TouchableOpacity accessibilityRole="button" accessibilityLabel={"Remove "+e.title} onPress={()=>removeActivity(e.id.slice(9))} style={{padding:8}}><Ionicons name="close" size={17} color={colors.muted}/></TouchableOpacity>}</View>):<Text style={{color:colors.muted,fontSize:13}}>Nothing recorded for this day yet.</Text>}
   {selectedDay<=today&&<TouchableOpacity accessibilityRole="button" onPress={()=>setActivityPicker(v=>!v)} style={{marginTop:7,backgroundColor:colors.gold,borderRadius:11,padding:13,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8}}><Ionicons name={activityPicker?"close":"add"} color={colors.background} size={19}/><Text style={{color:colors.background,fontWeight:"800",fontSize:12}}>{activityPicker?"CLOSE":"ADD AN ACTIVITY"}</Text></TouchableOpacity>}
   {activityPicker&&selectedDay<=today&&<View style={{gap:11,marginTop:5}}><Text style={{color:colors.secondary,fontSize:13}}>What did you do?</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{[...ideas,"Other"].map(idea=><TouchableOpacity key={idea} accessibilityRole="button" onPress={()=>setActivityTitle(idea)} style={{borderWidth:1,borderColor:activityTitle===idea?colors.gold:colors.border,borderRadius:10,paddingHorizontal:11,paddingVertical:10,backgroundColor:activityTitle===idea?colors.surfaceRaised:colors.background}}><Text style={{color:activityTitle===idea?colors.gold:colors.text,fontSize:12}}>{idea}</Text></TouchableOpacity>)}</View>{activityTitle==="Other"&&<TextInput accessibilityLabel="Your activity" placeholder="Name your experience" placeholderTextColor={colors.muted} maxLength={55} value={customActivity} onChangeText={setCustomActivity} style={{borderWidth:1,borderColor:colors.border,borderRadius:10,padding:12,color:colors.text}}/>}<TouchableOpacity accessibilityRole="button" disabled={!activityTitle||(activityTitle==="Other"&&!customActivity.trim())||savingActivity||daily.loading||!!daily.error} onPress={()=>void recordActivity()} style={{padding:13,borderRadius:10,backgroundColor:colors.gold,alignItems:"center",opacity:!activityTitle||savingActivity||daily.loading||!!daily.error?0.45:1}}><Text style={{color:colors.background,fontWeight:"800"}}>{savingActivity?"SAVING…":"SAVE TO THIS DAY"}</Text></TouchableOpacity>{!!daily.error&&<Text style={{color:colors.danger,fontSize:12}}>{daily.error}</Text>}</View>}
   </View>
  </View>
  <View style={{...card,marginTop:19,borderColor:"rgba(215,184,119,.4)",gap:12}}>
   <Text style={{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.6}}>YOUR DIRECTION</Text>
   <View style={{flexDirection:"row",alignItems:"baseline",gap:8}}><Text style={{color:colors.text,fontSize:35,fontWeight:"700"}}>{complete}<Text style={{fontSize:19,color:colors.secondary}}> / {goals.length}</Text></Text><Text style={{color:colors.secondary,fontSize:13}}>goals completed</Text></View>
   <View style={{height:5,backgroundColor:colors.surfaceRaised,borderRadius:4,overflow:"hidden"}}><View style={{width:(goals.length?Math.round(100*complete/goals.length):0)+"%",height:5,backgroundColor:colors.gold}}/></View>
   <Text style={{color:colors.muted,fontSize:12,lineHeight:18}}>{goals.length?"Keep moving toward what matters.":"Start with one goal worth working toward."}</Text>
  </View>
  <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:27,marginBottom:12}}>
   <View><Text style={{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.4}}>LONG-TERM DIRECTION</Text><Text style={{color:colors.text,fontSize:22,fontWeight:"700",marginTop:5}}>My goals</Text></View>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Add a goal" onPress={()=>setAdding(v=>!v)} style={{width:43,height:43,borderRadius:12,backgroundColor:colors.gold,alignItems:"center",justifyContent:"center"}}><Ionicons name={adding?"close":"add"} color={colors.background} size={24}/></TouchableOpacity>
  </View>
  {adding&&<View style={{...card,gap:12,marginBottom:12}}><TextInput accessibilityLabel="New goal" placeholder="What do you want to achieve?" placeholderTextColor={colors.muted} value={newGoal} onChangeText={setNewGoal} maxLength={90} autoFocus style={{borderWidth:1,borderColor:colors.border,borderRadius:11,padding:14,color:colors.text,fontSize:15}}/><TouchableOpacity disabled={!newGoal.trim()||!ready} onPress={add} style={{backgroundColor:colors.gold,padding:14,borderRadius:11,alignItems:"center",opacity:newGoal.trim()?1:.45}}><Text style={{color:colors.background,fontWeight:"800"}}>SAVE GOAL</Text></TouchableOpacity></View>}
  {!goals.length&&!adding&&<View style={{...card,gap:7}}><Text style={{color:colors.text,fontSize:16,fontWeight:"600"}}>Give your next chapter a direction.</Text><Text style={{color:colors.secondary,fontSize:13,lineHeight:20}}>Add a goal, then build the habits that support it.</Text></View>}
  {goals.map(g=><View key={g.id} style={{...card,marginBottom:9,flexDirection:"row",alignItems:"center",gap:12}}>
   <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:g.done}} accessibilityLabel={g.title} onPress={()=>void persist(goals.map(x=>x.id===g.id?{...x,done:!x.done}:x))} style={{width:30,height:30,borderRadius:9,borderWidth:1,borderColor:colors.gold,backgroundColor:g.done?colors.gold:colors.surfaceRaised,alignItems:"center",justifyContent:"center"}}>{g.done&&<Ionicons name="checkmark" size={19} color={colors.background}/>}</TouchableOpacity>
   <Text style={{flex:1,color:g.done?colors.muted:colors.text,fontSize:15,lineHeight:21,textDecorationLine:g.done?"line-through":"none"}}>{g.title}</Text>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={"Remove "+g.title} onPress={()=>Alert.alert("Remove goal?","This will remove the goal from this device.",[{text:"Cancel",style:"cancel"},{text:"Remove",style:"destructive",onPress:()=>void persist(goals.filter(x=>x.id!==g.id))}])} style={{padding:7}}><Ionicons name="trash-outline" size={17} color={colors.muted}/></TouchableOpacity>
  </View>)}
  {!!error&&<Text style={{color:colors.danger,marginTop:9}}>{error}</Text>}
  <WeeklyHabits/>
  <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/(tabs)/tracking")} style={{...card,marginTop:24,flexDirection:"row",alignItems:"center",gap:12}}><Ionicons name="analytics-outline" color={colors.gold} size={23}/><View style={{flex:1}}><Text style={{color:colors.text,fontWeight:"700",fontSize:15}}>Activity & gym progress</Text><Text style={{color:colors.secondary,fontSize:12,marginTop:5}}>View your recorded activity in Progress</Text></View><Ionicons name="chevron-forward" color={colors.gold} size={18}/></TouchableOpacity>
  <Text style={{color:colors.muted,fontSize:11,marginTop:18,textAlign:"center"}}>Your goals and weekly habits stay on this device. Saved activities also appear in Progress.</Text>
 </ScrollView>;
}
