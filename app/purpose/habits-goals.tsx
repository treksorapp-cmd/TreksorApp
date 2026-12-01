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

type Goal={id:string;title:string;done:boolean;createdAt:string};
const card={backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1 as const,borderRadius:17,padding:17};
export default function HabitsGoals(){
 const insets=useSafeAreaInsets(),userId=useAuthStore(s=>s.user?.id);
 const key=userId?"treksor.purpose.goals.v1."+userId:null;
 const [goals,setGoals]=useState<Goal[]>([]),[newGoal,setNewGoal]=useState(""),[adding,setAdding]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState("");
 useFocusEffect(useCallback(()=>{let active=true;setReady(false);setGoals([]);if(!key){setReady(true);return()=>{active=false}};void AsyncStorage.getItem(key).then(raw=>{if(!active)return;const parsed=raw?JSON.parse(raw):[];setGoals(Array.isArray(parsed)?parsed.filter(x=>x&&typeof x.id==="string"&&typeof x.title==="string").map(x=>({...x,done:!!x.done})):[])}).catch(()=>{if(active)setError("Unable to load goals.")}).finally(()=>{if(active)setReady(true)});return()=>{active=false}},[key]));
 const persist=async(next:Goal[])=>{if(!key)return;try{await AsyncStorage.setItem(key,JSON.stringify(next));setGoals(next);setError("")}catch{setError("Unable to save. Please try again.")}};
 const add=()=>{const title=newGoal.trim().slice(0,90);if(!title||!ready)return;void persist([{id:Date.now().toString(36)+Math.random().toString(36).slice(2),title,done:false,createdAt:new Date().toISOString()},...goals]);setNewGoal("");setAdding(false)};
 const complete=goals.filter(g=>g.done).length;
 return <ScrollView keyboardShouldPersistTaps="handled" style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingHorizontal:20,paddingTop:insets.top+layout.pageTop,paddingBottom:insets.bottom+55}}>
  <BodyPageHeading title="Habits & goals" trail="PURPOSE" subtitle="Small actions. Meaningful direction." style={{paddingHorizontal:0}}/>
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
  <Text style={{color:colors.muted,fontSize:11,marginTop:18,textAlign:"center"}}>Your goals and habits are private on this device.</Text>
 </ScrollView>;
}
