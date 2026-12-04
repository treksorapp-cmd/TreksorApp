import React,{useCallback,useState} from "react";
import {Text,TouchableOpacity,View} from "react-native";
import {useFocusEffect} from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useAuthStore} from "@/store/auth-store";
import {cardioFitnessAvailable,requestCardioFitnessAccess,readCardioFitness} from "@/lib/ecosystem/health-native";
import {normalizeCardioFitness} from "@/lib/ecosystem/cardio-fitness";
import {colors,surface,type} from "@/theme/architect";
export default function CardioFitnessSettings({owner}:{owner:string}){
 const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
 const key="treksor.cardio-fitness.v1."+owner;
 useFocusEffect(useCallback(()=>{let alive=true;if(owner)void AsyncStorage.getItem(key).then(v=>{if(alive)setEnabled(v==="1")}).catch(()=>{if(alive)setStatus("Could not load preference.")});return()=>{alive=false}},[key,owner]));
 const available=cardioFitnessAvailable();
 async function change(){
  if(!owner||busy||!available)return;
  const current=()=>useAuthStore.getState().isAuthenticated&&useAuthStore.getState().user?.id===owner;
  setBusy(true);setStatus("");
  try{
   if(enabled){await AsyncStorage.removeItem(key);if(current()){setEnabled(false);setStatus("Cardio fitness hidden from Progress.")}return;}
   await requestCardioFitnessAccess();
   if(!current())return;
   const rows=normalizeCardioFitness(await readCardioFitness());
   if(!current())return;
   await AsyncStorage.setItem(key,"1");
   if(current()){setEnabled(true);setStatus(rows.length?"Available in Progress.":"No readings returned yet. Check Cardio Fitness permissions and measurements in Apple Health.")}
  }catch{if(current())setStatus("Unable to read cardio fitness. Check Apple Health settings and try again.")}
  finally{if(current())setBusy(false)}
 }
 if(!owner)return null;
 return <View style={{...surface.card,gap:10}}><Text style={type.eyebrow}>OPTIONAL · APPLE HEALTH</Text><Text style={type.card}>Cardio fitness · VO₂ max</Text><Text style={type.caption}>Show your latest available reading in Progress. Read-only, on this iPhone; never uploaded to your Treksor account.</Text>
 {!available?<Text style={type.caption}>Requires an updated Health-enabled iPhone build.</Text>:<TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>void change()} style={{minHeight:44,justifyContent:"center",opacity:busy?.5:1}}><Text style={{color:colors.gold,fontSize:14,fontWeight:"700"}}>{busy?"Checking…":enabled?"Hide cardio fitness":"Enable cardio fitness"}</Text></TouchableOpacity>}
 {!!status&&<Text accessibilityLiveRegion="polite" style={type.caption}>{status}</Text>}</View>;
}
