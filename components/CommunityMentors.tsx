import Ionicons from '@/components/ui/BrandIcon';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { openTreksorWeb } from '@/lib/treksor-links';
import { colors, surface, type } from '@/theme/architect';

export default function CommunityMentors() {
  return <View style={s.card}>
    <View style={s.heading}>
      <View style={surface.icon}><Ionicons name="people-outline" size={24} color={colors.gold}/></View>
      <View style={s.copy}><Text style={type.eyebrow}>PEOPLE HELPING PEOPLE</Text><Text style={type.section}>Mentor</Text></View>
    </View>
    <Text style={s.statement}>Something you know can open a door for someone else.</Text>
    <Text style={s.body}>Find someone to learn from, or apply to share your experience. From photography to financial literacy, start with what you want to learn or teach.</Text>
    <TouchableOpacity accessibilityRole="link" accessibilityLabel="Find a mentor or apply, opens Treksor web" onPress={() => void openTreksorWeb('community/mentors')} style={s.button}>
      <Text style={s.buttonText}>Explore mentors & apply</Text><Ionicons name="open-outline" size={18} color={colors.background}/>
    </TouchableOpacity>
    <Text style={s.caption}>Continue on Treksor web with your Treksor account. Mentor applications are reviewed before appearing in the directory.</Text>
  </View>;
}
const s = StyleSheet.create({
  card: {...surface.card, gap:10, padding:16, marginBottom:14},
  heading: {flexDirection:'row', alignItems:'center', gap:12},
  copy: {flex:1, gap:2},
  statement: {...type.card, fontSize:16, lineHeight:21},\n  body: {...type.body, fontSize:14, lineHeight:20},\n  caption: {...type.caption, fontSize:12, lineHeight:17},\n  button: {backgroundColor:colors.gold, borderRadius:13, minHeight:46, padding:12, flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:12},
  buttonText: {color:colors.background, fontSize:15, fontWeight:'600', flexShrink:1},
});
