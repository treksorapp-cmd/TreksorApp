import { colors, navyOverlay, layout } from "@/theme/architect";
import WorkoutClock from "@/components/workout/WorkoutClock";
import {workoutClock} from "@/lib/workout-clock";
import * as Haptics from "expo-haptics";
import {cachedGymCatalogue,getGymCatalogue} from "@/lib/gym-catalogue";
import BodyPageHeading from "@/components/BodyPageHeading";
import Button from "@/components/ui/Button";
import {resolveExerciseVideo} from "@/lib/exercise-video";
import ExerciseVideo from "@/components/workout/ExerciseVideo";
import { playCompletionFeedback } from "@/lib/completion-feedback";
import { exercisesForMuscles, GymExercise, mergeGymExercises } from "@/lib/gym-library";
import { useWorkoutStore } from "@/store/workout-store";
import Ionicons from '@/components/ui/BrandIcon';
import { router,useFocusEffect,useLocalSearchParams } from "expo-router";
import {useAuthStore} from "@/store/auth-store";
import {isProgressAccountReady} from "@/lib/local-progress";
import React, { useCallback,useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState, Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView, useWindowDimensions, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const GOLD="#D7B877",GLASS="rgba(183,221,240,0.075)";
const muscleOrder=["Chest","Back","Shoulders","Arms","Legs","Glutes","Core"];
const muscleRank=(name:string)=>{const key=name.toLowerCase();const index=muscleOrder.findIndex(group=>key.includes(group.toLowerCase())||(group==="Arms"&&/bicep|tricep/.test(key))||(group==="Legs"&&/quad|hamstring|calf/.test(key)));return index<0?muscleOrder.length:index};
const restForMuscle=(muscle:string)=>/chest|back|leg|quad|hamstring|glute|pectoral|lat|espalda|pierna|pecho/i.test(muscle)?90:60;
const weekKey=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);d.setHours(0,0,0,0);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const muscles:Record<string,string[]>={"Full Body":["Chest","Back","Legs","Shoulders","Arms","Glutes","Core"],Upper:["Chest","Back","Shoulders","Arms"],Lower:["Legs","Glutes","Core"],Push:["Chest","Shoulders","Arms"],Pull:["Back","Arms"],Legs:["Legs","Glutes","Core"]};
type SetKind="Working"|"Warm-up"|"Drop"|"Failure";
const nextKind=(kind:SetKind):SetKind=>kind==="Working"?"Warm-up":kind==="Warm-up"?"Drop":kind==="Drop"?"Failure":"Working";
const kindLabel=(kind:SetKind)=>kind==="Warm-up"?"WARM UP":kind==="Drop"?"DROP SET":kind==="Failure"?"FAILURE":"WORKING";

