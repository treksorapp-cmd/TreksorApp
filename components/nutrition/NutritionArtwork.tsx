import { colors } from "@/theme/architect";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

/** Position the product deliberately: portrait assets have large dark lower sections. */
export default function NutritionArtwork({source,label,height=270,cover=false,position="center",brighten=false}:{source:number;label:string;height?:number;cover?:boolean;position?:"center"|"top"|"bottom";brighten?:boolean}){
  return <View style={[s.frame,{height}]}>
    <Image source={source} accessibilityLabel={label} accessible contentFit={cover?"cover":"contain"} contentPosition={position==="top"?{top:0,left:"50%"}:position==="bottom"?{bottom:0,left:"50%"}:"center"} transition={120} style={StyleSheet.absoluteFill}/>
    {brighten&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:"rgba(255,255,255,0.085)"}]}/>}
  </View>;
}
const s=StyleSheet.create({frame:{width:"100%",overflow:"hidden",borderRadius:16,backgroundColor:colors.background}});
