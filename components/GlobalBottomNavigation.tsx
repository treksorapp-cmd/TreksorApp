import BrandIcon, { GUIDE_ICON, HOME_ICON } from "@/components/ui/BrandIcon";
import { selectedGlobalTab } from "@/lib/global-navigation";
import { colors } from "@/theme/architect";
import { router, usePathname, type Href } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const items = [
  { key: "home", label: "Home", href: "/(tabs)/home", icon: HOME_ICON },
  { key: "guide", label: "Guide", href: "/(tabs)/chat", icon: GUIDE_ICON },
  { key: "progress", label: "Progress", href: "/(tabs)/tracking", icon: "analytics-outline" },
  { key: "community", label: "Community", href: "/(tabs)/community", icon: "people-outline" },
] as const;

export default function GlobalBottomNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const selected = selectedGlobalTab(pathname);
  return <View style={[styles.safe, { paddingBottom: insets.bottom }]} onLayout={e=>console.log('[TREKSOR-LAYOUT] NAVIGATION',JSON.stringify(e.nativeEvent.layout))}>
    <View style={styles.rule} onLayout={e=>console.log('[TREKSOR-LAYOUT] DIVIDER',JSON.stringify(e.nativeEvent.layout))}/>
    <View accessibilityRole="tablist" style={styles.bar} onLayout={e=>console.log('[TREKSOR-LAYOUT] TAB BAR',JSON.stringify(e.nativeEvent.layout))}>
      {items.map(item => {
        const active = selected === item.key;
        return <TouchableOpacity key={item.key} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: active }} onPress={() => {
          if (active && selectedGlobalTab(pathname) === item.key && pathname.replace(/^\/\(tabs\)/, "") === item.href.replace(/^\/\(tabs\)/, "")) return;
          router.navigate(item.href as Href);
        }} style={styles.item}>
          <View style={styles.icon}><BrandIcon name={item.icon as React.ComponentProps<typeof BrandIcon>["name"]} size={23} color={active ? colors.gold : "#BABABA"}/></View>
          <Text numberOfLines={1} style={[styles.label, active && styles.activeLabel]}>{item.label}</Text>
        </TouchableOpacity>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.background, flexShrink: 0, paddingTop: 0, marginTop: 0 },
  rule: { height: 1, backgroundColor: "rgba(215,184,119,0.14)" },
  bar: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 4 },
  item: { flex: 1, minWidth: 0, minHeight: 56, alignItems: "center", justifyContent: "center", paddingVertical: 3 },
  icon: { width: 42, height: 31, alignItems: "center", justifyContent: "center" },
  label: { color: "#BABABA", fontSize: 11, lineHeight: 14, fontWeight: "600", marginTop: 2 },
  activeLabel: { color: colors.gold },
});
