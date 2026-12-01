import { colors } from "@/theme/architect";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

/** Unobstructed photography. The parent decides whether to crop or contain. */
export default function NutritionArtwork({source,label,height=270,cover=false}:{source:number;label:string;height?:number;cover?:boolean}){
  return <View style={[s.frame,{height}]}>
    <Image source={source} accessibilityLabel={label} accessible contentFit={cover?"cover":"contain"} contentPosition="center" transition={120} style={StyleSheet.absoluteFill}/>
  </View>;
}
const s=StyleSheet.create({frame:{width:"100%",overflow:"hidden",borderRadius:16,backgroundColor:colors.background}});
