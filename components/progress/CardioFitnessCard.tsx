import React,{useCallback,useRef,useState} from "react";
import {AppState,StyleSheet,Text,View} from "react-native";
import {useFocusEffect} from "expo-router";
import {useAuthStore} from "@/store/auth-store";
import {readCardioFitness,cardioFitnessAvailable} from "@/lib/ecosystem/health-native";
import {normalizeCardioFitness,type CardioFitnessSample} from "@/lib/ecosystem/cardio-fitness";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@/components/ui/BrandIcon";
import {colors,type} from "@/theme/architect";
export default function CardioFitnessCard({owner,reload}:{owner:string;reload:number}){
 const [rows,setRows]=useState<CardioFitnessSample[]>([]);
 const generation=useRef(0);
 useFocusEffect(useCallback(()=>{
  let alive=true;
  const refresh=async()=>{
   const version=++generation.current;
   try{
    const enabled=await AsyncStorage.getItem("treksor.cardio-fitness.v1."+owner);
    const result=enabled==="1"&&cardioFitnessAvailable()?normalizeCardioFitness(await readCardioFitness()):[];
    if(alive&&version===generation.current&&useAuthStore.getState().isAuthenticated&&useAuthStore.getState().user?.id===owner)setRows(result);
   }catch{if(alive&&version===generation.current)setRows([])}
  };
  if(owner)void refresh();
  const sub=AppState.addEventListener("change",state=>{if(state==="active"&&owner)void refresh()});
  return()=>{alive=false;generation.current++;sub.remove()};
 },[owner,reload]));
 if(!owner||!rows.length)return null;
 const latest=rows[0],previous=rows.find(row=>row.sourceId===latest.sourceId&&row.date<latest.date);
 const delta=previous?latest.value-previous.value:null;
 return <View style={s.card}>
  <View style={s.header}><Icon name="heart-outline" size={20} color={colors.gold}/><Text style={type.eyebrow}>CARDIO FITNESS</Text></View>
  <Text style={type.card}>VO₂ max</Text>
  <View style={s.row}><Text style={s.number}>{latest.value.toFixed(1)}</Text><Text style={type.caption}>mL/kg/min</Text></View>
  {delta!==null&&<Text style={type.caption}>{delta>=0?"+":""}{delta.toFixed(1)} vs. previous reading from the same source</Text>}
  <Text style={type.caption}>{new Date(latest.date).toLocaleDateString()} · {latest.sourceName} via Apple Health</Text>
  <Text style={type.caption}>An estimate of aerobic fitness. Not measured by Treksor.</Text>
 </View>;
}
const s=StyleSheet.create({card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:16,padding:16,gap:8,marginTop:12},header:{flexDirection:"row",alignItems:"center",gap:8},row:{flexDirection:"row",alignItems:"baseline",gap:9},number:{fontSize:34,fontWeight:"700",color:colors.gold,fontVariant:["tabular-nums"]}});
