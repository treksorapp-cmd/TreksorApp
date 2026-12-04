import {useEffect} from "react";
import {AppState,Platform} from "react-native";
import {useAuthStore} from "@/store/auth-store";
import {exerciseReminderOwner,syncExerciseReminder} from "@/lib/exercise-reminder";

export function useExerciseReminder(){
  useEffect(()=>{
    if(Platform.OS==="web")return;
    let active=true,lastOwner:string|undefined;
    const refresh=()=>{
      if(!active||!useAuthStore.persist.hasHydrated())return;
      const owner=exerciseReminderOwner();
      lastOwner=owner;
      void syncExerciseReminder(owner).catch(error=>console.warn("Exercise reminder sync failed",error));
    };
    const off=useAuthStore.subscribe(()=>{if(exerciseReminderOwner()!==lastOwner)refresh()});
    const hydrated=useAuthStore.persist.onFinishHydration(refresh);
    const app=AppState.addEventListener("change",state=>{if(state==="active")refresh()});
    // The existing notification permission request may finish after startup.
    const timer=setInterval(()=>{if(AppState.currentState==="active"&&exerciseReminderOwner())refresh()},60000);
    refresh();
    return()=>{active=false;off();hydrated();app.remove();clearInterval(timer)};
  },[]);
}
