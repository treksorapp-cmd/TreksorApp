import { colors } from "@/theme/architect";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

/** Position the product deliberately: portrait assets have large dark lower sections. */
export default function NutritionArtwork({source,label,height=270,cover=false,position="center",brighten=false}:{source:number;label:string;height?:number;cover?:boolean;position?:"center"|"top"|"bottom"|"upper-middle"|"green-tonic-crop"|"electro-boost-crop"|"electro-boost-detail-crop";brighten?:boolean}){
  return <View style={[s.frame,{height}]}>
    <Image source={source} accessibilityLabel={label} accessible contentFit={cover?"cover":"contain"} contentPosition={position==="electro-boost-detail-crop"?{top:"5%",left:"50%"}:position==="green-tonic-crop"?{top:"34%",left:"50%"}:position==="electro-boost-crop"?{top:"10%",left:"50%"}:position==="upper-middle"?{top:"21%",left:"50%"}:position} transition={120} style={StyleSheet.absoluteFill}/>
    {brighten&&<View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:"rgba(255,255,255,0.085)"}]}/>}
  </View>;
}
const s=StyleSheet.create({frame:{width:"100%",overflow:"hidden",borderRadius:16,backgroundColor:colors.background}});
