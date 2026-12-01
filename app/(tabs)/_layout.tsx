import { useNotificationStore } from "@/store/notification-store";
import { colors, navyOverlay } from "@/theme/architect";
"use client";

import { useAuthStore } from "@/store/auth-store";
import Ionicons, { GUIDE_ICON, HOME_ICON } from '@/components/ui/BrandIcon';
import { Redirect, Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import {
  Platform,
  StyleSheet,
  View,
} from "react-native";

export default function TabLayout() {
  const { isAuthenticated, isVerified, user } = useAuthStore();
  const inbox = useNotificationStore();
  const unread = inbox.ready && inbox.owner === user?.id ? inbox.items.filter(i=>!i.read) : [];
  const contentCount = unread.filter(i=>i.kind === "thought" || i.kind === "article").length;
  const reminderCount = unread.filter(i=>i.kind === "reminder").length;

  if (!isAuthenticated || !isVerified) return <Redirect href="/(auth)" />;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* pricing popup/modal */}
  

      {/* tabs */}
      <Tabs
        initialRouteName="home"
        screenOptions={{
          animation: "none",
          tabBarHideOnKeyboard: true,
          sceneStyle: {
            backgroundColor: colors.background,
          },
          tabBarBackground: () => <View pointerEvents="none" style={StyleSheet.absoluteFill}><View style={styles.goldDivider}/></View>,
          tabBarStyle: Platform.select({
            ios: {
              position: "relative",
              height: 104,
              paddingBottom: 24,
              paddingTop: 4,
              backgroundColor: colors.background,
              borderTopWidth: 0,
              elevation: 0,
            },
            default: {
              backgroundColor: colors.background,
            },
          }),
          tabBarActiveTintColor: "#D7B877",
          tabBarInactiveTintColor: "#BABABA",
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginTop: 2 },
          tabBarItemStyle: { paddingTop: 0, paddingBottom: 0 },
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: "Home",
            tabBarBadge: contentCount || undefined,
            tabBarBadgeStyle:{backgroundColor:colors.danger,color:colors.background},
            tabBarIcon: ({ color }) => (
              <View style={styles.iconContainer}><Ionicons name={HOME_ICON} size={23} color={color} /></View>
            ),
          }}
        />

        <Tabs.Screen
          name="chat"
          options={{
            title: "Guide",
        headerTitleStyle: { color: "#D7B877", fontWeight: "600" },
            tabBarIcon: ({ color }) => (
              <View style={styles.iconContainer}><Ionicons name={GUIDE_ICON} size={23} color={color} /></View>
            ),
          }}
        />

        <Tabs.Screen
          name="tracking"
          options={{
            title: "Progress",
            tabBarBadge: reminderCount || undefined,
            tabBarBadgeStyle:{backgroundColor:colors.danger,color:colors.background},
            tabBarIcon: ({ color }) => (
              <View style={styles.iconContainer}><Ionicons name="analytics-outline" size={23} color={color} /></View>
            ),
          }}
        />

        <Tabs.Screen name="articles" options={{href:null}} />

        <Tabs.Screen name="community" options={{title:"Community",tabBarIcon:({color})=><View style={styles.iconContainer}><Ionicons name="people-outline" size={23} color={color} /></View>}} />
        <Tabs.Screen name="index" options={{ href: null }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  goldDivider: { position: "absolute", top: 0, left: 0, right: 0, height: 1, backgroundColor: "rgba(215,184,119,0.14)" },
  iconContainer: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 99999999,
    flexGrow: 1,
    height: "100%",
  },
  modalContainer: {
    width: "85%",
    backgroundColor: navyOverlay(0.6),
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "600",
    color: "#F5F4F1",
    marginBottom: 8,
    textAlign: "center", lineHeight: 29, letterSpacing: -0.2, includeFontPadding: false, },
  modalSubtitle: {
    fontSize: 14,
    color: "#ddd",
    textAlign: "center",
    marginBottom: 20,
  },
  packagesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 20,
  },
  packageCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 20,
    marginHorizontal: 8,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D7B877",
  },
  proPackageCard: {
    backgroundColor: "#D7B877",
  },
  packageTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#F5F4F1",
    marginBottom: 5, lineHeight: 23, letterSpacing: -0.2, includeFontPadding: false, },
  packagePrice: {
    fontSize: 16,
    color: "#fff",
  },
  subscribeButton: {
    backgroundColor: "#D7B877",
    paddingVertical: 14,
    paddingHorizontal: 50,
    borderRadius: 25,
  },
  subscribeText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 16,
  },
});
