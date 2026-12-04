
import { Article } from "@/types/article";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { colors,navyOverlay } from "@/theme/architect";
import { canonicalCategory } from "@/lib/content-publication";
import Icon from "@/components/ui/BrandIcon";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const ArticleCard = ({
  item,
  handleArticlePress,
}: {
  item: Article;
  handleArticlePress: (item: Article) => void;
}) => {
  // Construct full image URL
  const imageUrl = item.image?.startsWith("http") ? item.image : item.image ? `https://app.treksor.com/${item.image.replace(/^\//,"")}` : undefined;
  const excerpt=(item.description||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
  const category=canonicalCategory(item.category||"");

  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={item.title+(!item.isRead?", unread":"")} activeOpacity={0.85} onPress={()=>handleArticlePress(item)} style={styles.articleCard}>
      <View style={styles.imageContainer}>
        <Image source={imageUrl?{uri:imageUrl}:require("@/assets/images/mental-home-bg.jpeg")} style={StyleSheet.absoluteFill} contentFit="cover" transition={0}/>
        <LinearGradient colors={["transparent",navyOverlay(.42)]} style={StyleSheet.absoluteFill} pointerEvents="none"/>
        {!item.isRead&&<View pointerEvents="none" style={styles.unreadCount}><Text style={styles.unreadCountText}>1</Text></View>}
      </View>
      <View style={styles.textContent}>
        <Text numberOfLines={1} style={styles.category}>{category.toUpperCase()}{!item.isRead?" · NEW":""}</Text>
        <Text numberOfLines={3} style={styles.articleTitle}>{item.title}</Text>
        {!!excerpt&&<Text numberOfLines={2} style={styles.articleDescription}>{excerpt}</Text>}
        <View style={styles.readRow}><Text style={styles.readText}>READ ARTICLE</Text><Icon name="arrow-forward" size={15} color={colors.gold}/></View>
      </View>
    </TouchableOpacity>
  );
};

export default ArticleCard;

const styles=StyleSheet.create({
 articleCard:{width:"100%",minHeight:156,flexDirection:"row",borderRadius:16,overflow:"hidden",backgroundColor:colors.surface,borderWidth:1,borderColor:"rgba(215,184,119,.16)"},
 imageContainer:{width:"36%",alignSelf:"stretch",minHeight:156,backgroundColor:colors.surfaceRaised,overflow:"hidden"},
 textContent:{flex:1,minWidth:0,paddingHorizontal:13,paddingVertical:13,gap:6,justifyContent:"center"},
 unreadCount:{position:"absolute",top:9,right:9,minWidth:22,height:22,borderRadius:11,backgroundColor:"#FF3B30",alignItems:"center",justifyContent:"center",paddingHorizontal:4},
 unreadCountText:{color:"#FFFFFF",fontSize:13,fontWeight:"800"},
 category:{color:colors.gold,fontSize:12,fontWeight:"700",letterSpacing:.6},
 articleTitle:{fontSize:18,fontWeight:"600",color:colors.text,lineHeight:23,letterSpacing:-.2,includeFontPadding:false},
 articleDescription:{fontSize:14,color:colors.secondary,lineHeight:19},
 readRow:{flexDirection:"row",alignItems:"center",gap:6,marginTop:3},
 readText:{color:colors.gold,fontSize:12,fontWeight:"700",letterSpacing:.5},
});