export default function WorkoutSession(){
  const insets=useSafeAreaInsets();
  const {control,sessionId,request}=useLocalSearchParams<{control?:string;sessionId?:string;request?:string}>();
  const handledControl=useRef("");
  useFocusEffect(useCallback(()=>{
    if(!control||!sessionId||!request||handledControl.current===request)return;
    const execute=()=>{
      const auth=useAuthStore.getState(),owner=auth.user?.id||"";
      if(!auth.isAuthenticated||!auth.isVerified||!owner||!isProgressAccountReady(owner))return false;
      if(handledControl.current===request)return true;
      handledControl.current=request;
      const state=useWorkoutStore.getState(),a=state.activeGymWorkout;
      if(!a||a.id!==sessionId)return true;
      if(control==="pause-workout"&&!a.workoutPausedAt)state.toggleGymWorkoutPause();
      if(control==="resume-workout"&&a.workoutPausedAt)state.toggleGymWorkoutPause();
      if(control==="pause-rest"&&a.restPausedSeconds==null&&workoutClock(a,Date.now()).resting)state.toggleGymRestPause();
      if(control==="resume-rest"&&a.restPausedSeconds!=null)state.toggleGymRestPause();
      if(control==="stop-workout"){
        const logged=state.gymSets.filter(set=>set.sessionId===a.id);
        Alert.alert(logged.length?"Finish workout?":"Discard empty workout?",logged.length?"Your saved sets and session time will be added to Progress.":"No sets have been recorded.",[
          {text:"Keep training",style:"cancel"},
          {text:logged.length?"Finish workout":"Discard",style:logged.length?"default":"destructive",onPress:()=>{
            const current=useWorkoutStore.getState();
            if(useAuthStore.getState().user?.id!==owner||!isProgressAccountReady(owner)||current.activeGymWorkout?.id!==sessionId)return;
            if(current.gymSets.some(set=>set.sessionId===sessionId)){current.finishGymWorkout(weekKey());void playCompletionFeedback();}
            else current.discardGymWorkout();
            router.replace("/body/workout/my-plan");
          }}
        ]);
      }
      return true;
    };
    if(execute())return;
    const timer=setInterval(()=>{if(execute())clearInterval(timer)},300);
    return()=>clearInterval(timer);
  },[control,sessionId,request]));
  const active=useWorkoutStore(s=>s.activeGymWorkout),sets=useWorkoutStore(s=>s.gymSets)||[],completeSet=useWorkoutStore(s=>s.completeGymSet),setRestEnd=useWorkoutStore(s=>s.setGymRestEnd),toggleWorkoutPause=useWorkoutStore(s=>s.toggleGymWorkoutPause),resetWorkoutClock=useWorkoutStore(s=>s.resetGymWorkoutClock),toggleRestPause=useWorkoutStore(s=>s.toggleGymRestPause),finish=useWorkoutStore(s=>s.finishGymWorkout),discard=useWorkoutStore(s=>s.discardGymWorkout);
  const [library,setLibrary]=useState<GymExercise[]>(cachedGymCatalogue);
  const [catalogueReady,setCatalogueReady]=useState(false);
  const [swapTarget,setSwapTarget]=useState<string|null>(null);
  const [swapOpen,setSwapOpen]=useState(false);
  const [swapQuery,setSwapQuery]=useState("");
  const replaceSessionExercise=useWorkoutStore(state=>state.replaceSessionExercise);
  const [values,setValues]=useState<Record<string,{kg:string;reps:string}>>({});
  const [kinds,setKinds]=useState<Record<string,SetKind>>({});
  const [visibleExercise,setVisibleExercise]=useState<string|null>(null);
  const [collapsedExercises,setCollapsedExercises]=useState<Record<string,boolean>>({});
  const [collapseInitialized,setCollapseInitialized]=useState<string|null>(null);
  const positions=useRef<Record<string,number>>({});
  const scrollRef=useRef<ScrollView>(null);
  const [editingNumber,setEditingNumber]=useState(false);
  const confirmNumber=()=>{Keyboard.dismiss();setEditingNumber(false)};
  const {height:windowHeight}=useWindowDimensions();
  const [now,setNow]=useState(Date.now());
  const [summary,setSummary]=useState<{sets:number;volume:number;seconds:number}|null>(null);
  useEffect(()=>{let mounted=true;getGymCatalogue().then(items=>{if(mounted){setLibrary(items);setCatalogueReady(true)}}).catch(()=>{if(mounted)setCatalogueReady(true)});return()=>{mounted=false}},[]);
  useEffect(()=>{const timer=setInterval(()=>{if(AppState.currentState==="active")setNow(Date.now())},500);const resume=AppState.addEventListener("change",state=>{if(state==="active")setNow(Date.now())});return()=>{clearInterval(timer);resume.remove()}},[]);
  const exercises=useMemo(()=>{
    if(!active)return[];
    const selected=active.exerciseIds.map(id=>library.find(item=>item.id===id)).filter((item):item is GymExercise=>Boolean(item));
    return selected.map(e=>({...e,...active.prescriptions?.[e.id]})).sort((a,b)=>muscleRank(a.muscle_group)-muscleRank(b.muscle_group));
  },[active,library]);
  useEffect(()=>{if(!active||!exercises.length||collapseInitialized===active.id)return;setCollapsedExercises(Object.fromEntries(exercises.map((exercise,index)=>[exercise.id,index!==0])));setCollapseInitialized(active.id);},[active?.id,exercises.length,collapseInitialized]);
  const demos=catalogueReady?exercises.filter(item=>!collapsedExercises[item.id]&&!!item.serverId&&(!!item.videoUrl||!!item.video_path)):[];
  const playingId=visibleExercise||demos[0]?.id;
  const playingIndex=demos.findIndex(item=>item.id===playingId);
  useEffect(()=>{for(const item of demos.slice(Math.max(0,playingIndex),Math.max(0,playingIndex)+2))void resolveExerciseVideo(item.serverId!,item.video_path,item.videoUrl).catch(()=>{});},[playingId,library,catalogueReady]);
  const logged=active?sets.filter(item=>item.sessionId===active.id):[];
  const completedKeys=new Set(active?.completedSetIds||[]);
  const rest=active?workoutClock(active,now).remaining:0;
  const notifiedRest=useRef<string|null>(null);
  useEffect(()=>{const deadline=active?.restEndsAt;if(active?.restPausedSeconds==null&&deadline&&rest===0&&Date.parse(deadline)<=now&&notifiedRest.current!==deadline&&AppState.currentState==="active"){notifiedRest.current=deadline;void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>{})}},[rest,active?.restEndsAt,now]);
  if(summary)return <View style={{flex:1,backgroundColor:colors.background,padding:24,paddingTop:insets.top+30}}><BodyPageHeading trail="BODY / GYM" title="Workout saved" subtitle="Another step forward."/><Text style={{color:GOLD,fontSize:34,marginTop:28,fontWeight:"700"}}>{summary.sets} sets completed</Text><Text style={{color:"white",fontSize:18,marginTop:20}}>{Math.round(summary.volume).toLocaleString()} kg total volume · {Math.floor(summary.seconds/60)} minutes</Text><Text style={{color:"#BEB8AD",marginTop:20}}>Your session has been added to your weekly progress.</Text><Button onPress={()=>router.dismissTo("/body/workout")}>BACK TO GYM</Button><Button onPress={()=>router.replace("/body/workout/progress")}>VIEW PROGRESS</Button></View>;
  if(!active)return <View style={{flex:1,backgroundColor:colors.background,padding:22,paddingTop:insets.top + layout.pageTop}}><BodyPageHeading trail="BODY / GYM" title="No active session" subtitle="Choose a routine day to begin training."/><Button onPress={()=>router.replace("/body/workout/my-plan")}>OPEN MY PLAN</Button></View>;
  const activeId=active?.id??"", activeDay=active?.day??0;
  const completedCount=logged.length;
  const plannedCount=exercises.reduce((sum,exercise)=>sum+exercise.sets,0);
  function seedValue(exercise:GymExercise,setNumber:number){
    const key=`${exercise.id}:${setNumber}`;
    if(values[key])return values[key];
    const previous=sets.filter(item=>item.exerciseId===exercise.id&&!item.sessionId).slice(-1)[0]||sets.filter(item=>item.exerciseId===exercise.id).slice(-1)[0];
    const reps=exercise.reps.match(/\d+/)?.[0]||"8";
    return {kg:previous?String(previous.kg):exercise.equipment==="Bodyweight"?"0":"",reps:previous?String(previous.reps):reps};
  }
  function logSet(exercise:GymExercise,setNumber:number){
    const key=`${exercise.id}:${setNumber}`,entry=values[key]||seedValue(exercise,setNumber),kg=Number(entry.kg.replace(",",".")),reps=Number(entry.reps);
    if(!entry.kg.trim()||!entry.reps.trim()||!Number.isFinite(kg)||kg<0||(exercise.equipment!=="Bodyweight"&&kg<=0)||!Number.isInteger(reps)||reps<1||reps>300){Alert.alert("Check this set","Enter a valid weight in kg and a completed rep count.");return}
    const kind=kinds[key]||"Working";
    completeSet({id:`${activeId}:${key}`,sessionId:activeId,exerciseId:exercise.id,exerciseName:exercise.name,day:activeDay,setNumber,kg,reps,recordedAt:new Date().toISOString(),setType:kind,metric:exercise.metric});
    void playCompletionFeedback();
    setRestEnd(kind!=="Drop"?new Date(Date.now()+restForMuscle(exercise.muscle_group)*1000).toISOString():null);setNow(Date.now());
  }
  function finishSession(){
    if(!logged.length){Alert.alert("Log a set first","Your training session will count when you have recorded at least one set.");return}
    Alert.alert("Finish workout?",`${logged.length} sets saved. Your session will be added to this week's progress.`,[{text:"Keep training",style:"cancel"},{text:"Finish workout",onPress:()=>{const current=useWorkoutStore.getState().activeGymWorkout;if(!current||current.id!==activeId)return;setSummary({sets:logged.length,volume:logged.filter(set=>set.metric!=="seconds").reduce((sum,set)=>sum+set.kg*set.reps,0),seconds:workoutClock(current,Date.now()).elapsed});finish(weekKey());void playCompletionFeedback()}}]);
  }
  return <View style={{flex:1,backgroundColor:colors.background}}>
    <WorkoutClock active={active} now={now} completed={logged.length} planned={plannedCount} topInset={insets.top} onSkip={()=>{setRestEnd(null);setNow(Date.now())}} onExtend={()=>{useWorkoutStore.getState().extendGymRest(15);setNow(Date.now())}} onToggleWorkout={toggleWorkoutPause} onResetWorkout={()=>Alert.alert("Reset workout timer?","The stopwatch will start from zero. Your saved sets will remain untouched.",[{text:"Cancel",style:"cancel"},{text:"Reset",onPress:resetWorkoutClock}])} onToggleRest={toggleRestPause} onResetRest={()=>{const duration=active.restDuration||90;setRestEnd(new Date(Date.now()+duration*1000).toISOString());setNow(Date.now())}}/>
    <Modal visible={swapOpen} animationType="slide" transparent onRequestClose={()=>{setSwapOpen(false);setSwapTarget(null);setSwapQuery("")}}>
      <View style={{flex:1,justifyContent:"flex-end",backgroundColor:"rgba(0,0,0,.76)"}}>
        <View style={{backgroundColor:"#111820",borderTopLeftRadius:24,borderTopRightRadius:24,paddingHorizontal:18,paddingTop:18,paddingBottom:insets.bottom+16,maxHeight:"84%",borderTopWidth:1,borderColor:"rgba(215,184,119,.25)"}}>
          <View style={{width:34,height:3,borderRadius:3,backgroundColor:"#555B60",alignSelf:"center",marginBottom:17}}/>
          <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:5}}>
            <View style={{flex:1}}>
              <Text style={{color:GOLD,fontSize:14,fontWeight:"800",letterSpacing:1.8}}>{active.dayName.toUpperCase()} · SWAP EXERCISE</Text>
              <Text style={{color:"#F5F1E9",fontSize:20,fontWeight:"800",marginTop:5}}>{swapTarget?"Choose a replacement":"Select an exercise"}</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close swap exercise" onPress={()=>{setSwapOpen(false);setSwapTarget(null);setSwapQuery("")}} style={{width:34,height:34,borderRadius:17,backgroundColor:"#222B33",alignItems:"center",justifyContent:"center"}}><Ionicons name="close" size={21} color="#F5F1E9"/></TouchableOpacity>
          </View>
          <Text style={{color:"#AEB4B8",fontSize:14,lineHeight:18,marginBottom:15}}>{swapTarget?"Choose an alternative for the numbered exercise below. Your routine order stays the same.":"Numbers match the exercise order in your workout. Choose the one you want to replace."}</Text>
          {swapTarget&&<View style={{flexDirection:"row",alignItems:"center",gap:11,backgroundColor:"#202B32",borderWidth:1,borderColor:"rgba(215,184,119,.35)",borderRadius:12,padding:12,marginBottom:12}}>
            <View style={{width:32,height:32,borderRadius:9,backgroundColor:GOLD,alignItems:"center",justifyContent:"center"}}><Text style={{color:"#12171B",fontSize:14,fontWeight:"900"}}>{String(exercises.findIndex(item=>item.id===swapTarget)+1).padStart(2,"0")}</Text></View>
            <View style={{flex:1}}><Text style={{color:GOLD,fontSize:14,fontWeight:"800",letterSpacing:1}}>REPLACING</Text><Text style={{color:"#F5F1E9",fontSize:14,fontWeight:"700",marginTop:3}}>{exercises.find(item=>item.id===swapTarget)?.name||"Exercise"}</Text></View>
          </View>}
          {swapTarget&&<TextInput value={swapQuery} onChangeText={setSwapQuery} placeholder="Search exercises or muscle groups" placeholderTextColor="#879199" style={{height:46,color:"#F5F1E9",backgroundColor:"#202B32",borderWidth:1,borderColor:"#35414A",borderRadius:12,paddingHorizontal:14,marginBottom:10}}/>}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {(swapTarget?library.filter(item=>item.id!==swapTarget&&!active.exerciseIds.includes(item.id)&&(!swapQuery||item.name.toLowerCase().includes(swapQuery.toLowerCase())||item.muscle_group.toLowerCase().includes(swapQuery.toLowerCase()))).sort((a,b)=>{const group=library.find(item=>item.id===swapTarget)?.muscle_group;return Number(b.muscle_group===group)-Number(a.muscle_group===group)||muscleRank(a.muscle_group)-muscleRank(b.muscle_group)||a.name.localeCompare(b.name)}):exercises).map((item,index,items)=>{
              const locked=!swapTarget&&logged.some(set=>set.exerciseId===item.id);
              return <React.Fragment key={item.id}>
                {(index===0||item.muscle_group!==items[index-1].muscle_group)&&<Text style={{color:GOLD,fontSize:14,fontWeight:"800",letterSpacing:1.3,marginTop:index===0?5:17,marginBottom:8}}>{item.muscle_group.toUpperCase()}</Text>}
                <TouchableOpacity disabled={locked} accessibilityRole="button" accessibilityLabel={swapTarget?`Replace exercise ${String(exercises.findIndex(ex=>ex.id===swapTarget)+1)} with ${item.name}`:`Exercise ${index+1}: ${item.name}`} onPress={()=>{if(!swapTarget){setSwapTarget(item.id);return}replaceSessionExercise(swapTarget,item.id);setCollapsedExercises(old=>({...old,[swapTarget]:true,[item.id]:false}));setSwapOpen(false);setSwapTarget(null);setSwapQuery("")}} style={{minHeight:64,paddingHorizontal:12,paddingVertical:10,marginBottom:7,borderRadius:12,backgroundColor:"#1A242C",borderWidth:1,borderColor:"#2D3942",opacity:locked?.42:1,flexDirection:"row",alignItems:"center",gap:11}}>
                  {!swapTarget&&<View style={{width:34,height:34,borderRadius:9,backgroundColor:"#303B42",alignItems:"center",justifyContent:"center"}}><Text style={{color:GOLD,fontSize:14,fontWeight:"800"}}>{String(index+1).padStart(2,"0")}</Text></View>}
                  <View style={{flex:1}}><Text style={{color:"#F5F1E9",fontSize:15,fontWeight:"700"}}>{item.name}</Text></View>
                  <Ionicons name={swapTarget?"add-circle-outline":locked?"lock-closed-outline":"chevron-forward"} color={GOLD} size={19}/>
                </TouchableOpacity>
              </React.Fragment>
            })}
          </ScrollView>
          {swapTarget&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Back to exercise selection" onPress={()=>{setSwapTarget(null);setSwapQuery("")}} style={{paddingVertical:13,alignItems:"center"}}><Text style={{color:GOLD,fontWeight:"800",fontSize:14,letterSpacing:.8}}>BACK TO YOUR EXERCISES</Text></TouchableOpacity>}
        </View>
      </View>
    </Modal>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":"height"} keyboardVerticalOffset={0}>
    <ScrollView ref={scrollRef} automaticallyAdjustKeyboardInsets={false} keyboardDismissMode="none" scrollEventThrottle={120} onScroll={event=>{const target=event.nativeEvent.contentOffset.y+Math.min(180,windowHeight*.2);const candidate=demos.filter(item=>(positions.current[item.id]??Infinity)<=target).slice(-1)[0]||demos[0];if(candidate&&candidate.id!==visibleExercise)setVisibleExercise(candidate.id)}} contentContainerStyle={{paddingHorizontal:16,paddingTop:5,paddingBottom:insets.bottom+110}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10}}>
        <View style={{flex:1,minWidth:0}}><BodyPageHeading trail="BODY / GYM / LIVE SESSION" title={active.dayName} subtitle="" style={{paddingHorizontal:0}}/></View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Swap an exercise from the library" onPress={()=>{setSwapTarget(null);setSwapQuery("");setSwapOpen(true)}} style={{flexDirection:"row",alignItems:"center",gap:5,paddingVertical:8,paddingHorizontal:5}}>
          <Ionicons name="swap-horizontal-outline" size={15} color={GOLD}/><Text style={{color:GOLD,fontSize:14,fontWeight:"800",letterSpacing:.3}}>SWAP EXERCISE</Text>
        </TouchableOpacity>
      </View>
      <View style={{padding:13,borderRadius:16,backgroundColor:GLASS,marginTop:9}}><View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><View><Text style={{color:"#AAA59A",fontSize:14,fontWeight:"800",letterSpacing:.8}}>SESSION PROGRESS</Text><Text style={{color:"white",fontSize:23,fontWeight:"800",marginTop:3}}>{completedCount}<Text style={{color:"#AFA99F",fontSize:15,fontWeight:"500"}}> / {plannedCount} sets</Text></Text></View><View style={{alignItems:"flex-end"}}><Text style={{color:"#AAA59A",fontSize:14,fontWeight:"800",letterSpacing:1}}>STARTED</Text><Text style={{color:GOLD,fontWeight:"700",fontSize:14,marginTop:3}}>{new Date(active.startedAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</Text></View></View><View style={{height:6,borderRadius:6,backgroundColor:"rgba(255,255,255,0.12)",overflow:"hidden",marginTop:10}}><View style={{height:"100%",width:`${Math.min(100,plannedCount?completedCount/plannedCount*100:0)}%`,backgroundColor:GOLD}}/></View></View>

      {exercises.length<active.exerciseIds.length&&<Text style={{color:GOLD,paddingVertical:14}}>Some exercises from this session are unavailable. Reopen your plan to review the routine. Your recorded sets are still saved.</Text>}
      {exercises.map((exercise,index)=><React.Fragment key={exercise.id}>{(index===0||exercise.muscle_group!==exercises[index-1].muscle_group)&&<View style={{marginTop:index===0?12:22,marginBottom:2,paddingHorizontal:5}}><Text style={{color:GOLD,fontSize:14,fontWeight:"800",letterSpacing:1.5}}>{exercise.muscle_group.toUpperCase()}</Text></View>}<View onLayout={event=>{positions.current[exercise.id]=event.nativeEvent.layout.y}} style={{marginTop:10,padding:13,borderRadius:18,backgroundColor:GLASS,borderWidth:1,borderColor:colors.border}}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={collapsedExercises[exercise.id]?`Expand ${exercise.name}`:`Collapse ${exercise.name}`} accessibilityState={{expanded:!collapsedExercises[exercise.id]}} onPress={()=>{const willCollapse=!collapsedExercises[exercise.id];setCollapsedExercises(old=>({...old,[exercise.id]:willCollapse}));if(!willCollapse)setVisibleExercise(exercise.id);else if(visibleExercise===exercise.id)setVisibleExercise(null)}} activeOpacity={.78} style={{flexDirection:"row",alignItems:"center",gap:10,minHeight:42}}>
          <View style={{width:30,height:30,borderRadius:9,backgroundColor:"rgba(215,184,119,0.12)",alignItems:"center",justifyContent:"center"}}><Text style={{color:GOLD,fontWeight:"800",fontSize:14}}>{String(index+1).padStart(2,"0")}</Text></View>
          <View style={{flex:1}}><Text style={{color:"#F6F3EC",fontSize:18,fontWeight:"800",lineHeight:21}} numberOfLines={collapsedExercises[exercise.id]?1:2}>{exercise.name}</Text><Text style={{color:"#ABA59B",fontSize:14,marginTop:2}} numberOfLines={1}>{`${logged.filter(set=>set.exerciseId===exercise.id).length}/${exercise.sets} sets`}</Text></View>
          {collapsedExercises[exercise.id]&&logged.some(set=>set.exerciseId===exercise.id)&&<Ionicons name="checkmark-circle" size={18} color={GOLD}/>}
          <Ionicons name={collapsedExercises[exercise.id]?"chevron-down":"chevron-up"} size={20} color={GOLD}/>
        </TouchableOpacity>
        {!collapsedExercises[exercise.id]&&<>
        {catalogueReady&&!!exercise.serverId&&(!!exercise.videoUrl||!!exercise.video_path)&&<ExerciseVideo key={`${exercise.serverId}:${exercise.video_path||"none"}`} exerciseId={exercise.serverId} muscleGroup={exercise.muscle_group} videoUrl={exercise.videoUrl} videoPath={exercise.video_path} active={playingId===exercise.id} loadEnabled={playingId===exercise.id||demos[playingIndex+1]?.id===exercise.id}/>}
        <View style={{flexDirection:"row",alignItems:"center",gap:8,marginTop:12,marginBottom:5,paddingHorizontal:3}}><Text style={{width:32,color:"#AAA49A",fontSize:14,fontWeight:"800"}}>SET</Text><Text style={{flex:1,textAlign:"center",color:"#AAA49A",fontSize:14,fontWeight:"800"}}>{exercise.equipment==="Bodyweight"?"BODYWEIGHT":"KG"}</Text><Text style={{flex:1,textAlign:"center",color:"#AAA49A",fontSize:14,fontWeight:"800"}}>{exercise.metric.toUpperCase()}</Text><View style={{width:44}}/></View>
        {Array.from({length:exercise.sets},(_,indexSet)=>{
          const number=indexSet+1,key=`${exercise.id}:${number}`,isDone=completedKeys.has(key),loggedSet=logged.find(item=>item.exerciseId===exercise.id&&item.setNumber===number),input=loggedSet?{kg:String(loggedSet.kg),reps:String(loggedSet.reps)}:seedValue(exercise,number),previous=sets.filter(item=>item.exerciseId===exercise.id&&(!item.sessionId||item.sessionId!==active.id)).slice(-1)[0];
          const kind=(kinds[key]||"Working") as SetKind;
          return <View key={key} style={{paddingVertical:7,borderTopWidth:1,borderTopColor:colors.border}}>
            <View style={{flexDirection:"row",alignItems:"center",gap:8,paddingHorizontal:3}}>
              <View style={{width:32,height:42,alignItems:"center",justifyContent:"center",backgroundColor:navyOverlay(.24),borderRadius:10}}><Text style={{color:isDone?GOLD:"#E1DCD3",fontSize:16,fontWeight:"800",textAlign:"center",includeFontPadding:false}}>{number}</Text></View>
              {exercise.equipment==="Bodyweight"
                ?<View style={{flex:1,minWidth:0,height:42,alignItems:"center",justifyContent:"center",backgroundColor:navyOverlay(.24),borderRadius:10}}><Text style={{color:GOLD,fontSize:14,fontWeight:"800"}}>BW</Text></View>
                :<TextInput editable={!isDone} accessibilityLabel={`Set ${number} weight in kilograms for ${exercise.name}`} keyboardType="decimal-pad" returnKeyType="done" onSubmitEditing={confirmNumber} onFocus={()=>setEditingNumber(true)} value={input.kg} onChangeText={kg=>setValues(old=>({...old,[key]:{...(old[key]||input),kg}}))} placeholder="—" placeholderTextColor="#827D74" selectTextOnFocus style={{flex:1,minWidth:0,height:42,textAlign:"center",color:"white",backgroundColor:navyOverlay(.24),borderRadius:10,fontSize:17,fontWeight:"700"}}/>}
              <TextInput editable={!isDone} accessibilityLabel={`Set ${number} ${exercise.metric} for ${exercise.name}`} keyboardType="number-pad" returnKeyType="done" onSubmitEditing={confirmNumber} onFocus={()=>setEditingNumber(true)} value={input.reps} onChangeText={reps=>setValues(old=>({...old,[key]:{...(old[key]||input),reps}}))} placeholder="—" placeholderTextColor="#827D74" selectTextOnFocus style={{flex:1,minWidth:0,height:42,textAlign:"center",color:"white",backgroundColor:navyOverlay(.24),borderRadius:10,fontSize:17,fontWeight:"700"}}/>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={isDone?`Undo saved set ${number}`:`Save set ${number}`} onPress={()=>isDone&&loggedSet?Alert.alert("Undo this set?","This set will be removed from this session and progress.",[{text:"Keep",style:"cancel"},{text:"Undo",style:"destructive",onPress:()=>{useWorkoutStore.getState().removeGymSet(loggedSet.id)}}]):logSet(exercise,number)} style={{width:44,height:42,borderRadius:11,alignItems:"center",justifyContent:"center",backgroundColor:isDone?GOLD:"rgba(215,184,119,.14)"}}><Ionicons name={isDone?"checkmark":"add"} size={22} color={isDone?"#15120C":GOLD}/></TouchableOpacity>
            </View>
            <View style={{flexDirection:"row",alignItems:"center",backgroundColor:"#D7B877",borderRadius:5,marginTop:3,paddingHorizontal:9,minHeight:21,gap:7}}>
              <Text style={{color:"#20180B",fontSize:14,fontWeight:"900",letterSpacing:.7}}>LAST</Text>
              <Text numberOfLines={1} style={{color:"#20180B",fontSize:14,fontWeight:"800",fontVariant:["tabular-nums"],flex:1}}>{previous?`${exercise.equipment==="Bodyweight"?"BW":`${previous.kg} kg`} × ${previous.reps} reps`:"No previous set"}</Text>
              {isDone?<Text style={{color:"#20180B",fontSize:14,fontWeight:"800"}}>✓ SAVED</Text>:<TouchableOpacity accessibilityRole="button" accessibilityLabel={`Change set ${number} type`} onPress={()=>setKinds(old=>({...old,[key]:nextKind(kind)}))} style={{paddingVertical:2,paddingLeft:5}}><Text style={{color:"#20180B",fontSize:14,fontWeight:"900"}}>{kindLabel(kind)} <Ionicons name="chevron-down" size={10} color="#20180B"/></Text></TouchableOpacity>}
            </View>
          </View>;
        })}
        </>}
      </View></React.Fragment>)}
      <TouchableOpacity disabled={!logged.length} onPress={finishSession} style={{height:54,borderRadius:14,backgroundColor:logged.length?GOLD:"rgba(215,184,119,0.22)",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:9,marginTop:19}}><Ionicons name="checkmark-done-outline" size={20} color={logged.length?"#15120C":"#867A61"}/><Text style={{color:logged.length?"#15120C":"#867A61",fontWeight:"900",letterSpacing:.7}}>FINISH WORKOUT</Text></TouchableOpacity>
      <TouchableOpacity onPress={()=>Alert.alert("Discard this session?","Recorded sets stay in Gym Progress. The unfinished workout will be cleared.",[{text:"Keep training",style:"cancel"},{text:"Discard session",style:"destructive",onPress:()=>{discard();router.replace("/body/workout/my-plan")}}])} style={{padding:16,alignItems:"center",marginTop:4}}><Text style={{color:"#908A80",fontSize:14,fontWeight:"700"}}>DISCARD SESSION</Text></TouchableOpacity>
    </ScrollView>
    {editingNumber&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Confirm entered number" onPress={confirmNumber} style={{height:40,backgroundColor:GOLD,alignItems:"center",justifyContent:"center",flexDirection:"row",gap:8}}><Ionicons name="checkmark-circle-outline" size={18} color="#20180B"/><Text style={{color:"#20180B",fontWeight:"900",fontSize:14,letterSpacing:.6}}>DONE · CONFIRM NUMBER</Text></TouchableOpacity>}
    </KeyboardAvoidingView>
  </View>;
}
