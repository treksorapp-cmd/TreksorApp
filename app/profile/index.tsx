import ProgressGuide from "@/components/progress/ProgressGuide";
import DiscoveryCard from "@/components/discovery/DiscoveryCard";
import { colors, navyOverlay } from "@/theme/architect";
"use client"

import Button from "@/components/ui/Button"
import { getEntries, moodAverage } from "@/lib/mood-journal"
import { useFocusEffect } from "expo-router"
import { useCallback } from "react"
import PDFViewer from "@/components/ui/PDFViewer"
import { useAuthStore } from "@/store/auth-store"
import { useUserStore } from "@/store/user-store"
import Ionicons from '@/components/ui/BrandIcon';
import { AntDesign } from '@expo/vector-icons';
import * as Application from 'expo-application'
import { Image } from "expo-image"
import { router } from "expo-router"
import { useEffect, useState } from "react"
import { Alert, Linking, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [showProgressGuide,setShowProgressGuide] = useState(false);
  const [moodSummary,setMoodSummary]=useState<{average:number|null;days:number}>({average:null,days:0});
  const {isAuthenticated, logout, user, loading, requestResetPassword, getCurrentUser} = useAuthStore();
  const {deactivateAccount, cancelSubscription, setShowPackages} = useUserStore();
  const [showPDF, setShowPDF] = useState<{
      visible: boolean
      title: string
      url: string
    }>({
      visible: false,
      title: "",
      url: "",
    });
  
  const TERMS_URL = "https://app.treksor.com/public/terms-of-service.pdf"
  const PRIVACY_URL = "https://app.treksor.com/public/privacy-policy.pdf"
  const DISCLAIMER_URL = "https://app.treksor.com/public/disclaimer.pdf"

  // Check if user is authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/")
    }
  }, [isAuthenticated])

  const handleEditProfile = () => {
    router.push("/profile/edit")
  }

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: () => logout(),
        },
      ],
      { cancelable: true },
    )
  }

  const handleChangePassword = () => {
    requestResetPassword({ email: user.email, isChangePassword: true })
      .then(() => {
          router.push({ pathname: "/(auth)/verify-otp", params: { email:user.email, purpose: 'reset-password' } });
      })
  }

  const handleDeactivateAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete account? The action is irreversible",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deactivateAccount().then(() => logout());
          }
        },
      ],
      { cancelable: true },
    )
  }

  const handleCancelSubscription = () => {
    Alert.alert(
      "Cancel Subscription",
      "Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your current billing period.",
      [
        {
          text: "Keep Subscription",
          style: "cancel",
        },
        {
          text: "Cancel Subscription",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelSubscription();
              await getCurrentUser(); // Refresh user data
              Alert.alert(
                "Subscription Cancelled",
                "Your subscription has been cancelled. You will continue to have access until the end of your current billing period.",
                [{ text: "OK" }]
              );
            } catch {
              Alert.alert(
                "Error",
                "Failed to cancel subscription. Please try again later.",
                [{ text: "OK" }]
              );
            }
          }
        },
      ],
      { cancelable: true },
    )
  }

  const openPDF = (title: string, url: string) => {
    setShowPDF({ visible: true, title, url })
  }

  const closePDF = () => {
    setShowPDF({ visible: false, title: "", url: "" })
  }

  const openNotificationSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:'); // Opens app settings (including notification toggle)
    } else {
      Linking.openSettings(); // Android: opens app settings
    }
  };  

  useFocusEffect(useCallback(()=>{let active=true; if(user?.id){getEntries(user.id).then(entries=>{if(active)setMoodSummary(moodAverage(entries,"month"))}).catch(()=>{if(active)setMoodSummary({average:null,days:0})})}return()=>{active=false}},[user?.id]));

  const imageUrl = user?.avatar?.startsWith("http") ? user.avatar : `https://app.treksor.com/${user?.avatar || ""}`;

  return (
    <View style={[styles.container, { paddingTop: 0 }]}>
      <ScrollView style={styles.content}>
        <DiscoveryCard />
        <View style={styles.profileHeader}>
          <View style={styles.avatarSection}>
            {user.avatar ? (
              <Image source={{ uri: imageUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{(user.name || "T").charAt(0)}</Text>
              </View>
            )}
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.email}>{user.email}</Text>
          </View>

          <Button onPress={handleEditProfile}>
            EDIT PROFILE
          </Button>
        </View>

        <View style={styles.personalSection}>
          <Text style={styles.personalEyebrow}>YOUR PRIVATE SPACE</Text>
          <Text style={styles.personalHeading}>Your story, in your hands.</Text>
          <View style={styles.personalCards}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Life moments and photo calendar" activeOpacity={0.85} onPress={()=>router.push("/mind/moments")} style={styles.personalCard}>
              <View style={styles.personalTop}><View style={styles.personalIcon}><Ionicons name="images-outline" size={23} color={colors.gold}/></View><Ionicons name="arrow-forward" size={19} color={colors.gold}/></View>
              <Text style={styles.personalTitle}>Life moments</Text>
              <Text style={styles.personalDescription}>Your photos, memories and meaningful days.</Text>
              <View style={styles.personalFoot}><Ionicons name="calendar-outline" size={15} color={colors.gold}/><Text style={styles.personalFootText}>PHOTO CALENDAR</Text></View>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open My Journal and mood tracking" activeOpacity={0.85} onPress={()=>router.push("/mind/journal")} style={styles.personalCard}>
              <View style={styles.personalTop}><View style={styles.personalIcon}><Ionicons name="book-outline" size={23} color={colors.gold}/></View><Ionicons name="arrow-forward" size={19} color={colors.gold}/></View>
              <Text style={styles.personalTitle}>My journal</Text>
              <Text style={styles.personalDescription}>Reflect, record your mood and notice patterns.</Text>
              <View style={styles.personalFoot}><Ionicons name="lock-closed-outline" size={15} color={colors.gold}/><Text style={styles.personalFootText}>{moodSummary.days>0?`${moodSummary.days} DAYS RECORDED`:"PRIVATE ON THIS DEVICE"}</Text></View>
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Treksor Progress guide" onPress={()=>setShowProgressGuide(true)} style={styles.guideItem}><Ionicons name="help-circle-outline" size={22} color={colors.gold}/><View style={{flex:1}}><Text style={styles.guideTitle}>How Treksor Progress works</Text></View><Ionicons name="chevron-forward" size={18} color={colors.muted}/></TouchableOpacity>

        {/* Subscription Plan Section */}
        {user?.plan && (
          <TouchableOpacity onPress={()=> setShowPackages(true)} style={styles.subscriptionSection}>
            <View style={styles.subscriptionCard}>
              <View style={styles.subscriptionHeader}>
                <Ionicons name="checkmark-circle" size={24} color="#D7B877" />
                <Text style={styles.subscriptionTitle}>Active Plan</Text>
              </View>
              <Text style={styles.planName}>
                {user.plan === "monthly" ? "Monthly Plan" : user.plan === "yearly" ? "Yearly Plan" : user.plan.charAt(0).toUpperCase() + user.plan.slice(1) + " Plan"}
              </Text>
              {/* <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={handleCancelSubscription}
              >
                <Text style={styles.cancelButtonText}>Cancel Subscription</Text>
              </TouchableOpacity> */}
            </View>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>

          <TouchableOpacity style={styles.menuItem} onPress={handleEditProfile}>
            <Ionicons name="person-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Personal Information</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={handleChangePassword}>
            <Ionicons name="lock-closed-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Change Password</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.menuItem, {backgroundColor:"rgba(231,163,160,0.10)",borderWidth:1,borderColor:"rgba(231,163,160,0.25)"}]} onPress={handleDeactivateAccount}>
            <AntDesign name="deleteuser" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Delete Account</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={()=>router.push("/profile/premium-research" as any)}><Ionicons name="clipboard-outline" size={22} color={colors.text} style={styles.menuIcon}/><Text style={styles.menuText}>Share product feedback (optional)</Text><Ionicons name="chevron-forward" size={20} color={colors.muted}/></TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={openNotificationSettings}>
            <Ionicons name="notifications-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
              <Text style={styles.menuText}>Notification Settings</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>
        </View>

        {/* <View style={styles.section}>
          <Text style={styles.sectionTitle}>App</Text>

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/profile/preferences")}>
            <Ionicons name="settings-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Preferences</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/help")}>
            <Ionicons name="help-circle-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Help & Support</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/about")}>
            <Ionicons name="information-circle-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>About</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>
        </View> */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal</Text>

          <TouchableOpacity style={styles.menuItem} onPress={() => openPDF("Terms of Service", TERMS_URL)}>
            <Ionicons name="document-text-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Terms of Service</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => openPDF("Privacy Policy", PRIVACY_URL)}>
            <Ionicons name="shield-checkmark-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={() => openPDF("Disclaimer", DISCLAIMER_URL)}>
            <Ionicons name="warning-outline" size={22} color="#FFFFFF" style={styles.menuIcon} />
            <Text style={styles.menuText}>Disclaimer</Text>
            <Ionicons name="chevron-forward" size={20} color="#AAAAAA" />
          </TouchableOpacity>
        </View>

        <View style={styles.logoutSection}>
          <Button onPress={handleLogout} loading={loading}>
            LOGOUT
          </Button>

          <Text style={styles.versionText}>Treksor v{Application.nativeApplicationVersion}</Text>
        </View>
      </ScrollView>
      <ProgressGuide visible={showProgressGuide} onClose={()=>setShowProgressGuide(false)}/>
      <Modal visible={showPDF.visible} animationType="slide" presentationStyle="fullScreen">
        <PDFViewer title={showPDF.title} pdfUrl={showPDF.url} onClose={closePDF} />
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  personalSection:{paddingHorizontal:20,paddingTop:22,paddingBottom:8},
  personalEyebrow:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.7},
  personalHeading:{color:colors.text,fontSize:22,lineHeight:28,fontWeight:"700",marginTop:6,marginBottom:15},
  personalCards:{gap:12},
  personalCard:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:18,padding:18,gap:9},
  personalTop:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:3},
  personalIcon:{width:43,height:43,borderRadius:12,backgroundColor:"rgba(215,184,119,.10)",alignItems:"center",justifyContent:"center"},
  personalTitle:{color:colors.text,fontSize:20,fontWeight:"700",letterSpacing:-.2},
  personalDescription:{color:colors.secondary,fontSize:13,lineHeight:19},
  personalFoot:{flexDirection:"row",alignItems:"center",gap:7,marginTop:6,paddingTop:12,borderTopWidth:1,borderTopColor:colors.border},
  personalFootText:{color:colors.gold,fontSize:10,fontWeight:"800",letterSpacing:1.1},
  guideItem:{marginHorizontal:20,marginTop:12,minHeight:54,borderRadius:14,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,flexDirection:"row",alignItems:"center",gap:12,paddingHorizontal:16},
  guideTitle:{color:colors.text,fontSize:14,fontWeight:"600"},
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFFFFF",
    fontSize: 16,
  },
  content: {
    flex: 1,
  },
  profileHeader: {
    padding: 20,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarSection: {
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surfaceRaised,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#D7B877",
  },
  profileInfo: {
    alignItems: "center",
    marginBottom: 15,
  },
  name: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 5,
  },
  email: {
    fontSize: 16,
    color: "#AAAAAA",
  },
  editButton: {
    width: 150,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#F5F4F1",
    marginBottom: 15, lineHeight:21, letterSpacing: -0.2, includeFontPadding: false, },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: navyOverlay(0.3),
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
  },
  menuIcon: {
    marginRight: 15,
  },
  menuText: {
    color: "#FFFFFF",
    fontSize: 16,
    flex: 1,
  },
  logoutSection: {
    padding: 20,
    alignItems: "center",
  },
  logoutButton: {
    marginBottom: 20,
  },
  versionText: {
    color: "#666666",
    fontSize: 14,
  },
  subscriptionSection: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  subscriptionCard: {
    backgroundColor: navyOverlay(0.3),
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#D7B877",
  },
  subscriptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  subscriptionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#D7B877",
    marginLeft: 10, lineHeight:21, letterSpacing: -0.2, includeFontPadding: false, },
  planName: {
    fontSize: 20,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  daysLeft: {
    fontSize: 14,
    color: "#AAAAAA",
  },
  cancelButton: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FF4444",
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#FF4444",
    fontSize: 14,
    fontWeight: "600",
  },
})
