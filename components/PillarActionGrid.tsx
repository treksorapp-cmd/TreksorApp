import BrandIcon from "@/components/ui/BrandIcon";
import { colors } from "@/theme/architect";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

export type PillarGridAction = {
  label: string;
  icon: React.ComponentProps<typeof BrandIcon>["name"];
  onPress: () => void;
  badge?: number;
  detail?: string;
  topDetail?: string;
  selected?: boolean;
};

export default function PillarActionGrid({ actions, fillAvailableSpace = false }: { actions: PillarGridAction[]; fillAvailableSpace?: boolean }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 11, ...(fillAvailableSpace ? {flexGrow:1, alignContent:"stretch" as const} : {}) }}>
    {actions.map(action => <TouchableOpacity key={action.label} accessibilityRole="button" accessibilityLabel={`${action.label}${action.badge ? `, ${action.badge} new` : ""}`} accessibilityState={action.selected === undefined ? undefined : { selected: action.selected }} onPress={action.onPress} style={{ width: "48.5%", minHeight: fillAvailableSpace ? 110 : 94, borderRadius: 15, borderWidth: 1, borderColor: action.selected ? colors.gold : colors.border, backgroundColor: action.selected ? colors.goldSoft : colors.surface, paddingHorizontal: 14, paddingVertical: 13, justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <BrandIcon name={action.icon} size={21} color={colors.gold} />
        {action.badge ? <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: "center", justifyContent: "center", backgroundColor: colors.notification }}><Text style={{ color: "#FFFFFF", fontSize: 9, lineHeight: 12, fontWeight: "800" }}>{action.badge > 99 ? "99+" : action.badge}</Text></View> : action.topDetail ? <Text style={{ color: colors.secondary, fontSize: 10 }}>{action.topDetail}</Text> : <BrandIcon name="arrow-forward" size={15} color={colors.gold} />}
      </View>
      <View style={{ marginTop: 11 }}>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>{action.label}</Text>
        {!!action.detail && <Text numberOfLines={1} style={{ color: colors.secondary, fontSize: 10, marginTop: 3 }}>{action.detail}</Text>}
      </View>
    </TouchableOpacity>)}
  </View>;
}
