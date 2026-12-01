import React,{useCallback,useEffect,useRef,useState} from "react";
import { AccessibilityInfo,Animated,StyleSheet,Text,TouchableOpacity } from "react-native";
import Ionicons from "@/components/ui/BrandIcon";
import { colors } from "@/theme/architect";
import { playReadConfirmationSound } from "@/lib/read-confirmation";
import { useAuthStore } from "@/store/auth-store";

type ReadOutcome=boolean|{saved:boolean;synced:boolean};
export default function ReadConfirmationButton({isRead,onMarkRead,large=false}:{isRead:boolean;onMarkRead:()=>Promise<ReadOutcome>;large?:boolean}){
  const account=useAuthStore(state=>state.user?.id),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false),[syncPending,setSyncPending]=useState(false);
  const scale=useRef(new Animated.Value(1)).current,previousRead=useRef(isRead);
  const animateCheck=useCallback(async()=>{if(await AccessibilityInfo.isReduceMotionEnabled())return;Animated.sequence([Animated.spring(scale,{toValue:1.14,useNativeDriver:true,speed:25}),Animated.spring(scale,{toValue:1,useNativeDriver:true,speed:22})]).start()},[scale]);
  useEffect(()=>{if(isRead&&!previousRead.current){setConfirmed(true);void animateCheck()}previousRead.current=isRead},[isRead,animateCheck]);
  const mark=async()=>{
    if(isRead||busy)return;
    setBusy(true);
    try{const result=await onMarkRead(),saved=typeof result==="boolean"?result:result.saved;if(saved){setConfirmed(true);setSyncPending(typeof result!=="boolean"&&!result.synced);void animateCheck();void playReadConfirmationSound(account)}}catch{}finally{setBusy(false)}
  };
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{disabled:isRead||busy,checked:isRead}} disabled={isRead||busy} onPress={()=>void mark()} activeOpacity={0.78} style={[styles.button,large&&styles.large,isRead&&styles.done]}>
    <Animated.View style={{transform:[{scale}]}}><Ionicons name={isRead||confirmed?"checkmark-circle":"checkmark-circle-outline"} size={large?19:16} color={isRead||confirmed?colors.success:colors.gold}/></Animated.View>
    <Text style={[styles.label,large&&styles.largeLabel,(isRead||confirmed)&&styles.doneLabel]}>{busy?"Saving…":isRead||confirmed?(syncPending?"Read · sync pending":"Read"):"Mark as read"}</Text>
  </TouchableOpacity>;
}
const styles=StyleSheet.create({button:{minHeight:42,paddingHorizontal:12,borderRadius:11,borderWidth:1,borderColor:colors.border,backgroundColor:colors.glass,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7,alignSelf:"flex-start"},large:{minHeight:50,alignSelf:"stretch",borderRadius:15},done:{backgroundColor:"rgba(172,214,192,.08)"},label:{fontSize:12,fontWeight:"700",color:colors.text},largeLabel:{fontSize:15},doneLabel:{color:colors.success}});
