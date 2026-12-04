import React,{useCallback,useState,useRef} from "react";
import {AppState,Linking,Platform,StyleSheet,Switch,Text,TextInput,TouchableOpacity,View} from "react-native";
import {useFocusEffect} from "expo-router";
import Icon from "@/components/ui/BrandIcon";
import {colors,type} from "@/theme/architect";
import {DEFAULT_EXERCISE_REMINDER,readExerciseReminder,saveExerciseReminder,syncExerciseReminder,validReminderTime,type ExerciseReminder} from "@/lib/exercise-reminder";

const timeText=(v:ExerciseReminder)=>String(v.hour).padStart(2,"0")+":"+String(v.minute).padStart(2,"0");
export default function ExerciseReminderSettings({owner}:{owner:string}){
  const [open,setOpen]=useState(false),[value,setValue]=useState(DEFAULT_EXERCISE_REMINDER),[time,setTime]=useState(timeText(DEFAULT_EXERCISE_REMINDER));
  const [ready,setReady]=useState(false),[scheduled,setScheduled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const current=useRef(owner);current.current=owner;
  useFocusEffect(useCallback(()=>{
    let alive=true;
    setReady(false);setError("");
    const refresh=async()=>{
      try{
        const saved=await readExerciseReminder(owner);
        const active=await syncExerciseReminder(owner);
        if(alive&&current.current===owner){setValue(saved);setTime(timeText(saved));setScheduled(active);setReady(true);}
      }catch{if(alive)setError("Could not load reminder settings. Reopen Progress to retry.");}
    };
    if(owner&&Platform.OS!=="web")void refresh();
    const app=AppState.addEventListener("change",state=>{if(state==="active"&&owner)void refresh()});
    return()=>{alive=false;app.remove()};
  },[owner]));
  async function save(next:ExerciseReminder,ask=false){
    if(busy||!ready)return;
    setBusy(true);setError("");
    try{
      const active=await saveExerciseReminder(owner,next,ask);
      if(current.current!==owner)return;
      setValue(next);setTime(timeText(next));setScheduled(active);
    }catch{
      if(current.current!==owner)return;
      try{const saved=await readExerciseReminder(owner);setValue(saved);setTime(timeText(saved))}catch{}
      setScheduled(false);setError("Could not update the reminder. Please try again.");
    }finally{if(current.current===owner)setBusy(false)}
  }
  const saveTime=()=>{
    const match=/^(\d{1,2}):(\d{2})$/.exec(time.trim());
    if(!match||!validReminderTime(Number(match[1]),Number(match[2]))){setError("Enter a time in 24-hour format, e.g. 20:00.");return;}
    void save({...value,hour:Number(match[1]),minute:Number(match[2])});
  };
  if(!owner||Platform.OS==="web")return null;
  return <View style={s.card}>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>setOpen(v=>!v)} style={s.row}>
      <Icon name="notifications-outline" size={20} color={colors.background}/>
      <View style={s.flex}><Text style={s.title}>Daily activity reminder</Text><Text style={s.headerCaption}>{!ready?"Checking settings…":!value.enabled?"Off":scheduled?timeText(value)+" · Every day":"Notifications not scheduled"}</Text></View>
      <Icon name={open?"chevron-up":"chevron-down"} size={18} color={colors.background}/>
    </TouchableOpacity>
    {open&&<View style={s.details}>
      <View style={s.row}><Text style={[type.body,s.flex]}>Remind me every evening</Text><Switch accessibilityLabel="Daily activity reminder" value={value.enabled} disabled={!ready||busy} onValueChange={enabled=>void save({...value,enabled},enabled)} trackColor={{true:colors.gold,false:colors.surfaceRaised}}/></View>
      <Text style={type.caption}>Choose your local time (24-hour format).</Text>
      <View style={s.row}><TextInput accessibilityLabel="Reminder time in hours and minutes" value={time} onChangeText={setTime} editable={ready&&!busy} placeholder="20:00" placeholderTextColor={colors.muted} maxLength={5} autoCorrect={false} returnKeyType="done" onSubmitEditing={saveTime} style={s.input}/><TouchableOpacity accessibilityRole="button" disabled={!ready||busy} onPress={saveTime} style={s.save}><Text style={s.saveText}>{busy?"Saving…":"Save time"}</Text></TouchableOpacity></View>
      {ready&&value.enabled&&!scheduled&&!error&&<TouchableOpacity accessibilityRole="button" onPress={()=>void Linking.openSettings().catch(()=>setError("Open your phone settings to allow notifications."))}><Text style={s.link}>Allow notifications in phone settings</Text></TouchableOpacity>}
      {!!error&&<Text accessibilityLiveRegion="polite" style={{color:colors.danger,fontSize:14}}>{error}</Text>}
      <Text style={type.caption}>You can turn this off at any time. Rest days are welcome.</Text>
    </View>}
  </View>;
}
const s=StyleSheet.create({
 card:{backgroundColor:colors.gold,borderWidth:1,borderColor:colors.gold,borderRadius:16,padding:14,marginTop:8},
 row:{flexDirection:"row",alignItems:"center",gap:10,minHeight:44},flex:{flex:1},
 title:{color:colors.background,fontSize:15,fontWeight:"700"},headerCaption:{...type.caption,color:"#292319"},details:{gap:10,padding:12,backgroundColor:colors.surface,borderRadius:12,marginTop:8},
 input:{flex:1,minHeight:44,color:colors.text,backgroundColor:colors.background,borderWidth:1,borderColor:colors.border,borderRadius:10,paddingHorizontal:12,fontSize:16},
 save:{backgroundColor:colors.gold,borderRadius:10,minHeight:44,paddingHorizontal:18,justifyContent:"center"},saveText:{color:colors.background,fontSize:14,fontWeight:"700"},link:{color:colors.gold,fontSize:14,fontWeight:"600",paddingVertical:6},
});
