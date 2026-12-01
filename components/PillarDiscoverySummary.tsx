import React from "react";
import {Text,TouchableOpacity,View,StyleSheet} from "react-native";
import {router} from "expo-router";
import Ionicons from "@/components/ui/BrandIcon";
import {useAuthStore} from "@/store/auth-store";
import {useNotificationStore} from "@/store/notification-store";
import {resolvePillar,type PillarKey} from "@/lib/pillar-navigation";
import {colors} from "@/theme/architect";
import type {Notice} from "@/lib/notification-inbox";

const categories:Record<PillarKey,{label:string;route:string;icon:React.ComponentProps<typeof Ionicons>["name"];match:(n:Notice)=>boolean}[]>={
 mind:[
  {label:"Articles",route:"/mental/articles",icon:"reader-outline",match:n=>n.kind==="article"||n.route.startsWith("/article/")||n.route.startsWith("/mental/articles")},
  {label:"Power thoughts",route:"/mental/thoughts",icon:"bulb-outline",match:n=>n.kind==="thought"||n.route.startsWith("/mental/thoughts")},
 ],
 body:[],balance:[],purpose:[]
};
const belonging=(n:Notice,pillar:PillarKey)=>n.kind!=="reminder"&&(n.kind==="thought"||n.kind==="article"||n.route.startsWith("/article/")?"mind":resolvePillar(n.route))===pillar;
const routeGroup=(route:string)=>route.split("?")[0];
export default function PillarDiscoverySummary({pillar}:{pillar:string}){
 const key=({Body:"body",Mind:"mind",Balance:"balance",Purpose:"purpose"} as Record<string,PillarKey>)[pillar];
 const account=useAuthStore(s=>s.user?.id);
 const inbox=useNotificationStore();
 if(!key||!inbox.ready||inbox.owner!==account)return null;
 const unread=inbox.items.filter(n=>!n.read&&belonging(n,key));
 if(!unread.length)return null;
 const groups: {label:string;route:string;icon:React.ComponentProps<typeof Ionicons>["name"];items:Notice[]}[] = [...categories[key].map(category=>({...category,items:unread.filter(category.match)}))];
 const assigned=new Set(groups.flatMap(g=>g.items.map(n=>n.id)));
 const rest=unread.filter(n=>!assigned.has(n.id));
 const byRoute=new Map<string,Notice[]>();
 for(const item of rest){const route=routeGroup(item.route);byRoute.set(route,[...(byRoute.get(route)||[]),item])}
 for(const [route,items] of byRoute){
  const label=route.startsWith("/spiritual/")?"Balance updates":route.startsWith("/purpose/")?"Purpose updates":route.startsWith("/body/")?"Body updates":route==="/mental"?"Mind updates":route.split("/").filter(Boolean).pop()?.replace(/-/g," ").replace(/^./,v=>v.toUpperCase())||"Other updates";
  groups.push({label,route,icon:"sparkles-outline",items});
 }
 return <View style={s.shell}>
  <View style={s.accent}/>
  <View style={s.header}>
   <View style={s.headerCopy}><Text style={s.eyebrow}>NEW TO EXPLORE</Text><Text style={s.title}>Your latest discoveries</Text><Text style={s.subtitle}>{unread.length} {unread.length===1?"update is":"updates are"} waiting for you</Text></View>
   <View style={s.total}><Text style={s.totalText}>{unread.length>99?"99+":unread.length}</Text></View>
  </View>
  <View style={s.items}>
   {groups.filter(group=>group.items.length>0).map(group=><TouchableOpacity key={group.route} accessibilityRole="button" accessibilityLabel={group.label+", "+group.items.length+" unread"} activeOpacity={.85} onPress={()=>router.push(group.route as any)} style={s.row}>
    <View style={s.icon}><Ionicons name={group.icon} size={19} color={colors.gold}/></View>
    <View style={s.rowCopy}><Text style={s.label}>{group.label}</Text><Text style={s.rowHint}>{group.items.length===1?"1 new item":group.items.length+" new items"}</Text></View>
    <View style={s.badge}><Text style={s.badgeText}>{group.items.length>99?"99+":group.items.length}</Text></View>
    <Ionicons name="chevron-forward" size={16} color={colors.secondary}/>
   </TouchableOpacity>)}
  </View>
 </View>;
}
const s=StyleSheet.create({
 shell:{backgroundColor:colors.surface,borderRadius:19,borderWidth:1,borderColor:colors.border,marginBottom:16,overflow:"hidden"},
 accent:{height:2,backgroundColor:colors.gold,opacity:.75},
 header:{flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:17,paddingTop:17,paddingBottom:15},
 headerCopy:{flex:1,minWidth:0},
 eyebrow:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.7},
 title:{color:colors.text,fontSize:19,fontWeight:"700",letterSpacing:-.35,marginTop:7},
 subtitle:{color:colors.secondary,fontSize:12,marginTop:5},
 total:{backgroundColor:"#FF3B30",borderRadius:15,minWidth:30,height:30,paddingHorizontal:7,alignItems:"center",justifyContent:"center"},
 totalText:{color:"#FFFFFF",fontWeight:"900",fontSize:12},
 items:{marginHorizontal:11,marginBottom:11,borderRadius:13,overflow:"hidden",backgroundColor:colors.background},
 row:{flexDirection:"row",alignItems:"center",gap:11,minHeight:62,paddingHorizontal:12,paddingVertical:10,borderBottomWidth:1,borderBottomColor:colors.border},
 icon:{width:36,height:36,borderRadius:11,backgroundColor:colors.goldSoft,alignItems:"center",justifyContent:"center"},
 rowCopy:{flex:1,minWidth:0,gap:3},
 label:{color:colors.text,fontSize:14,fontWeight:"700"},
 rowHint:{color:colors.secondary,fontSize:11},
 badge:{backgroundColor:"#FF3B30",borderRadius:11,minWidth:23,height:23,paddingHorizontal:6,alignItems:"center",justifyContent:"center"},
 badgeText:{color:"#FFFFFF",fontSize:11,fontWeight:"900"}
});
