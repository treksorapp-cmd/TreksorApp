import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { useAuthStore } from "@/store/auth-store";

export type ExerciseReminder = {enabled:boolean;hour:number;minute:number};
export const DEFAULT_EXERCISE_REMINDER:ExerciseReminder={enabled:true,hour:20,minute:0};
const PREFIX="treksor.exercise-reminder.v1.";
let queue:Promise<unknown>=Promise.resolve();
export const exerciseReminderOwner=()=>{
  const s=useAuthStore.getState();
  return s.isAuthenticated&&s.isVerified?s.user?.id||"":"";
};
export function validReminderTime(hour:number,minute:number){
  return Number.isInteger(hour)&&hour>=0&&hour<24&&Number.isInteger(minute)&&minute>=0&&minute<60;
}
export async function readExerciseReminder(owner:string):Promise<ExerciseReminder>{
  const raw=await AsyncStorage.getItem(PREFIX+owner);
  if(!raw)return {...DEFAULT_EXERCISE_REMINDER};
  const value=JSON.parse(raw);
  if(typeof value.enabled!=="boolean"||!validReminderTime(value.hour,value.minute))throw Error("Invalid reminder settings");
  return {enabled:value.enabled,hour:value.hour,minute:value.minute};
}
function serial<T>(work:()=>Promise<T>):Promise<T>{
  const next=queue.catch(()=>{}).then(work);queue=next;return next;
}
async function reconcile(owner:string,requestPermission=false){
  if(Platform.OS==="web")return false;
  if(exerciseReminderOwner()!==owner)return false;
  const settings=owner?await readExerciseReminder(owner):null;
  const existing=(await Notifications.getAllScheduledNotificationsAsync()).filter(n=>n.content.data?.source==="exercise-reminder");
  let permission=owner&&settings?.enabled?await Notifications.getPermissionsAsync():null;
  const allowed=()=>!!permission&&(permission.granted||permission.ios?.status===Notifications.IosAuthorizationStatus.PROVISIONAL);
  if(permission&&!allowed()&&requestPermission&&permission.canAskAgain){
    permission=await Notifications.requestPermissionsAsync({ios:{allowAlert:true,allowSound:true,allowBadge:true}});
  }
  if(exerciseReminderOwner()!==owner)return false;
  const matching=settings?.enabled&&allowed()?existing.find(n=>n.content.data?.owner===owner&&n.content.data?.hour===settings.hour&&n.content.data?.minute===settings.minute):undefined;
  for(const n of existing)if(n.identifier!==matching?.identifier)await Notifications.cancelScheduledNotificationAsync(n.identifier);
  if(!owner||!settings?.enabled||!allowed()||exerciseReminderOwner()!==owner)return false;
  if(!matching){
    const id=await Notifications.scheduleNotificationAsync({
      content:{title:"TREKSOR · DAILY CHECK-IN",body:"Did you exercise today? Log any activity you would like to record.",sound:"default",data:{source:"exercise-reminder",owner,hour:settings.hour,minute:settings.minute}},
      trigger:{type:Notifications.SchedulableTriggerInputTypes.DAILY,hour:settings.hour,minute:settings.minute,...(Platform.OS==="android"?{channelId:"default"}:{})},
    });
    if(exerciseReminderOwner()!==owner){await Notifications.cancelScheduledNotificationAsync(id);return false;}
  }
  return true;
}
export function syncExerciseReminder(owner:string){return serial(()=>reconcile(owner));}
export function saveExerciseReminder(owner:string,value:ExerciseReminder,requestPermission=false){
  return serial(async()=>{
    if(!owner||exerciseReminderOwner()!==owner)throw Error("Account changed");
    if(!validReminderTime(value.hour,value.minute))throw Error("Use a valid time");
    await AsyncStorage.setItem(PREFIX+owner,JSON.stringify(value));
    return reconcile(owner,requestPermission);
  });
}
