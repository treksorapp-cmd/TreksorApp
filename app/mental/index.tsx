import React,{useCallback,useMemo} from "react";
import {Text,TouchableOpacity,View,StyleSheet} from "react-native";
import {Image} from "expo-image";
import {LinearGradient} from "expo-linear-gradient";
import {router,useFocusEffect} from "expo-router";
import Ionicons from "@/components/ui/BrandIcon";
import PremiumPillarScreen from "@/components/PremiumPillarScreen";
import {useArticleStore} from "@/store/article-store";
import UnreadBadge from "@/components/UnreadBadge";
import {articleUnreadCounts} from "@/lib/pillar-navigation";
import {colors,navyOverlay} from "@/theme/architect";

function LatestMindArticle(){
 const catalogue=useArticleStore(s=>s.articles);
 const articles=useMemo(()=>{const unique=new Map<string,(typeof catalogue)[string][number]>();for(const article of Object.values(catalogue).flat()){const previous=unique.get(article._id);unique.set(article._id,{...article,isRead:!!article.isRead||!!previous?.isRead});}return [...unique.values()]},[catalogue]);
 const unread=useMemo(()=>Object.values(articleUnreadCounts(catalogue)).reduce((total,count)=>total+count,0),[catalogue]);
 const fetchArticles=useArticleStore(s=>s.fetchArticles);
 const loading=useArticleStore(s=>s.loading);
 useFocusEffect(useCallback(()=>{void fetchArticles("category=all&page=1")},[fetchArticles]));
 const latest=useMemo(()=>[...articles].sort((a,b)=>{
  const ad=Date.parse(a.date||a.createdAt||"")||0,bd=Date.parse(b.date||b.createdAt||"")||0;
  return bd-ad||(Date.parse(b.createdAt||"")||0)-(Date.parse(a.createdAt||"")||0)||a._id.localeCompare(b._id);
 })[0],[articles]);
 return <View style={s.wrapper}>
  <View style={s.header}><Text style={s.heading}>New to Explore</Text></View>
  {latest?<TouchableOpacity accessibilityRole="button" accessibilityLabel={`Read ${latest.title}`} activeOpacity={.88} onPress={()=>router.push({pathname:"/mental/articles/[id]",params:{id:latest._id,category:latest.category}})} style={s.feature}>
    {latest.image?<Image source={{uri:latest.image.startsWith("http")?latest.image:`https://app.treksor.com/${latest.image.replace(/^\//,"")}`}} contentFit="cover" style={StyleSheet.absoluteFill}/>:<Image source={require("@/assets/images/mental-home-bg.jpeg")} contentFit="cover" style={StyleSheet.absoluteFill}/>}
    <LinearGradient colors={[navyOverlay(.1),navyOverlay(.72),navyOverlay(.97)]} locations={[0,.42,1]} style={StyleSheet.absoluteFill}/>
    <View style={s.featureBadges}><View style={s.imageLabel}><Text style={s.imageLabelText}>FEATURED READING</Text></View>{!latest.isRead&&<View style={s.newBadge}><Text style={s.newText}>NEW</Text></View>}</View>
    <View style={s.featureCopy}><Text style={s.title} numberOfLines={2}>{latest.title}</Text>
     {!!(latest.description||latest.body)&&<Text style={s.excerpt} numberOfLines={3}>{(latest.description||latest.body).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim()}</Text>}
     <View style={s.read}><Text style={s.readText}>READ ARTICLE</Text><Ionicons name="arrow-forward" color={colors.gold} size={17}/></View>
    </View>
   </TouchableOpacity>:<TouchableOpacity accessibilityRole="button" onPress={()=>router.push({pathname:"/mental/articles",params:{initialCategory:"All Articles",entry:String(Date.now())}})} style={s.empty}><Ionicons name="reader-outline" size={23} color={colors.gold}/><Text style={s.emptyText}>{loading?"Loading the latest article…":"Explore all articles"}</Text><Ionicons name="arrow-forward" color={colors.gold} size={18}/></TouchableOpacity>}
  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`View all articles${unread>0?`, ${unread} unread`:""}`} activeOpacity={.86} onPress={()=>router.push("/mental/articles")} style={s.all}><Text style={s.allText}>VIEW ALL ARTICLES</Text><UnreadBadge count={unread} label="unread articles"/><Ionicons name="arrow-forward" size={19} color={colors.background}/></TouchableOpacity>
 </View>;
}
export default function MindScreen(){
 return <PremiumPillarScreen title="Mind" subtitle="Make space for focus, clarity and growth." image={require("@/assets/images/mental-home-bg.jpeg")} actions={[
  {label:"Power thoughts",icon:"bulb-outline",href:"/mental/thoughts"},
  {label:"Life moments",icon:"images-outline",href:"/mind/moments"},
  {label:"My space",icon:"folder-open-outline",href:"/mental/myspace"},
 ]}>
  <LatestMindArticle/>
 </PremiumPillarScreen>;
}
const s=StyleSheet.create({
 wrapper:{marginBottom:19,gap:12},header:{flexDirection:"row",alignItems:"center",marginBottom:1},
 heading:{fontSize:21,fontWeight:"700",color:colors.text,marginTop:5},
 all:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:12,backgroundColor:colors.gold,borderRadius:12,minHeight:52,paddingVertical:14,paddingHorizontal:17},
 allText:{color:colors.background,fontSize:14,fontWeight:"800",letterSpacing:1.1},
 feature:{height:270,borderRadius:18,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:"rgba(215,184,119,.3)",justifyContent:"space-between",padding:17},
 featureBadges:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
 newBadge:{backgroundColor:"#FF3B30",borderRadius:8,paddingHorizontal:10,paddingVertical:7},
 newText:{color:"#FFFFFF",fontSize:12,fontWeight:"900",letterSpacing:.7},
 imageLabel:{alignSelf:"flex-start",backgroundColor:navyOverlay(.8),borderRadius:7,paddingHorizontal:9,paddingVertical:7},
 imageLabelText:{color:colors.gold,fontSize:11,fontWeight:"800",letterSpacing:1.3},
 featureCopy:{gap:7},title:{color:colors.text,fontSize:23,lineHeight:28,fontWeight:"700"},
 excerpt:{color:"#D6D4CF",fontSize:14,lineHeight:19},read:{flexDirection:"row",alignItems:"center",gap:9,marginTop:6},
 readText:{color:colors.gold,fontSize:12,fontWeight:"800",letterSpacing:1.2},
 empty:{minHeight:105,backgroundColor:colors.surface,borderRadius:16,padding:18,flexDirection:"row",alignItems:"center",gap:12},
 emptyText:{color:colors.text,fontSize:14,flex:1}
});
