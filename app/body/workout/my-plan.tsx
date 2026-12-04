import {buildTrainingWeek,prescribeExercise,catalogueGaps,trainingGuidance,trainingProfile} from "@/lib/training-program";
import {cachedGymCatalogue,getGymCatalogue} from "@/lib/gym-catalogue";
import BodyPageHeading from "@/components/BodyPageHeading";
import Button from "@/components/ui/Button";
import { GymExercise } from "@/lib/gym-library";
import { useWorkoutStore } from "@/store/workout-store";
import { colors, navyOverlay, layout } from "@/theme/architect";
import Ionicons from '@/components/ui/BrandIcon';
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { cachedExercisePhoto, preloadExercisePhoto } from "@/lib/exercise-photo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, Text, TextInput, TouchableOpacity, View, Modal, FlatList, ActivityIndicator } from "react-native";

const GOLD = "#D7B877";
const GLASS = "rgba(11,16,23,0.94)";
function weekKey(){const date=new Date();date.setDate(date.getDate()-(date.getDay()+6)%7);date.setHours(0,0,0,0);return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-")}

function MuscleThumbnail({exercise}:{exercise:GymExercise}){
  const id=exercise.serverId||exercise.id;
  const [url,setUrl]=useState<string|null>(()=>cachedExercisePhoto(id));
  const [failed,setFailed]=useState(false);
  useEffect(()=>{let alive=true;const cached=cachedExercisePhoto(id);setUrl(cached);setFailed(false);if(!cached)void preloadExercisePhoto(id).then(value=>{if(alive)setUrl(value)}).catch(()=>{if(alive)setFailed(true)});return()=>{alive=false}},[id]);
  return <View style={{width:76,height:76,borderRadius:11,overflow:"hidden",backgroundColor:colors.background,alignItems:"center",justifyContent:"center"}}>
    {url&&!failed?<Image source={{uri:url}} style={{width:76,height:76}} contentFit="contain" cachePolicy="disk" onError={()=>setFailed(true)}/>:failed?<Ionicons name="body-outline" size={28} color={GOLD}/>:<ActivityIndicator color={GOLD}/>}
  </View>;
}
function RoutinePicker({name,available,picks,onToggle,onRestore,onClose}:{name:string;available:GymExercise[];picks:GymExercise[];onToggle:(exercise:GymExercise)=>void;onRestore:()=>void;onClose:()=>void}){
  const insets=useSafeAreaInsets();
  const [query,setQuery]=useState(""),[group,setGroup]=useState("All");
  const groups=useMemo(()=>["All",...Array.from(new Set(available.map(e=>e.muscle_group))).sort()],[available]);
  const selected=new Set(picks.map(e=>e.id));
  const visible=available.filter(e=>(group==="All"||e.muscle_group===group)&&[e.name,e.muscle_group,e.equipment||""].some(value=>value.toLowerCase().includes(query.trim().toLowerCase()))).sort((a,b)=>Number(selected.has(b.id))-Number(selected.has(a.id))||a.name.localeCompare(b.name));
  return <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
    <View style={{flex:1,backgroundColor:colors.background,paddingTop:insets.top+12,paddingBottom:insets.bottom+10,paddingHorizontal:20}}>
      <View style={{flexDirection:"row",alignItems:"center",gap:12,marginBottom:15}}><View style={{flex:1}}><Text style={{color:GOLD,fontSize:12,fontWeight:"800",letterSpacing:1.5}}>CUSTOMIZE ROUTINE</Text><Text style={{color:colors.text,fontSize:25,fontWeight:"800",marginTop:4}}>{name}</Text></View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Close customization" onPress={onClose} style={{padding:10}}><Ionicons name="close" size={25} color={GOLD}/></TouchableOpacity></View>
      <View style={{flexDirection:"row",alignItems:"center",gap:9,paddingHorizontal:13,minHeight:48,borderRadius:12,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface}}><Ionicons name="search-outline" size={20} color={GOLD}/><TextInput accessibilityLabel="Search exercises or muscles" value={query} onChangeText={setQuery} placeholder="Search exercises or muscles" placeholderTextColor={colors.secondary} style={{flex:1,color:colors.text,fontSize:14,minHeight:48}} autoCorrect={false}/>{!!query&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear search" onPress={()=>setQuery("")}><Ionicons name="close-circle" size={19} color={colors.secondary}/></TouchableOpacity>}</View>
      <View style={{marginVertical:12}}><ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:7}}>{groups.map(value=><TouchableOpacity key={value} accessibilityRole="button" accessibilityState={{selected:group===value}} onPress={()=>setGroup(value)} style={{paddingHorizontal:13,paddingVertical:10,borderRadius:10,backgroundColor:group===value?GOLD:colors.surface,borderWidth:1,borderColor:group===value?GOLD:colors.border}}><Text style={{color:group===value?"#17140F":colors.text,fontSize:14,fontWeight:"700"}}>{value}</Text></TouchableOpacity>)}</ScrollView></View>
      <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:10}}><Text style={{color:colors.secondary,fontSize:14}}>{visible.length} exercises</Text><Text style={{color:GOLD,fontSize:14,fontWeight:"800"}}>{picks.length}/8 selected</Text></View>
      <FlatList data={visible} keyExtractor={e=>e.id} keyboardShouldPersistTaps="handled" initialNumToRender={6} maxToRenderPerBatch={5} windowSize={5} showsVerticalScrollIndicator={false} ListEmptyComponent={<Text style={{color:colors.secondary,paddingVertical:24,textAlign:"center"}}>No exercises match your search.</Text>} renderItem={({item})=>{const checked=selected.has(item.id);return <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked}} accessibilityLabel={item.name+", "+item.muscle_group} onPress={()=>onToggle(item)} activeOpacity={.85} style={{flexDirection:"row",alignItems:"center",gap:12,padding:10,marginBottom:9,borderRadius:14,borderWidth:1,borderColor:checked?GOLD:colors.border,backgroundColor:checked?"rgba(215,184,119,.09)":colors.surface}}><MuscleThumbnail exercise={item}/><View style={{flex:1,minWidth:0,gap:5}}><Text style={{color:colors.text,fontSize:15,fontWeight:"700"}}>{item.name}</Text><Text style={{color:GOLD,fontSize:14,fontWeight:"600"}}>{item.muscle_group}</Text>{!!item.equipment&&<Text style={{color:colors.secondary,fontSize:13}}>{item.equipment}</Text>}</View><Ionicons name={checked?"checkmark-circle":"add-circle-outline"} size={25} color={checked?GOLD:colors.secondary}/></TouchableOpacity>}}/>
      <TouchableOpacity accessibilityRole="button" onPress={onRestore} style={{padding:12,alignItems:"center"}}><Text style={{color:GOLD,fontSize:14,fontWeight:"700"}}>RESTORE SUGGESTED EXERCISES</Text></TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={onClose} style={{minHeight:50,borderRadius:12,backgroundColor:GOLD,alignItems:"center",justifyContent:"center"}}><Text style={{color:"#17140F",fontSize:14,fontWeight:"900"}}>DONE · {picks.length} SELECTED</Text></TouchableOpacity>
    </View>
  </Modal>;
}

