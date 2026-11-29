import {useEffect} from "react";
import {getGymCatalogue} from "@/lib/gym-catalogue";
import PremiumPillarScreen from "@/components/PremiumPillarScreen";

export default function BodyScreen() {
  useEffect(()=>{void getGymCatalogue().catch(()=>{})},[]);
  return <PremiumPillarScreen title="Body" subtitle="Train. Fuel. Recover. Repeat." image={require("@/assets/images/Body_2.png")} actions={[
    { label: "Workout", icon: "barbell-outline", href: "/body/workout/selection" },
    { label: "Nutrition", icon: "nutrition-outline", href: "/body/nutrition" },
    { label: "Workout plans", icon: "calendar-outline", href: "/body/workout/my-plan" },
    { label: "Gym progress", icon: "stats-chart-outline", href: "/body/workout/progress" },
  ]} />;
}
