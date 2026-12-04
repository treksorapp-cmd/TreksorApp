import BodyPageHeading from "@/components/BodyPageHeading";
import NutritionArtwork from "@/components/nutrition/NutritionArtwork";
import {Nutritions} from "@/mock/nutrition";
import {router,useLocalSearchParams,type Href} from "expo-router";
import Ionicons from '@/components/ui/BrandIcon';
import {ScrollView,StyleSheet,Text,TouchableOpacity,View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors,type as typography, layout } from "@/theme/architect";
export default function NutritionCategory(){
 const {type}=useLocalSearchParams<{type:string}>(),insets=useSafeAreaInsets(),category=Nutritions[type==="supplements"?"supplements":"beverages"];
 return <ScrollView style={s.screen} contentContainerStyle={{padding:22,paddingTop:insets.top + layout.pageTop,paddingBottom:insets.bottom+40}}><BodyPageHeading title={category.headerTitle} trail="BODY / NUTRITION" subtitle={type==="supplements"?"Learn about your options, one at a time.":"A moment to prepare. A ritual to return to."} style={{paddingHorizontal:0}}/><View style={s.list}>{category.data.map((item,index)=><TouchableOpacity key={item.id} accessibilityRole="button" accessibilityLabel={`Open ${item.name}`} onPress={()=>router.push(`${category.route}?id=${encodeURIComponent(String(item.id))}` as Href)} activeOpacity={.86} style={s.card}>
  <NutritionArtwork source={item.backgroundImage} label={item.name} height={122} cover position={type==="beverages"?(item.id==="green-tonic"?"green-tonic-crop":item.id==="electro-boost"?"electro-boost-crop":"upper-middle"):"top"} brighten={type==="beverages"}/>
  <View style={s.cardCopy}>
    <View style={{flex:1}}><Text style={s.eyebrow}>{type==="supplements"?"SUPPLEMENT":"RITUAL"} {String(index+1).padStart(2,"0")}</Text><Text style={s.title}>{item.name.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())}</Text><Text style={s.note}>{"quantity" in item?item.quantity.replace(/[()]/g,""):"Overview & references"}</Text></View>
    <Ionicons name="arrow-forward" size={20} color={colors.gold}/>
  </View>
</TouchableOpacity>)}</View></ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},list:{gap:10,marginTop:15},card:{borderRadius:18,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},cardCopy:{backgroundColor:colors.surface,paddingHorizontal:16,paddingVertical:9,minHeight:65,flexDirection:"row",alignItems:"center",gap:12},eyebrow:{...typography.eyebrow,fontSize:14,lineHeight:18},title:{...typography.card,marginTop:7,fontSize:18,lineHeight:24},note:{...typography.caption,marginTop:7}});
