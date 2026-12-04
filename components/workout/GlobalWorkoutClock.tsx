import React,{useEffect,useState} from "react";
import {AppState,StyleSheet,Text,TouchableOpacity} from "react-native";
import {router,usePathname} from "expo-router";
import {useWorkoutStore} from "@/store/workout-store";
import {useAuthStore} from "@/store/auth-store";
import {isProgressAccountReady} from "@/lib/local-progress";
import {clockText,workoutClock} from "@/lib/workout-clock";
import {colors} from "@/theme/architect";

export default function GlobalWorkoutClock(){
  const active=useWorkoutStore(s=>s.activeGymWorkout);
  const owner=useAuthStore(s=>s.isAuthenticated&&s.isVerified?s.user?.id||"":"");
  const path=usePathname();
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    if(!active||!owner)return;
    setNow(Date.now());
    const timer=setInterval(()=>{if(AppState.currentState==="active")setNow(Date.now())},250);
    const app=AppState.addEventListener("change",state=>{if(state==="active")setNow(Date.now())});
    return()=>{clearInterval(timer);app.remove()};
  },[active,owner]);
  if(!active||!owner||!isProgressAccountReady(owner))return null;
  const clock=workoutClock(active,now);
  const resting=clock.resting||active.restPausedSeconds!=null;
  const paused=resting?active.restPausedSeconds!=null:!!active.workoutPausedAt;
  const time=clockText(resting?clock.remaining:clock.elapsed);
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel={(resting?"Rest":"Workout")+" "+time+(paused?", paused":"")+". Open workout"} onPress={()=>{if(path!=="/body/workout/session")router.navigate("/body/workout/session")}} activeOpacity={.8} style={[s.clock,resting&&s.rest]}>
    <Text numberOfLines={1} style={[s.label,resting&&s.ink]}>{paused?"PAUSED":resting?"BREAK":"WORKOUT"}</Text>
    <Text numberOfLines={1} adjustsFontSizeToFit style={[s.time,resting&&s.ink]}>{time}</Text>
  </TouchableOpacity>;
}
const s=StyleSheet.create({
  clock:{width:65,minHeight:42,borderWidth:1,borderColor:"rgba(215,184,119,.32)",borderRadius:8,alignItems:"center",justifyContent:"center",paddingHorizontal:4,paddingVertical:3,backgroundColor:colors.surface},
  rest:{backgroundColor:colors.gold,borderColor:colors.gold},
  label:{fontSize:10,fontWeight:"800",color:colors.gold,letterSpacing:.2},
  time:{fontSize:19,lineHeight:23,fontWeight:"700",color:colors.text,fontVariant:["tabular-nums"]},
  ink:{color:colors.background},
});
