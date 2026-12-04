import {buildTrainingWeek,prescribeExercise,catalogueGaps,trainingGuidance,trainingProfile,sessionMinutes} from "@/lib/training-program";
import {cachedGymCatalogue,getGymCatalogue} from "@/lib/gym-catalogue";
import BodyPageHeading from "@/components/BodyPageHeading";
import Button from "@/components/ui/Button";
import { GymExercise } from "@/lib/gym-library";
import { useWorkoutStore } from "@/store/workout-store";
import { colors, navyOverlay, layout } from "@/theme/architect";
import Ionicons from '@/components/ui/BrandIcon';
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

const GOLD = "#D7B877";
const GLASS = "rgba(11,16,23,0.94)";
function weekKey(){const date=new Date();date.setDate(date.getDate()-(date.getDay()+6)%7);date.setHours(0,0,0,0);return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-")}

export default function MyPlan(){
  const insets=useSafeAreaInsets();
  const plan=useWorkoutStore(s=>s.trainingPlan),checkIns=useWorkoutStore(s=>s.checkIns)||{},active=useWorkoutStore(s=>s.activeGymWorkout),start=useWorkoutStore(s=>s.startGymWorkout),discard=useWorkoutStore(s=>s.discardGymWorkout);
  const overrides=useWorkoutStore(s=>s.exerciseOverrides)||{},setDayExercises=useWorkoutStore(s=>s.setDayExercises);
  const [exerciseList,setExerciseList]=useState<GymExercise[]>(cachedGymCatalogue);
  const [openDay,setOpenDay]=useState(0),[editDay,setEditDay]=useState<number|null>(null),[libraryError,setLibraryError]=useState(false);
  useEffect(()=>{let mounted=true;getGymCatalogue().then(items=>{if(mounted)setExerciseList(items)}).catch(()=>{if(mounted)setLibraryError(true)});return()=>{mounted=false}},[]);
  const programme=useMemo(()=>plan?buildTrainingWeek(exerciseList,plan):[],[plan,exerciseList]);
  const dayNames=programme.map(day=>day.name);
  const done=(checkIns[weekKey()]||[]).length;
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
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open the complete exercise library" onPress={()=>router.push("/body/workout/library")} activeOpacity={0.85} style={{backgroundColor:GLASS,borderWidth:1,borderColor:colors.border,borderRadius:16,paddingHorizontal:15,paddingVertical:12,marginTop:14,marginBottom:10,flexDirection:"row",alignItems:"center",gap:12,minHeight:70}}>
      <View style={{width:44,height:44,borderRadius:13,backgroundColor:"rgba(215,184,119,0.12)",alignItems:"center",justifyContent:"center"}}><Ionicons name="barbell-outline" size={24} color={GOLD}/></View>
      <View style={{flex:1,minWidth:0}}><Text style={{color:colors.text,fontSize:17,fontWeight:"800"}}>Exercise library</Text><Text style={{color:colors.secondary,fontSize:12,lineHeight:18,marginTop:3}}>Explore all exercises, techniques and videos</Text></View>
      <Ionicons name="arrow-forward" size={21} color={GOLD}/>
    </TouchableOpacity>
    {!plan?<View style={{paddingTop:24}}><Text style={{color:"#D5D1C9",lineHeight:21}}>Build a routine around your schedule, goal and experience.</Text><Button borderless iconName="options-outline" onPress={()=>router.push("/body/workout/guide")}>BUILD MY PLAN</Button></View>:<>
      <View style={{marginTop:10,gap:5}}><Text style={{color:GOLD,fontSize:10,fontWeight:"800",letterSpacing:1.5}}>YOUR TRAINING PLAN</Text><Text style={{color:colors.text,fontSize:19,fontWeight:"700"}}>{plan.days} training days per week</Text><Text style={{color:colors.secondary,fontSize:13}}>{plan.location}{plan.goal?` · ${plan.goal}`:""}</Text></View>
      <TouchableOpacity onPress={()=>router.push("/body/workout/progress")} style={{flexDirection:"row",alignItems:"center",gap:10,marginTop:14,padding:15,backgroundColor:GLASS,borderRadius:16,borderWidth:1,borderColor:colors.border}}><Ionicons name="stats-chart-outline" size={20} color={GOLD}/><Text style={{color:GOLD,fontWeight:"800",flex:1}}>Gym progress</Text><Text style={{color:"white",fontWeight:"700"}}>{done}/{plan.days} this week</Text><Ionicons name="chevron-forward" size={18} color={GOLD}/></TouchableOpacity>
      {active&&<TouchableOpacity onPress={()=>router.push("/body/workout/session")} style={{marginTop:12,padding:16,borderRadius:16,borderWidth:1,borderColor:"rgba(215,184,119,0.5)",backgroundColor:"rgba(215,184,119,0.09)",flexDirection:"row",alignItems:"center",gap:10}}><Ionicons name="play-circle" size={23} color={GOLD}/><Text style={{color:GOLD,fontWeight:"800",flex:1}}>RESUME {active.dayName.toUpperCase()}</Text><Ionicons name="arrow-forward" size={18} color={GOLD}/></TouchableOpacity>}
      <Text style={{color:colors.text,fontSize:21,lineHeight:27,fontWeight:"700",marginTop:22,marginBottom:4}}>Your routines</Text><Text style={{color:colors.secondary,fontSize:13,marginBottom:12}}>Review your exercises or start a workout.</Text>

      {dayNames.map((name,i)=>{
        const available=exerciseList.filter(e=>(e.location===plan.location||e.location==="Both")&&!!(e.video_path||e.videoUrl));
        const suggested=programme[i].exercises;
        const chosen=overrides[String(i+1)];
        const picks=chosen?chosen.map(id=>available.find(e=>e.id===id)).filter((e):e is GymExercise=>Boolean(e)).map(e=>prescribeExercise(e,plan)):suggested;
        const isOpen=openDay===i;
        return <View key={name} style={{backgroundColor:GLASS,borderRadius:16,marginBottom:12,overflow:"hidden",borderWidth:1,borderColor:isOpen?"rgba(215,184,119,0.43)":colors.border}}>
          <View style={{padding:13,gap:11}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Review day ${i+1}: ${name}`} accessibilityState={{expanded:isOpen}} onPress={()=>setOpenDay(isOpen?-1:i)} style={{flex:1,minWidth:0,flexDirection:"row",alignItems:"center",gap:9}}>
                <View style={{width:32,height:36,borderRadius:10,backgroundColor:"rgba(215,184,119,0.12)",alignItems:"center",justifyContent:"center"}}><Text style={{color:GOLD,fontWeight:"800"}}>{String(i+1).padStart(2,"0")}</Text></View>
                <View style={{flex:1,minWidth:0}}><Text style={{color:GOLD,fontSize:10,fontWeight:"800",letterSpacing:1}}>DAY {i+1}</Text><Text style={{color:colors.text,fontSize:17,fontWeight:"700",marginTop:4}}>{name}</Text></View>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={active?.day===i+1?`Resume workout: ${name}`:`Start workout: ${name}`} activeOpacity={.85} onPress={()=>startDay(i,name,picks)} style={{minHeight:46,minWidth:111,borderRadius:11,backgroundColor:GOLD,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,paddingHorizontal:9,paddingVertical:8}}><Ionicons name="play" size={15} color="#17140F"/><Text style={{color:"#17140F",fontSize:12,lineHeight:15,fontWeight:"900",textAlign:"center"}}>{active?.day===i+1?"RESUME\nWORKOUT":"START\nWORKOUT"}</Text></TouchableOpacity>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={isOpen?"Collapse exercises":"Expand exercises"} accessibilityState={{expanded:isOpen}} onPress={()=>setOpenDay(isOpen?-1:i)} style={{flexDirection:"row",alignItems:"center",gap:7,minHeight:30,borderTopWidth:1,borderTopColor:colors.border,paddingTop:9}}><Ionicons name="time-outline" size={15} color={GOLD}/><Text style={{flex:1,color:colors.secondary,fontSize:12}}>~{sessionMinutes(picks)} min · {picks.length} exercises · {picks.reduce((sum,e)=>sum+e.sets,0)} working sets</Text><Ionicons name={isOpen?"chevron-up":"chevron-down"} size={19} color={GOLD}/></TouchableOpacity>
          </View>
          {isOpen&&<View style={{paddingHorizontal:13,paddingBottom:13}}>{programme[i].missing.length>0&&<Text style={{color:"#D7B877",paddingVertical:10}}>Missing movement slots: {programme[i].missing.join(", ")}. Customize before starting.</Text>}
            {picks.length?picks.map((exercise,index)=><View key={exercise.id} style={{flexDirection:"row",alignItems:"center",gap:11,paddingVertical:9,borderTopWidth:1,borderTopColor:colors.border}}><View style={{width:27,height:27,borderRadius:9,borderWidth:1,borderColor:"rgba(215,184,119,0.32)",alignItems:"center",justifyContent:"center"}}><Text style={{color:GOLD,fontSize:13,fontWeight:"700"}}>{index+1}</Text></View><View style={{flex:1}}><Text style={{color:"#F4F1EB",fontSize:14,fontWeight:"700"}}>{exercise.name}</Text><Text style={{color:"#AAA59A",fontSize:13,marginTop:4}}>{exercise.muscle_group} · {exercise.sets} × {exercise.reps} {exercise.metric} · {exercise.rest_seconds}s rest</Text><Text style={{color:"#A5AAAF",fontSize:13,lineHeight:17,marginTop:5}}>{trainingProfile(exercise)?.cue}</Text></View>{(!!exercise.videoUrl||!!exercise.video_path)&&<Ionicons name="videocam-outline" size={18} color={GOLD}/>}</View>):<Text style={{color:"#BBB3A5",paddingVertical:14}}>{libraryError?"Using your Treksor exercise library.":"No exercises match this day yet."}</Text>}
            <TouchableOpacity onPress={()=>setEditDay(editDay===i?null:i)} style={{flexDirection:"row",alignItems:"center",gap:7,paddingVertical:13}}><Ionicons name="options-outline" color={GOLD} size={17}/><Text style={{color:GOLD,fontSize:13,fontWeight:"800",letterSpacing:.7}}>{editDay===i?"DONE":"CUSTOMIZE ROUTINE"}</Text></TouchableOpacity>
            {editDay===i&&<View style={{padding:12,borderRadius:12,backgroundColor:navyOverlay(0.22),marginBottom:11}}><Text style={{color:"white",fontWeight:"700",marginBottom:7}}>Exercises for {name}</Text><Text style={{color:"#AAA59A",fontSize:13,marginBottom:10}}>Tap to add or remove · up to 8 exercises</Text>{available.map(exercise=>{const selected=picks.some(e=>e.id===exercise.id);return <TouchableOpacity key={exercise.id} onPress={()=>{if(!selected&&picks.length>=8){Alert.alert("Routine is full","Choose up to 8 exercises.");return}setDayExercises(i+1,selected?picks.filter(e=>e.id!==exercise.id).map(e=>e.id):[...picks.map(e=>e.id),exercise.id])}} style={{paddingVertical:10,flexDirection:"row",alignItems:"center",gap:9,borderBottomWidth:1,borderBottomColor:colors.border}}><Ionicons name={selected?"checkbox":"square-outline"} color={selected?GOLD:"#8F8B82"} size={19}/><Text style={{color:"white",flex:1,fontSize:14}}>{exercise.name}</Text><Text style={{color:"#9D978D",fontSize:12}}>{exercise.muscle_group}</Text></TouchableOpacity>})}<TouchableOpacity onPress={()=>setDayExercises(i+1,suggested.map(e=>e.id))} style={{padding:12,alignItems:"center"}}><Text style={{color:GOLD,fontSize:13}}>RESTORE SUGGESTED EXERCISES</Text></TouchableOpacity></View>}

          </View>}
        </View>;
      })}
      <TouchableOpacity onPress={()=>router.push("/body/workout/guide")} style={{padding:15,alignItems:"center",marginTop:6}}><Text style={{color:GOLD,fontWeight:"700",fontSize:14,letterSpacing:.6}}>EDIT TRAINING GOAL & SCHEDULE</Text></TouchableOpacity>
    </>}
  </ScrollView>;
}
