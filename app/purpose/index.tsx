import PremiumPillarScreen from "@/components/PremiumPillarScreen";
export default function PurposeScreen() {
  return <PremiumPillarScreen title="Purpose" subtitle="Clarity today. Impact tomorrow." image={require("@/assets/images/purpose-background.png")} actions={[
    { label: "Goals & reflections", icon: "locate-outline", href: "/purpose/my-space" },
    { label: "Vision & reflection", icon: "images-outline", href: "/purpose/vision-board" },
    { label: "Habits & goals", icon: "checkmark-circle-outline", href: "/purpose/habits-goals" },
  ]} />;
}
