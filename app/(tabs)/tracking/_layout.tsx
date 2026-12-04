import { colors } from "@/theme/architect";
import {Stack} from "expo-router";
export default function ProgressLayout(){return <Stack screenOptions={{gestureEnabled:true,fullScreenGestureEnabled:false,gestureDirection:"horizontal",headerShown:false,animation:'none',contentStyle:{backgroundColor:colors.background}}}/>;}
