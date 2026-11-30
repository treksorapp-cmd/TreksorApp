import Ionicons from '@/components/ui/BrandIcon';
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { openTreksorWeb } from "@/lib/treksor-links";
import { colors, surface, type } from "@/theme/architect";
const connections = [
    { title: "Find your people", description: "Explore groups and shared activities.", icon: "people-outline", route: "community/groups" },
    { title: "Start one to one", description: "A quieter way to make a connection.", icon: "chatbubbles-outline", route: "community/one-to-one" },
] as const;
export default function CommunityConnections({city = ""}: {city?: string}) {
    return <View style={styles.section}>
  <Text style={styles.title}>Connection, at your pace</Text>
  <Text style={styles.caption}>Groups and one-to-one connections in {city || "your city"}.</Text>
  {connections.map(item => <TouchableOpacity key={item.route} accessibilityRole="link" accessibilityLabel={`${item.title}, opens Treksor web`} onPress={() => void openTreksorWeb(`${item.route}?city=${encodeURIComponent(city)}`)} style={styles.card}>
    <View style={styles.icon}><Ionicons name={item.icon} size={22} color={colors.gold}/></View>
    <View style={styles.copy}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.description}>{item.description}</Text></View>
    <Ionicons name="open-outline" size={17} color={colors.muted}/>
  </TouchableOpacity>)}
    </View>;
}
const styles = StyleSheet.create({ section: { marginVertical: 16, gap: 9 }, title: { ...type.section, lineHeight: 24 }, caption: { ...type.caption, fontSize: 13, lineHeight: 18 }, card: { ...surface.card, padding: 13, flexDirection: "row", alignItems: "center", gap: 12 }, icon: surface.icon, copy: { flex: 1, minWidth: 0 }, cardTitle: { ...type.card, fontSize: 16, lineHeight: 21 }, description: { ...type.caption, fontSize: 13, lineHeight: 18, marginTop: 2 } });
