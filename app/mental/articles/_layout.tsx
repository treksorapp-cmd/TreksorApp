import { colors } from "@/theme/architect";
import { Stack } from "expo-router";
export default function MindArticlesLayout(){return <Stack screenOptions={{gestureEnabled:true,fullScreenGestureEnabled:false,gestureDirection:"horizontal",headerShown:false,contentStyle:{backgroundColor:colors.background}}}/>;}
