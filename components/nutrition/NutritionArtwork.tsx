import { colors, navyOverlay } from "@/theme/architect";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

/** Frame the actual product instead of enlarging portrait assets beyond the viewport. */
export default function NutritionArtwork({source,label,height=270,cover=false}:{source:number;label:string;height?:number;cover?:boolean}){
  return <View style={[s.frame,{height}]}>
    <Image source={source} accessibilityLabel={label} accessible contentFit={cover?"cover":"contain"} contentPosition="top center" transition={120} style={StyleSheet.absoluteFill}/>
    <LinearGradient pointerEvents="none" colors={["transparent",navyOverlay(0.08),colors.background]} locations={[0,.82,1]} style={StyleSheet.absoluteFill}/>
  </View>;
}
const s=StyleSheet.create({frame:{width:"100%",overflow:"hidden",borderRadius:18,backgroundColor:colors.background,borderWidth:1,borderColor:"rgba(215,184,119,.16)"}});
