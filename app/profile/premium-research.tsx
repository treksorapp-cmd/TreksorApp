import PremiumInterestCard from "@/components/PremiumInterestCard";
import BodyPageHeading from "@/components/BodyPageHeading";
import { colors, layout } from "@/theme/architect";
import React from "react";
import { ScrollView, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function PremiumResearchScreen(){
 const insets=useSafeAreaInsets();
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{paddingHorizontal:20,paddingTop:insets.top+layout.pageTop,paddingBottom:insets.bottom+42}}>
   <BodyPageHeading title="Shape Treksor" trail="OPTIONAL FEEDBACK" subtitle="Tell us what would earn a place in your daily routine." style={{paddingHorizontal:0}}/>
   <Text style={{color:colors.muted,fontSize:13,lineHeight:20,marginTop:14,marginBottom:8}}>This is product research, not a subscription or purchase. Nothing is charged.</Text>
   <PremiumInterestCard/>
 </ScrollView>;
}
