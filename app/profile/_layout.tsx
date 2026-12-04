import {colors} from "@/theme/architect";
import Header from "@/components/ui/Header";
import { Stack } from "expo-router";

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
        fullScreenGestureEnabled: false,
        gestureDirection: "horizontal",
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen name="moments" options={{headerShown:false}} />
      <Stack.Screen
        name="index"
        options={{
          headerShown: true,
          header: () => (
            <Header
              showAvatar={false}
              title="Profile"
            />
          ),
        }}
      />
      <Stack.Screen
        name="edit"
        options={{
          headerShown: true,
          header: () => (
            <Header
              showAvatar={false}
              title="Edit Profile"
            />
          ),
        }}
      />
    </Stack>
  );
}
