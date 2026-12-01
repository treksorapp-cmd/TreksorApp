import {colors} from "@/theme/architect";
import { Stack } from "expo-router";

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown:false,
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen name="moments" options={{headerShown:false}} />
    </Stack>
  );
}