export default function MyPlan(){
  const insets=useSafeAreaInsets();
  const plan=useWorkoutStore(s=>s.trainingPlan),checkIns=useWorkoutStore(s=>s.checkIns)||{},active=useWorkoutStore(s=>s.activeGymWorkout),start=useWorkoutStore(s=>s.startGymWorkout),discard=useWorkoutStore(s=>s.discardGymWorkout);
  const overrides=useWorkoutStore(s=>s.exerciseOverrides)||{},setDayExercises=useWorkoutStore(s=>s.setDayExercises);
  const [exerciseList,setExerciseList]=useState<GymExercise[]>(cachedGymCatalogue);
  const [openDay,setOpenDay]=useState(-1),[editDay,setEditDay]=useState<number|null>(null),[libraryError,setLibraryError]=useState(false);
  useEffect(()=>{let mounted=true;getGymCatalogue().then(items=>{if(mounted)setExerciseList(items)}).catch(()=>{if(mounted)setLibraryError(true)});return()=>{mounted=false}},[]);
  useFocusEffect(useCallback(()=>{setOpenDay(-1);setEditDay(null)},[]));
  const programme=useMemo(()=>plan?buildTrainingWeek(exerciseList,plan):[],[plan,exerciseList]);
  const dayNames=programme.map(day=>day.name);
  const completedSessions=useWorkoutStore(s=>s.completedGymSessions);
  const gymSets=useWorkoutStore(s=>s.gymSets);
  const currentWeek=weekKey();
  const weekStart=new Date(currentWeek+"T00:00:00");
  const weekEnd=new Date(weekStart);weekEnd.setDate(weekEnd.getDate()+7);
  const completedThisWeek=(completedSessions||[]).filter(session=>{const date=Date.parse(session.date);return date>=weekStart.getTime()&&date<weekEnd.getTime()});
  const done=(checkIns[currentWeek]||[]).length;
  const completion=plan?Math.min(1,Math.max(0,done/Math.max(1,plan.days))):0;
  function startDay(day:number,name:string,items:GymExercise[]){
    if(!items.length){Alert.alert("Your routine is empty","Choose at least one exercise before starting this session.");return}
    if(active){
      if(active.day===day+1){router.push("/body/workout/session");return}
      Alert.alert("Workout in progress","You already have a session in progress.",[
        {text:"Resume session",onPress:()=>router.push("/body/workout/session")},
        {text:"Start this day",style:"destructive",onPress:()=>{discard();const id=start(day+1,name,items.map(x=>x.id),Object.fromEntries(items.map(e=>[e.id,{sets:e.sets,reps:e.reps,rest_seconds:e.rest_seconds}])));if(id)router.push("/body/workout/session")}},
        {text:"Cancel",style:"cancel"},
      ]);return;
    }
    start(day+1,name,items.map(x=>x.id),Object.fromEntries(items.map(e=>[e.id,{sets:e.sets,reps:e.reps,rest_seconds:e.rest_seconds}])));router.push("/body/workout/session");
  }
  return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{padding:20,paddingTop:insets.top + layout.pageTop,paddingBottom:insets.bottom+100}}>
    <BodyPageHeading trail="BODY / GYM" title="My plan" style={{marginHorizontal:-20}} />

    <View style={{flexDirection:"row",alignItems:"stretch",gap:10,marginTop:15}}>
{plan?<TouchableOpacity accessibilityRole="button" accessibilityLabel="View gym progress" activeOpacity={.85} onPress={()=>router.push("/body/workout/progress")} style={{flex:1,flexBasis:0,minWidth:0,minHeight:164,borderRadius:18,overflow:"hidden",borderWidth:1,borderColor:"rgba(215,184,119,.34)",backgroundColor:colors.surface}}>
        <LinearGradient colors={["rgba(215,184,119,.15)","rgba(11,16,23,.1)",colors.background]} locations={[0,.48,1]} style={{flex:1,padding:14,justifyContent:"space-between",gap:7}}>
          <View style={{flexDirection:"row",alignItems:"center",gap:4}}><Text style={{flex:1,color:GOLD,fontSize:12,fontWeight:"800",letterSpacing:.7}}>WEEKLY PROGRESS</Text><Ionicons name="chevron-forward" size={16} color={GOLD}/></View>
          <View><Text style={{color:GOLD,fontSize:30,lineHeight:34,fontWeight:"800"}}>{done}<Text style={{color:colors.secondary,fontSize:16,fontWeight:"600"}}> / {plan.days}</Text></Text><Text style={{color:colors.text,fontSize:14,fontWeight:"600"}}>Sessions this week</Text></View>
          <View style={{height:5,borderRadius:3,overflow:"hidden",backgroundColor:"rgba(255,255,255,.10)"}}><View style={{height:5,width:`${completion*100}%`,backgroundColor:GOLD,borderRadius:3}}/></View>
          <Text style={{color:colors.secondary,fontSize:13,lineHeight:17}}>{plan.location}{plan.goal?` · ${plan.goal}`:""}</Text>
        </LinearGradient>
      </TouchableOpacity>:<TouchableOpacity accessibilityRole="button" accessibilityLabel="Build your training plan" onPress={()=>router.push("/body/workout/guide")} style={{flex:1,flexBasis:0,minWidth:0,minHeight:164,borderRadius:18,borderWidth:1,borderColor:"rgba(215,184,119,.34)",backgroundColor:colors.surface,padding:14,justifyContent:"space-between",gap:10}}><Ionicons name="calendar-outline" size={23} color={GOLD}/><View><Text style={{color:colors.text,fontSize:18,lineHeight:22,fontWeight:"800"}}>Your training plan</Text><Text style={{color:colors.secondary,fontSize:13,lineHeight:17,marginTop:5}}>Build your routine</Text></View></TouchableOpacity>}
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open the complete exercise library" onPress={()=>router.push("/body/workout/library")} activeOpacity={.85} style={{flex:1,flexBasis:0,minWidth:0,minHeight:164,borderRadius:18,borderWidth:1,borderColor:colors.border,backgroundColor:GLASS,padding:14,justifyContent:"space-between",gap:10}}>
        <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><View style={{width:35,height:35,borderRadius:10,backgroundColor:"rgba(215,184,119,.12)",alignItems:"center",justifyContent:"center"}}><Ionicons name="barbell-outline" size={21} color={GOLD}/></View><Ionicons name="arrow-forward" size={17} color={GOLD}/></View>
        <View><Text style={{color:colors.text,fontSize:18,lineHeight:22,fontWeight:"800"}}>Exercise library</Text><Text style={{color:colors.secondary,fontSize:13,lineHeight:17,marginTop:5}}>Exercises, techniques & videos</Text></View>
      </TouchableOpacity>
    </View>
    {!plan?<View style={{paddingTop:24}}><Text style={{color:"#D5D1C9",lineHeight:21}}>Build a routine around your schedule, goal and experience.</Text><Button borderless iconName="options-outline" onPress={()=>router.push("/body/workout/guide")}>BUILD MY PLAN</Button></View>:<>

      {active&&<TouchableOpacity onPress={()=>router.push("/body/workout/session")} style={{marginTop:12,padding:16,borderRadius:16,borderWidth:1,borderColor:"rgba(215,184,119,0.5)",backgroundColor:"rgba(215,184,119,0.09)",flexDirection:"row",alignItems:"center",gap:10}}><Ionicons name="play-circle" size={23} color={GOLD}/><Text style={{color:GOLD,fontWeight:"800",flex:1}}>RESUME {active.dayName.toUpperCase()}</Text><Ionicons name="arrow-forward" size={18} color={GOLD}/></TouchableOpacity>}
      <View style={{flexDirection:"row",alignItems:"flex-end",justifyContent:"space-between",marginTop:25,marginBottom:13,gap:10}}><View><Text style={{color:GOLD,fontSize:12,fontWeight:"800",letterSpacing:1.6,marginBottom:5}}>THE PROGRAMME</Text><Text style={{color:colors.text,fontSize:23,lineHeight:28,fontWeight:"700"}}>Your routines</Text></View><Text style={{color:colors.secondary,fontSize:14,paddingBottom:3}}>{dayNames.length} sessions</Text></View>

      {dayNames.map((name,i)=>{
        const available=exerciseList.filter(e=>(e.location===plan.location||e.location==="Both")&&!!(e.video_path||e.videoUrl));
        const suggested=programme[i].exercises;
        const chosen=overrides[String(i+1)];
        const picks=chosen?chosen.map(id=>available.find(e=>e.id===id)).filter((e):e is GymExercise=>Boolean(e)).map(e=>prescribeExercise(e,plan)):suggested;
        const isOpen=openDay===i;
        const matchesRoutine=(session: NonNullable<typeof completedSessions>[number])=>{
          if(session.day!=null)return session.day===i+1&&(!session.dayName||session.dayName===name);
          const days=new Set((gymSets||[]).filter(set=>set.sessionId===session.id).map(set=>set.day));
          return days.size===1&&days.has(i+1);
        };
        const completed=completedThisWeek.some(matchesRoutine);
        const latest=(completedSessions||[]).filter(session=>matchesRoutine(session)&&Number.isFinite(Date.parse(session.date))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0];
        const lastDuration=latest&&Number.isFinite(latest.durationSeconds)&&latest.durationSeconds>=0?latest.durationSeconds:null;
        const lastLabel=lastDuration===null?"No record yet":lastDuration<60?"Last: "+Math.floor(lastDuration)+" sec":"Last: "+Math.floor(lastDuration/60)+" min";
        return <View key={name} style={{backgroundColor:colors.surface,borderRadius:17,marginBottom:10,overflow:"hidden",borderWidth:1,borderColor:isOpen||active?.day===i+1?"rgba(215,184,119,.48)":colors.border}}>
          <View style={{padding:14,gap:12}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Review day ${i+1}: ${name}${completed?", completed this week":""}`} accessibilityState={{expanded:isOpen}} onPress={()=>setOpenDay(isOpen?-1:i)} style={{flex:1,minWidth:0,flexDirection:"row",alignItems:"center",gap:9}}>
                <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:1.2}}>DAY {i+1}</Text><Text style={{color:colors.text,fontSize:18,lineHeight:23,fontWeight:"700",marginTop:4}}>{name}</Text>{completed&&<View style={{flexDirection:"row",alignItems:"center",gap:5,marginTop:6}}><Ionicons name="checkmark-circle" size={15} color={colors.success}/><Text style={{flexShrink:1,color:colors.success,fontSize:12,fontWeight:"700"}}>Completed this week</Text></View>}</View>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={active?.day===i+1?`Resume workout: ${name}`:`Start workout: ${name}`} activeOpacity={.85} onPress={()=>startDay(i,name,picks)} style={{minHeight:48,minWidth:111,borderRadius:12,backgroundColor:GOLD,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,paddingHorizontal:9,paddingVertical:8}}><Ionicons name="play" size={15} color="#17140F"/><Text style={{color:"#17140F",fontSize:14,lineHeight:18,fontWeight:"900",textAlign:"center"}}>{active?.day===i+1?"RESUME\nWORKOUT":"START\nWORKOUT"}</Text></TouchableOpacity>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={isOpen?"Collapse exercises":"Expand exercises"} accessibilityState={{expanded:isOpen}} onPress={()=>setOpenDay(isOpen?-1:i)} style={{flexDirection:"row",alignItems:"center",gap:9,minHeight:38,backgroundColor:colors.background,borderRadius:10,paddingHorizontal:10,paddingVertical:8}}>
              <View style={{flex:1,flexDirection:"row",alignItems:"center",gap:6,flexWrap:"wrap"}}><Ionicons name="time-outline" size={14} color={GOLD}/><Text style={{color:colors.secondary,fontSize:13}}>{lastLabel}</Text><Text style={{color:colors.secondary,fontSize:13}}>· {picks.length} exercises</Text></View>
              <Ionicons name={isOpen?"chevron-up":"chevron-down"} size={18} color={GOLD}/>
            </TouchableOpacity>
          </View>
          {isOpen&&<View style={{paddingHorizontal:13,paddingBottom:13}}>{programme[i].missing.length>0&&<Text style={{color:"#D7B877",paddingVertical:10}}>Missing exercises: {programme[i].missing.join(", ")}.</Text>}
            {picks.length?picks.map((exercise,index)=><View key={exercise.id} style={{flexDirection:"row",alignItems:"center",gap:11,paddingVertical:10,borderTopWidth:1,borderTopColor:colors.border}}><View style={{width:27,height:27,borderRadius:9,borderWidth:1,borderColor:"rgba(215,184,119,0.32)",alignItems:"center",justifyContent:"center"}}><Text style={{color:GOLD,fontSize:14,fontWeight:"700"}}>{index+1}</Text></View><View style={{flex:1}}><Text style={{color:"#F4F1EB",fontSize:14,fontWeight:"700"}}>{exercise.name}</Text><Text style={{color:colors.secondary,fontSize:14,marginTop:4}}>{exercise.sets} × {exercise.reps} {exercise.metric} · {exercise.rest_seconds}s rest</Text></View></View>):<Text style={{color:"#BBB3A5",paddingVertical:14}}>{libraryError?"Using your Treksor exercise library.":"No exercises match this day yet."}</Text>}
            <TouchableOpacity accessibilityRole="button" onPress={()=>setEditDay(i)} style={{flexDirection:"row",alignItems:"center",gap:10,padding:13,marginTop:10,borderRadius:12,borderWidth:1,borderColor:"rgba(215,184,119,.36)",backgroundColor:colors.background}}><Ionicons name="options-outline" color={GOLD} size={22}/><View style={{flex:1}}><Text style={{color:GOLD,fontSize:14,fontWeight:"800"}}>Customize routine</Text></View><Ionicons name="chevron-forward" color={GOLD} size={18}/></TouchableOpacity>
            {editDay===i&&<RoutinePicker name={name} available={available} picks={picks} onClose={()=>setEditDay(null)} onRestore={()=>setDayExercises(i+1,suggested.map(e=>e.id))} onToggle={exercise=>{const selected=picks.some(e=>e.id===exercise.id);if(!selected&&picks.length>=8){Alert.alert("Routine is full","Choose up to 8 exercises.");return}setDayExercises(i+1,selected?picks.filter(e=>e.id!==exercise.id).map(e=>e.id):[...picks.map(e=>e.id),exercise.id])}}/>}

          </View>}
        </View>;
      })}
      <TouchableOpacity onPress={()=>router.push("/body/workout/guide")} style={{padding:15,alignItems:"center",marginTop:6}}><Text style={{color:GOLD,fontWeight:"700",fontSize:14,letterSpacing:.6}}>EDIT TRAINING GOAL & SCHEDULE</Text></TouchableOpacity>
    </>}

  </ScrollView>;
}
