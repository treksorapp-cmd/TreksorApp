import React,{useCallback,useEffect,useState} from "react";
import {preloadMeditationAudio} from "@/lib/balance/audio";
import {mediations} from "@/mock/mediation";
import {ScrollView,Text,TouchableOpacity,View,StyleSheet,Modal,Alert,ImageBackground} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import Ionicons from '@/components/ui/BrandIcon';
import {LinearGradient} from "expo-linear-gradient";
import PillarMenuScreen from "@/components/PillarMenuScreen";
import PillarUpdates from "@/components/PillarUpdates";
import { colors, surface, type, navyOverlay } from "@/theme/architect";
import {useAuthStore} from "@/store/auth-store";
import {BalanceData,practices,practiceStats,readBalance,updateBalance} from "@/lib/balance/practice";

const tabs=["Today","Practices","Sleep","My Balance"] as const;

export default function Balance(){
 const owner=useAuthStore(s=>s.user?.id),insets=useSafeAreaInsets();
 const [tab,setTab]=useState<typeof tabs[number]>("Today");
 const [data,setData]=useState<{owner:string;value:BalanceData}|null>(null);
 const [settings,setSettings]=useState(false),[error,setError]=useState("");
 const load=useCallback(async()=>{if(!owner)return;try{const value=await readBalance(owner);if(useAuthStore.getState().user?.id===owner)setData({owner,value})}catch{setError("Your practice history could not be loaded. Please reopen Balance.")}},[owner]);
 useFocusEffect(useCallback(()=>{void load()},[load]));
 useEffect(()=>{if(tab==="Practices"){const items=["beginner","intermediate","advanced"];for(const id of items){const media=mediations.find(item=>item.id===id);if(media)preloadMeditationAudio(id,media.audioUrl)}}},[tab]);
 const own=data?.owner===owner?data.value:null,stats=own?practiceStats(own):null;
 async function change(patch:Partial<BalanceData>){if(!owner||!own)return;try{const value=await updateBalance(owner,d=>({...d,...patch}));if(useAuthStore.getState().user?.id===owner)setData({owner,value})}catch{Alert.alert("Unable to save","Please try again.")}}
 const recommended=practices.find(p=>p.goal===own?.goal)||practices[0];
 const visible=tab==="Practices"?[]:tab==="Sleep"?[]:tab==="My Balance"?practices.filter(p=>own?.favorites.includes(p.id)):[];
 const summary=(tab==="Today"||tab==="My Balance")&&<View style={s.card}>
  <View style={s.between}><Text style={type.card}>Consistency, without pressure.</Text><TouchableOpacity accessibilityLabel="Edit your practice goal" onPress={()=>setSettings(true)} style={{padding:10}}><Ionicons name="options-outline" color={colors.gold} size={22}/></TouchableOpacity></View>
  <View style={s.between}>{[[stats?.streak??0,"Day streak"],[`${stats?.weekDays??0}/${own?.weeklyDays??3}`,"Days · last 7"],[stats?.sessions??0,"Sessions saved"]].map(([value,label])=><View key={label} style={{flex:1}}><Text style={s.value}>{value}</Text><Text style={type.caption}>{label}</Text></View>)}</View>
  <View style={{flexDirection:"row",gap:7,marginVertical:14}}>{stats?.week.map(day=><View key={day.date} accessibilityLabel={`${day.date}: ${day.done?"practice recorded":"no practice recorded"}`} style={{flex:1,height:7,borderRadius:5,backgroundColor:day.done?colors.gold:colors.border}}/>)}</View>
  <Text style={type.caption}>{(stats?.weekDays??0)>=(own?.weeklyDays??3)?"Your weekly intention is met. Make room for rest, too.":"A missed day does not erase what you have built. A streak includes yesterday while today is still open."}</Text>
  <Text style={type.caption}>Saved guided meditations are included in your sessions and streak.</Text>
 </View>;
 return <PillarMenuScreen title="Balance" trail="STILLNESS & PRESENCE" subtitle="Find your center. Build lasting calm." compactHeader>
  <PillarUpdates pillar="Balance"/>
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop:8,marginBottom:8}} contentContainerStyle={{paddingHorizontal:0,gap:8}}>{tabs.map(item=><TouchableOpacity key={item} onPress={()=>setTab(item)} accessibilityRole="tab" accessibilityState={{selected:tab===item}} style={[s.tab,tab===item&&s.selected]}><Text style={{color:tab===item?colors.gold:colors.secondary,fontWeight:"600",fontSize:13}}>{item}</Text></TouchableOpacity>)}</ScrollView>
  <View style={{gap:16}}>{!!error&&<Text style={{color:colors.danger}}>{error}</Text>}
   {tab==="Today"&&<LinearGradient colors={[colors.surfaceRaised,colors.surface]} style={s.hero}><Text style={type.eyebrow}>YOUR NEXT QUIET MOMENT</Text><Text style={[type.page,{marginTop:12}]}>{recommended.title}</Text><Text style={[type.body,{marginTop:10}]}>{recommended.description}</Text><TouchableOpacity accessibilityRole="button" onPress={()=>router.push({pathname:"/spiritual/practice",params:{id:recommended.id}})} style={s.button}><Text style={s.buttonText}>BEGIN · {recommended.minutes} MIN</Text><Ionicons name="play" color="#17120B" size={18}/></TouchableOpacity><TouchableOpacity onPress={()=>setSettings(true)} style={s.textButton}><Text style={s.link}>Your intention: {own?.goal||"Begin"} · Edit routine</Text></TouchableOpacity></LinearGradient>}
   {summary}
   {tab==="Sleep"&&<View style={{gap:14}}>
    <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/spiritual/sleep")} style={[s.card,{minHeight:185,padding:23,justifyContent:"space-between",borderColor:"#59533F"}]}>
      <View style={s.between}><Ionicons name="moon-outline" size={29} color={colors.gold}/><Text style={[type.eyebrow,{color:colors.gold}]}>REST & RECOVERY</Text><Ionicons name="chevron-forward" size={21} color={colors.gold}/></View>
      <View style={{gap:8}}><Text style={type.section}>Sleep journal</Text><Text style={type.body}>See your weekly sleep pattern, average hours and nights recorded from your smartwatch.</Text><Text style={type.caption}>Plus a simple daily check-in on how rested you feel.</Text></View>
    </TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/spiritual/wake")} style={[s.card,{minHeight:185,padding:23,justifyContent:"space-between"}]}>
      <View style={s.between}><Ionicons name="sunny-outline" size={29} color={colors.gold}/><Text style={[type.eyebrow,{color:colors.gold}]}>MORNING ROUTINE</Text><Ionicons name="chevron-forward" size={21} color={colors.gold}/></View>
      <View style={{gap:8}}><Text style={type.section}>Wake gently</Text><Text style={type.body}>Set your wake-up time and choose from 15 softer alarm tones.</Text><Text style={type.caption}>Start the day with a gradual, calmer wake-up.</Text></View>
    </TouchableOpacity>
   </View>}
   {tab==="My Balance"&&<View style={s.card}><Text style={type.section}>Meditation history</Text><Text style={type.caption}>{(own?.sessions||[]).filter(item=>["beginner","intermediate","advanced"].includes(item.practiceId)).length} guided sessions saved</Text>{(own?.sessions||[]).filter(item=>["beginner","intermediate","advanced"].includes(item.practiceId)).slice(-5).reverse().map(item=><View key={item.id} style={s.between}><Text style={type.body}>{item.practiceId.charAt(0).toUpperCase()+item.practiceId.slice(1)}</Text><Text style={type.caption}>{new Date(item.completedAt).toLocaleDateString()}</Text></View>)}</View>}
   {visible.map(practice=><View key={practice.id} style={s.card}><View style={s.between}><View style={{flex:1}}><Text style={type.eyebrow}>{practice.kind.toUpperCase()} · {practice.minutes} MIN</Text><Text style={[type.card,{marginTop:7}]}>{practice.title}</Text></View><TouchableOpacity accessibilityLabel={`${own?.favorites.includes(practice.id)?"Remove":"Save"} ${practice.title}`} onPress={()=>void change({favorites:own?.favorites.includes(practice.id)?own.favorites.filter(id=>id!==practice.id):[...(own?.favorites||[]),practice.id]})} style={{padding:12}}><Ionicons name={own?.favorites.includes(practice.id)?"bookmark":"bookmark-outline"} color={colors.gold} size={22}/></TouchableOpacity></View><Text style={type.body}>{practice.description}</Text><TouchableOpacity accessibilityRole="button" onPress={()=>router.push({pathname:"/spiritual/practice",params:{id:practice.id}})} style={s.textButton}><Text style={s.link}>Start practice</Text></TouchableOpacity></View>)}
   {tab==="My Balance"&&!visible.length&&<Text style={type.body}>Tap a bookmark on any practice to keep it here.</Text>}
   {tab==="Practices"&&<View style={{gap:10}}>
    <View style={{gap:6,marginBottom:4}}><Text style={type.section}>Guided meditation</Text><Text style={[type.caption,{lineHeight:21}]}>Three levels. One moment for yourself.</Text></View>
    {(["beginner","intermediate","advanced"] as const).map((id,index)=><TouchableOpacity key={id} accessibilityRole="button" accessibilityLabel={`Open ${id} meditation`} onPress={()=>router.push(`/spiritual/mediation/${id}`)} activeOpacity={0.86} style={[s.card,{minHeight:0,padding:0,overflow:"hidden",borderColor:index===0?colors.gold:colors.border,justifyContent:"space-between"}]}>
      <ImageBackground source={id==="beginner"?require("@/assets/images/meditation-beginner.png"):id==="intermediate"?require("@/assets/images/meditation-intermediate.png"):require("@/assets/images/meditation-advanced.png")} resizeMode="cover" imageStyle={{opacity:0.85}} style={{height:56,width:"100%",overflow:"hidden"}}><LinearGradient colors={["rgba(3,8,16,0.05)","rgba(3,8,16,0.58)"]} style={{flex:1}}/></ImageBackground>
      <View style={{paddingHorizontal:20,paddingTop:11,paddingBottom:13,gap:2}}>
      <View style={s.between}><Text style={[type.eyebrow,{color:colors.gold,letterSpacing:1.5}]}>LEVEL 0{index+1} · GUIDED MEDITATION</Text></View>
      <View style={[s.between,{alignItems:"center",marginTop:7}]}>
       <View style={{flex:1,gap:8}}><Text style={[type.section,{fontSize:21,lineHeight:25}]}>{id.charAt(0).toUpperCase()+id.slice(1)}</Text><Text style={[type.caption,{lineHeight:17}]}>{index===0?"Find your starting point.":index===1?"Go deeper into stillness.":"Make space for deeper focus."}</Text></View>
       <View style={{width:40,height:40,borderRadius:20,borderWidth:1,borderColor:colors.gold,alignItems:"center",justifyContent:"center",backgroundColor:colors.goldSoft}}><Ionicons name="play" color={colors.gold} size={20}/></View>
      </View>
      </View>
    </TouchableOpacity>)}
   </View>}
   {tab==="My Balance"&&<View style={s.card}><Text style={type.section}>A path worth returning to.</Text>{[[1,"First quiet moment"],[7,"Seven practices"],[30,"Thirty moments of presence"]].map(([count,label])=><View key={label} style={s.between}><Text style={type.body}>{label}</Text><Text style={s.link}>{(stats?.sessions??0)>=Number(count)?"Reached":`${Math.min(stats?.sessions??0,Number(count))}/${count}`}</Text></View>)}<Text style={type.caption}>Milestones count saved sessions, not a promise about wellbeing.</Text></View>}
  </View>
  <Modal visible={settings} transparent animationType="slide" onRequestClose={()=>setSettings(false)}><View style={{flex:1,justifyContent:"flex-end",backgroundColor:navyOverlay(0.6),paddingTop:70}}><ScrollView style={{maxHeight:"90%",backgroundColor:colors.surface,borderTopLeftRadius:24,borderTopRightRadius:24}} contentContainerStyle={{padding:24,paddingBottom:insets.bottom+25,gap:17}}><View style={s.between}><Text style={type.section}>Make it your routine.</Text><TouchableOpacity onPress={()=>setSettings(false)} style={{padding:12}}><Ionicons name="close" color={colors.text} size={24}/></TouchableOpacity></View><Text style={type.body}>What would you like to make room for?</Text><View style={s.wrap}>{(["Begin","Unwind","Focus","Sleep"] as const).map(goal=><TouchableOpacity key={goal} onPress={()=>void change({goal})} style={[s.tab,own?.goal===goal&&s.selected]}><Text style={s.link}>{goal}</Text></TouchableOpacity>)}</View><Text style={type.body}>Practice days in a rolling week</Text><View style={s.wrap}>{[2,3,5,7].map(weeklyDays=><TouchableOpacity key={weeklyDays} onPress={()=>void change({weeklyDays})} style={[s.tab,own?.weeklyDays===weeklyDays&&s.selected]}><Text style={s.link}>{weeklyDays} days</Text></TouchableOpacity>)}</View><Text style={type.body}>Your preferred moment</Text><View style={s.wrap}>{["Morning","Afternoon","Evening"].map(preferredTime=><TouchableOpacity key={preferredTime} onPress={()=>void change({preferredTime})} style={[s.tab,own?.preferredTime===preferredTime&&s.selected]}><Text style={s.link}>{preferredTime}</Text></TouchableOpacity>)}</View><Text style={type.caption}>Saved on this device. No notifications are scheduled. Session totals sync with your private Progress page; morning ratings stay private on your phone.</Text><TouchableOpacity onPress={()=>setSettings(false)} style={s.button}><Text style={s.buttonText}>DONE</Text></TouchableOpacity></ScrollView></View></Modal>
 </PillarMenuScreen>;
}

const s=StyleSheet.create({card:{...surface.card,gap:12},hero:{...surface.card,padding:24,borderColor:"#5C563F"},tab:{minHeight:44,padding:12,borderRadius:14,borderWidth:1,borderColor:colors.border,justifyContent:"center"},selected:{backgroundColor:colors.goldSoft,borderColor:colors.gold},button:{minHeight:50,padding:16,marginTop:15,borderRadius:14,backgroundColor:colors.gold,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},buttonText:{fontWeight:"800",fontSize:14,color:"#17120B"},textButton:{minHeight:44,justifyContent:"center"},link:{color:colors.gold,fontSize:13,fontWeight:"600",lineHeight:18},between:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:12},wrap:{flexDirection:"row",flexWrap:"wrap",gap:8},value:{...type.section,fontSize:27,marginTop:12}});
