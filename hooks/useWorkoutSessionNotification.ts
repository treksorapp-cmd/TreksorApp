import * as Notifications from "expo-notifications";
import {AppState,Platform} from "react-native";
import {useEffect} from "react";
import {useAuthStore} from "@/store/auth-store";
import {useWorkoutStore} from "@/store/workout-store";
import {isProgressAccountReady} from "@/lib/local-progress";
import {clockText,workoutClock} from "@/lib/workout-clock";

const SOURCE="workout-session";
let queue:Promise<unknown>=Promise.resolve();
const serial=(fn:()=>Promise<void>)=>{queue=queue.catch(()=>{}).then(fn);void queue.catch(error=>console.warn("Workout notification",error));};
const ownerNow=()=>{const s=useAuthStore.getState();return s.isAuthenticated&&s.isVerified?s.user?.id||"":"";};
async function clearWorkoutNotifications(){
  const scheduled=await Notifications.getAllScheduledNotificationsAsync();
  for(const n of scheduled)if(n.content.data?.source===SOURCE)await Notifications.cancelScheduledNotificationAsync(n.identifier);
  const presented=await Notifications.getPresentedNotificationsAsync();
  for(const n of presented)if(n.request.content.data?.source===SOURCE)await Notifications.dismissNotificationAsync(n.request.identifier);
}
async function snapshot(){
  await clearWorkoutNotifications();
  const owner=ownerNow(),active=useWorkoutStore.getState().activeGymWorkout;
  if(!owner||!active||!isProgressAccountReady(owner)||AppState.currentState!=="background")return;
  const permission=await Notifications.getPermissionsAsync();
  if(!permission.granted&&permission.ios?.status!==Notifications.IosAuthorizationStatus.PROVISIONAL)return;
  const clock=workoutClock(active,Date.now());
  const resting=clock.resting||active.restPausedSeconds!=null;
  const paused=resting?active.restPausedSeconds!=null:!!active.workoutPausedAt;
  const action=resting?(paused?"resume-rest":"pause-rest"):(paused?"resume-workout":"pause-workout");
  const category=SOURCE+"-"+action;
  await Notifications.setNotificationCategoryAsync(category,[
    {identifier:action,buttonTitle:paused?"Continue":"Pause",options:{opensAppToForeground:true}},
    {identifier:"stop-workout",buttonTitle:"Stop workout",options:{opensAppToForeground:true,authenticationRequired:true}},
  ]);
  if(ownerNow()!==owner||useWorkoutStore.getState().activeGymWorkout?.id!==active.id||AppState.currentState!=="background")return;
  await Notifications.scheduleNotificationAsync({
    content:{title:active.dayName+" · Workout in progress",body:"Workout "+clockText(clock.elapsed)+(active.workoutPausedAt?" (paused)":"")+"  ·  Break "+clockText(clock.remaining)+(active.restPausedSeconds!=null?" (paused)":"")+"\nAt exit · Tap to see live timers",categoryIdentifier:category,data:{source:SOURCE,owner,sessionId:active.id}},
    trigger:null,
  });
}
export function useWorkoutSessionNotification(){
  useEffect(()=>{
    if(Platform.OS==="web")return;
    let last=AppState.currentState;
    const app=AppState.addEventListener("change",state=>{
      const previous=last;last=state;
      if(state==="background"&&previous!=="background")serial(snapshot);
      if(state==="active")serial(clearWorkoutNotifications);
    });
    const auth=useAuthStore.subscribe((next,previous)=>{if(next.user?.id!==previous.user?.id||next.isAuthenticated!==previous.isAuthenticated)serial(clearWorkoutNotifications)});
    const workout=useWorkoutStore.subscribe((next,previous)=>{if(next.activeGymWorkout?.id!==previous.activeGymWorkout?.id&&!next.activeGymWorkout)serial(clearWorkoutNotifications)});
    if(last==="active")serial(clearWorkoutNotifications);
    return()=>{app.remove();auth();workout()};
  },[]);
}
