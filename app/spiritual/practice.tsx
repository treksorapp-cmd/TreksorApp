import React,{useEffect,useRef,useState} from "react";
import {Audio} from "expo-av";
import {Alert,AppState,ScrollView,Text,TouchableOpacity,View} from "react-native";
import {router,useLocalSearchParams} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors,type,surface, layout } from "@/theme/architect";
import BodyPageHeading from "@/components/BodyPageHeading";
import {practices,recordPractice} from "@/lib/balance/practice";
import {useAuthStore} from "@/store/auth-store";
export default function Practice(){
 const {id}=useLocalSearchParams<{id:string}>(),p=practices.find(p=>p.id===id)||practices[0],insets=useSafeAreaInsets(),owner=useAuthStore(s=>s.user?.id);
 const [seconds,setSeconds]=useState(0),[running,setRunning]=useState(false),[saved,setSaved]=useState(false),[saving,setSaving]=useState(false);
 const music=useRef<Audio.Sound|null>(null),musicPending=useRef(false),musicGeneration=useRef(0);
 const elapsed=useRef(0),started=useRef<number|null>(null),sessionId=useRef(`practice-${Date.now()}-${Math.random().toString(36).slice(2)}`),duration=p.minutes*60;
 const current=()=>Math.min(duration,elapsed.current+(started.current===null?0:(Date.now()-started.current)/1000));
 function pause(){elapsed.current=current();started.current=null;setSeconds(elapsed.current);setRunning(false)}
 useEffect(()=>{const interval=setInterval(()=>{if(started.current!==null){const value=current();setSeconds(value);if(value>=duration)pause()}},200);const off=AppState.addEventListener('change',state=>{if(state!=="active")pause()});return()=>{clearInterval(interval);off.remove()}},[duration]);
 useEffect(()=>{pause();setSaved(false);elapsed.current=0;setSeconds(0);sessionId.current=`practice-${Date.now()}-${Math.random().toString(36).slice(2)}`},[owner,id]);
 useEffect(()=>{
  const generation=++musicGeneration.current;
  if(!running){void music.current?.pauseAsync().catch(()=>{});return}
  if(music.current){void music.current.playAsync().catch(()=>{});return}
  if(musicPending.current)return;
  musicPending.current=true;
  void (async()=>{
   let loaded:Audio.Sound|null=null;
   try{
    await Audio.setAudioModeAsync({allowsRecordingIOS:false,playsInSilentModeIOS:true,staysActiveInBackground:false,shouldDuckAndroid:true});
    const result=await Audio.Sound.createAsync(require("@/assets/audio/meditation-music.mp3"),{shouldPlay:false,isLooping:true,volume:0.32});
    loaded=result.sound;
    if(musicGeneration.current!==generation){await loaded.unloadAsync();return}
    music.current=loaded;
    await loaded.playAsync();
   }catch(error){console.warn("Practice ambient audio unavailable",error);if(loaded&&music.current!==loaded)await loaded.unloadAsync().catch(()=>{})}
   finally{musicPending.current=false}
  })();
 },[running,id]);
 useEffect(()=>()=>{musicGeneration.current++;const currentSound=music.current;music.current=null;void currentSound?.unloadAsync().catch(()=>{})},[]);

 async function save(){if(!owner||saving||saved)return;if(seconds<duration)return;setSaving(true);const expected=owner;try{await recordPractice(owner,{id:sessionId.current,practiceId:p.id,seconds:duration,completedAt:new Date().toISOString(),method:"timer"});if(useAuthStore.getState().user?.id===expected)setSaved(true)}catch{Alert.alert("Practice not saved yet","Your completed timer is still here. Tap Save again to retry.")}finally{setSaving(false)}}
 const remaining=Math.max(0,Math.ceil(duration-seconds)),step=Math.min(2,Math.floor(seconds/duration*3)),phase=Math.floor(seconds%8)<4?"Breathe in gently":"Breathe out gently",circle=180+(Math.sin(seconds/8*Math.PI*2-Math.PI/2)+1)*18;
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingTop:insets.top + layout.pageTop,paddingBottom:insets.bottom+35}}><BodyPageHeading title={p.title} trail={`BALANCE / ${p.kind}`} subtitle="Text-guided · quiet by design"/><View style={{padding:22,gap:20}}><View style={{...surface.card,alignItems:"center",gap:20,paddingVertical:30}}><Text style={type.eyebrow}>{seconds>=duration?"A MOMENT FOR YOURSELF":running?"PRACTICE IN PROGRESS":"AT YOUR OWN PACE"}</Text><View style={{height:225,justifyContent:"center",alignItems:"center"}}><View style={{width:p.kind==="Breathe"?circle:210,height:p.kind==="Breathe"?circle:210,borderRadius:130,backgroundColor:colors.goldSoft,borderColor:colors.gold,borderWidth:1,justifyContent:"center",alignItems:"center"}}><Text style={{...type.page,fontSize:42,lineHeight:58,includeFontPadding:false,fontVariant:["tabular-nums"],textAlign:"center",minWidth:145}}>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</Text><Text style={type.caption}>{p.kind==="Breathe"&&running?phase:seconds>=duration?"Complete":running?"Make room for stillness":"Ready when you are"}</Text></View></View><Text style={[type.body,{textAlign:"center",minHeight:100}]}>{p.steps[step]}</Text><Text style={[type.caption,{textAlign:"center"}]}>Breathe comfortably. There is no need to hold or force your breath. You may pause or stop at any time.</Text></View>
 {seconds<duration?<TouchableOpacity onPress={()=>{if(running)pause();else{started.current=Date.now();setRunning(true)}}} style={{...surface.card,backgroundColor:colors.gold,alignItems:"center",minHeight:52}}><Text style={{color:"#17120B",fontWeight:"700"}}>{running?"PAUSE":seconds?"CONTINUE":"BEGIN"}</Text></TouchableOpacity>:<TouchableOpacity disabled={saving||saved||!owner} onPress={save} style={{...surface.card,backgroundColor:colors.gold,alignItems:"center",minHeight:52}}><Text style={{color:"#17120B",fontWeight:"700"}}>{saved?"PRACTICE SAVED":saving?"SAVING…":!owner?"SIGN IN TO SAVE":"SAVE COMPLETED PRACTICE"}</Text></TouchableOpacity>}
 </View></ScrollView>
}
