import { colors } from "@/theme/architect";
import { Stack } from "expo-router";

export default function ArticlesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation:"ios_from_right",
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}>
    </Stack>
  );
}
