import { colors, navyOverlay } from "@/theme/architect";
import React, {useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,AppState,StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {useIsFocused} from "@react-navigation/native";
import Ionicons from '@/components/ui/BrandIcon';
import {useVideoPlayer,VideoView} from "expo-video";
import {Image} from "expo-image";
import {cachedExercisePhoto,preloadExercisePhoto} from "@/lib/exercise-photo";
import {cachedExerciseVideo,resolveExerciseVideo} from "@/lib/exercise-video";

type Props={exerciseId:string;videoUrl?:string;videoPath?:string|null;muscleGroup?:string;active?:boolean;loadEnabled?:boolean};
export default function ExerciseVideo({exerciseId,videoUrl,videoPath,muscleGroup,active=true,loadEnabled=true}:Props){
 const [showMuscles,setShowMuscles]=useState(false);
 const [photoUrl,setPhotoUrl]=useState<string|null>(()=>cachedExercisePhoto(exerciseId)),[photoError,setPhotoError]=useState(false),[photoRetry,setPhotoRetry]=useState(0),[photoLoading,setPhotoLoading]=useState(false);
 const focused=useIsFocused(),[foreground,setForeground]=useState(AppState.currentState==="active"),[url,setUrl]=useState<string|null>(()=>cachedExerciseVideo(exerciseId,videoPath)),[loading,setLoading]=useState(true),[error,setError]=useState(""),[paused,setPaused]=useState(false),[retry,setRetry]=useState(0);
 const shouldPlay=loadEnabled&&active&&focused&&foreground&&!paused&&!showMuscles,playRef=useRef(shouldPlay),refreshAttempt=useRef(false);
 playRef.current=shouldPlay;
 const player=useVideoPlayer(null,p=>{p.loop=true;p.muted=true;p.audioMixingMode="mixWithOthers";p.bufferOptions={preferredForwardBufferDuration:2,minBufferForPlayback:.25,waitsToMinimizeStalling:false}});
 const refresh=useCallback(()=>{refreshAttempt.current=false;setError("");setLoading(true);setPaused(false);setRetry(n=>n+1)},[]);
 useEffect(()=>{
  if(!exerciseId||!loadEnabled)return;
  let alive=true;
  const cached=cachedExercisePhoto(exerciseId);
  if(cached){setPhotoUrl(cached);setPhotoLoading(false);return;}
  setPhotoLoading(true);
  void preloadExercisePhoto(exerciseId).then(value=>{if(alive){setPhotoUrl(value);setPhotoError(false);setPhotoLoading(false)}}).catch(()=>{if(alive){setPhotoLoading(false);if(showMuscles)setPhotoError(true)}});
  return()=>{alive=false};
 },[exerciseId,loadEnabled,photoRetry]);
 useEffect(()=>{
  if(!showMuscles||!exerciseId||photoUrl)return;
  let alive=true;setPhotoLoading(true);setPhotoError(false);
  void preloadExercisePhoto(exerciseId,photoRetry>0).then(value=>{if(alive){setPhotoUrl(value);setPhotoLoading(false)}}).catch(()=>{if(alive){setPhotoError(true);setPhotoLoading(false)}});
  return()=>{alive=false};
 },[showMuscles,exerciseId,photoUrl,photoRetry]);

 useEffect(()=>{const subscription=AppState.addEventListener("change",state=>setForeground(state==="active"));return()=>subscription.remove()},[]);
 useEffect(()=>{if(!loadEnabled){setUrl(null);return}let alive=true;setLoading(!cachedExerciseVideo(exerciseId,videoPath));setError("");setPaused(false);
   const cached=cachedExerciseVideo(exerciseId,videoPath);if(cached)setUrl(cached);
   void resolveExerciseVideo(exerciseId,videoPath,videoUrl,retry>0).then(value=>{if(alive)setUrl(value)}).catch(()=>{if(alive){setError("This demonstration could not load. Check your connection and retry.");setLoading(false)}});
   return()=>{alive=false};
 },[exerciseId,videoPath,videoUrl,retry,loadEnabled]);
 useEffect(()=>{const listener=player.addListener("statusChange",({status})=>{
   setLoading(status==="loading"||status==="idle");
   if(status==="readyToPlay"){setError("");if(playRef.current)player.play()}
   if(status==="error"){
     if(!refreshAttempt.current){refreshAttempt.current=true;setRetry(n=>n+1)}
     else setError("Playback is unavailable. Tap retry to reconnect.");
   }
 });return()=>listener.remove()},[player]);
 useEffect(()=>{if(!url){void player.replaceAsync(null).catch(()=>{});return}let alive=true;setLoading(true);
   void player.replaceAsync({uri:url,useCaching:true,contentType:"progressive"}).then(()=>{if(alive&&playRef.current)player.play()}).catch(()=>{if(alive){setError("Unable to play this demonstration.");setLoading(false)}});
   return()=>{alive=false;try{player.pause()}catch{}};
 },[url,player,retry]);
 useEffect(()=>{try{if(shouldPlay&&url)player.play();else player.pause()}catch{}},[player,shouldPlay,url]);

 return <View style={s.wrap}>
   <View style={s.frame}><VideoView player={player} style={s.video} nativeControls={false} contentFit="cover" allowsFullscreen={false}/>
     {showMuscles&&<View style={s.musclePanel}>{photoUrl&&!photoError?<Image source={{uri:photoUrl}} style={StyleSheet.absoluteFillObject} contentFit="contain" cachePolicy="disk" transition={0} onError={()=>setPhotoError(true)}/>:<><Ionicons name="body-outline" size={38} color="#D7B877"/><Text style={s.muscleTitle}>{muscleGroup||"MUSCLE GUIDE"}</Text><Text style={s.muscleNote}>{photoError?"Photo could not load. Tap retry.":photoLoading?"Preparing muscle guide…":"Preparing photo…"}</Text>{photoError&&<TouchableOpacity accessibilityRole="button" onPress={()=>{setPhotoUrl(null);setPhotoRetry(value=>value+1)}} style={s.retry}><Text style={s.retryText}>RETRY PHOTO</Text></TouchableOpacity>}</>}</View>}
     {!showMuscles&&loading&&!error&&<View pointerEvents="none" style={s.overlay}><ActivityIndicator color="#D7B877"/><Text style={s.note}>Preparing your demonstration…</Text></View>}
     {!showMuscles&&!!error&&<View style={s.overlay}><Ionicons name="cloud-offline-outline" color="#D7B877" size={28}/><Text style={s.note}>{error}</Text><TouchableOpacity onPress={refresh} accessibilityRole="button" style={s.retry}><Text style={s.retryText}>RETRY VIDEO</Text></TouchableOpacity></View>}
   </View>
   <View style={s.controls}><View style={{flex:1}}><Text style={s.label}>MOVEMENT GUIDE</Text><Text style={s.caption}>{showMuscles?"Muscles involved in this movement.":"Watch the form. Find your rhythm."}</Text></View><TouchableOpacity accessibilityRole="button" accessibilityLabel={showMuscles?"Show exercise video":"Show muscle guide"} onPress={()=>setShowMuscles(value=>!value)} style={s.control}><Ionicons name={showMuscles?"videocam-outline":"image-outline"} size={21} color="#D7B877"/></TouchableOpacity><TouchableOpacity accessibilityLabel={paused?"Play demonstration":"Pause demonstration"} disabled={showMuscles} onPress={()=>setPaused(!paused)} style={[s.control,showMuscles&&{opacity:.35}]}><Ionicons name={paused?"play":"pause"} size={20} color="#D7B877"/></TouchableOpacity></View>
 </View>;
}
const s=StyleSheet.create({wrap:{marginTop:8,borderRadius:15,overflow:"hidden",borderWidth:1,borderColor:"rgba(215,184,119,.18)",backgroundColor:colors.surface},frame:{width:"100%",aspectRatio:1.65,overflow:"hidden",borderTopLeftRadius:14,borderTopRightRadius:14,backgroundColor:colors.surface},video:{...StyleSheet.absoluteFillObject,borderTopLeftRadius:14,borderTopRightRadius:14,overflow:"hidden"},musclePanel:{...StyleSheet.absoluteFillObject,backgroundColor:colors.surface,alignItems:"center",justifyContent:"center",padding:18,gap:10},muscleTitle:{color:"#D7B877",fontSize:19,fontWeight:"800",textAlign:"center"},muscleNote:{color:"#ABA59B",fontSize:14,textAlign:"center"},overlay:{...StyleSheet.absoluteFillObject,alignItems:"center",justifyContent:"center",padding:22,backgroundColor:navyOverlay(0.75)},note:{color:"#C9C2B7",textAlign:"center",fontSize:14,lineHeight:19,marginTop:12},controls:{paddingHorizontal:13,paddingTop:7,paddingBottom:13,flexDirection:"row",alignItems:"center",gap:5},label:{color:"#D7B877",fontSize:13,fontWeight:"800",letterSpacing:.7},caption:{color:"#A6A7AA",fontSize:14,lineHeight:18,marginTop:1},control:{width:38,height:38,alignItems:"center",justifyContent:"center"},retry:{padding:13,marginTop:13,borderRadius:10,backgroundColor:"#D7B877"},retryText:{color:"#15120C",fontSize:13,fontWeight:"800"}});
