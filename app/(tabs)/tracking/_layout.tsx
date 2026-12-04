import { colors } from "@/theme/architect";
import {Stack} from "expo-router";
export default function ProgressLayout(){return <Stack screenOptions={{headerShown:false,animation:'none',contentStyle:{backgroundColor:colors.background}}}/>;}
