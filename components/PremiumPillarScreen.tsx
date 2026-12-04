import PillarUpdates from "@/components/PillarUpdates";
import Ionicons from '@/components/ui/BrandIcon';
import Button from "@/components/ui/Button";
import PillarMenuScreen from "@/components/PillarMenuScreen";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors } from "@/theme/architect";
type Action = {
    label: string;
    icon: React.ComponentProps<typeof Ionicons>["name"];
    href: Href;
};
type Props = {
    title: string;
    subtitle: string;
    image: number;
    actions: Action[];
    children?: React.ReactNode;
};
export default function PremiumPillarScreen({ title, subtitle, image, actions, children }: Props) {
    const trail = title === "Body" ? "YOUR FOUNDATION" : title === "Mind" ? "CLARITY & GROWTH" : title === "Balance" ? "STILLNESS & PRESENCE" : "DIRECTION & INTENTION";
    return <PillarMenuScreen title={title} trail={trail} image={image} subtitle={subtitle} compactHeader>
    {children}
    {title === "Purpose" ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Find a mentor or become a mentor in Treksor Community" onPress={() => router.push("/(tabs)/community")} style={styles.membership}>
      <Text style={styles.membershipEyebrow}>TREKSOR MEMBERSHIP · PEOPLE HELPING PEOPLE</Text>
      <Text style={styles.membershipTitle}>Find a mentor. Become a mentor.</Text>
      <Text style={styles.membershipCopy}>Connect with people who can guide your next step — or share your experience to help someone else grow.</Text>
      <View style={styles.membershipLink}><View style={styles.membershipLinkIcon}><Ionicons name="people-outline" size={20} color="#20180B"/></View><Text style={styles.membershipLinkText}>EXPLORE MENTORSHIP</Text><Ionicons name="arrow-forward" size={21} color="#20180B"/></View>
    </TouchableOpacity> : title === "Mind" ? null : <PillarUpdates pillar={title}/>}
    {actions.map(action => <Button borderless key={action.label} onPress={() => router.push(action.href)} iconName={action.icon}>{action.label}</Button>)}
    {title !== "Purpose" && <View style={styles.bridge}>
      <Text style={styles.eyebrow}>PART OF YOUR DAILY PRACTICE</Text>
      <Text style={styles.copy}>Every pillar connects back to Today. Your recorded actions help you choose what comes next.</Text>
      <View style={styles.links}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Return to Today" onPress={() => router.push("/(tabs)/home")} style={styles.link}><Text style={styles.linkText}>TODAY</Text><Ionicons name="arrow-forward" size={15} color={colors.gold}/></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={"Discuss " + title + " with Guide"} onPress={() => router.push({ pathname: "/(tabs)/chat", params: { draft: "Help me turn my " + title + " practice into one realistic next action. Ask me a question before making assumptions about my progress." } })} style={styles.link}><Text style={styles.linkText}>GUIDE</Text><Ionicons name="arrow-forward" size={15} color={colors.gold}/></TouchableOpacity>
      </View>
    </View>}
  </PillarMenuScreen>;
}

const styles = StyleSheet.create({
  membership: { backgroundColor: colors.surface, borderColor: colors.gold, borderWidth: 1, borderRadius: 16, paddingHorizontal: 22, paddingVertical: 26, gap: 11, marginTop: 20, marginBottom: 14 },
  membershipLink: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14, backgroundColor: colors.gold, borderRadius: 13, paddingVertical: 12, paddingHorizontal: 14, minHeight: 59 },
  membershipLinkIcon: { width: 35, height: 35, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(32,24,11,.09)" },
  membershipLinkText: { color: "#20180B", fontSize: 14, fontWeight: "900", letterSpacing: 1, flex: 1 },
  membershipEyebrow: { color: colors.gold, fontSize: 12, fontWeight: "700", letterSpacing: 1.8 },
  membershipTitle: { color: colors.text, fontSize: 25, lineHeight: 31, fontWeight: "700" },
  membershipCopy: { color: colors.secondary, fontSize: 14, lineHeight: 21 },
  bridge: { marginTop: 16, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 17, paddingBottom: 12, gap: 9 },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: "700", letterSpacing: 1.5 },
  copy: { color: colors.secondary, fontSize: 14, lineHeight: 20 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 3 },
  link: { paddingVertical: 11, paddingHorizontal: 13, flexDirection: "row", gap: 9, alignItems: "center", borderRadius: 10, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  linkText: { color: colors.gold, fontSize: 13, fontWeight: "700", letterSpacing: 1 },
});
