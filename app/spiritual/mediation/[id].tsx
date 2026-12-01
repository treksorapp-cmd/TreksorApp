import {meditationAudio,meditationCacheKey} from "@/lib/balance/audio";
import {recordPractice,dateKey} from "@/lib/balance/practice";
import {useAuthStore} from "@/store/auth-store";
import React, { useEffect, useRef, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import { useMediationStore } from "@/store/mediation-store";
import BodyPageHeading from "@/components/BodyPageHeading";
import Button from "@/components/ui/Button";
import { colors, type, layout } from "@/theme/architect";
export default function MeditationDetailScreen() {
    const { id } = useLocalSearchParams<{
        id: string;
    }>();
    const insets = useSafeAreaInsets();
    const meditation = useMediationStore(s => s.mediation.find(item => item.id === id));
    const locked = useMediationStore(s => s.locked.includes(id));
    const markComplete = useMediationStore(s => s.markMediationAsRead);
    const sound = useRef<Audio.Sound | null>(null);
    const downloading = useRef<FileSystem.DownloadResumable | null>(null);
    const session = useRef(0);
    const busyRef = useRef(false);
    const [busy, setBusy] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [playback, setPlayback] = useState({ position: 0, duration: 0 });
    const [error, setError] = useState<string | null>(null);
    useEffect(() => {
        session.current += 1;
        busyRef.current = false;
        setBusy(false);
        setPlaying(false);
        setError(null);
        setPlayback({ position: 0, duration: 0 });
        return () => {
            session.current += 1;
            void downloading.current?.pauseAsync().catch(() => {});
            downloading.current = null;
            const previous = sound.current;
            sound.current = null;
            void previous?.unloadAsync().catch(() => {});
        };
    }, [id]);
    async function toggleAudio() {
        if (!meditation || busyRef.current)
            return;
        const version = session.current;
        busyRef.current = true;
        setBusy(true);
        setError(null);
        try {
            if (sound.current) {
                const status = await sound.current.getStatusAsync();
                if (status.isLoaded) {
                    if (status.isPlaying)
                        await sound.current.pauseAsync();
                    else if (status.durationMillis && status.positionMillis >= status.durationMillis)
                        await sound.current.replayAsync();
                    else
                        await sound.current.playAsync();
                    return;
                }
                await sound.current.unloadAsync();
                sound.current = null;
            }
            // WAV playback from a signed remote URL is unreliable on some iOS builds.
            // Store the exact dashboard recording in the device cache, then play the local file.
            if (!FileSystem.cacheDirectory) throw new Error("Audio cache unavailable");
            const fileUri = FileSystem.cacheDirectory + encodeURIComponent(meditationCacheKey(meditation.id, meditation.audioUrl));
            const cached = await FileSystem.getInfoAsync(fileUri);
            if (version !== session.current) return;
            let uri = fileUri;
            if (!cached.exists || (cached.size ?? 0) < 1024) {
                const mediaUrl = await meditationAudio(meditation.id, meditation.audioUrl);
                if (version !== session.current) return;
                const tempUri = fileUri + ".partial";
                const task = FileSystem.createDownloadResumable(mediaUrl, tempUri);
                downloading.current = task;
                const result = await task.downloadAsync();
                downloading.current = null;
                if (version !== session.current) {
                    await FileSystem.deleteAsync(tempUri,{idempotent:true}).catch(()=>{});
                    return;
                }
                if (!result?.uri || result.status < 200 || result.status >= 300)
                    throw new Error("Audio download failed");
                await FileSystem.moveAsync({from:result.uri,to:fileUri});
                uri = fileUri;
            }
            if (version !== session.current)
                return;
            await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true, shouldDuckAndroid: true, staysActiveInBackground: false });
            if (version !== session.current) return;
            const loaded = await Audio.Sound.createAsync({ uri }, { shouldPlay: true, volume: 0.55, progressUpdateIntervalMillis: 500 }, status => {
                if (version !== session.current)
                    return;
                if (status.isLoaded) {
                    setPlaying(status.isPlaying);
                    setPlayback({ position: status.positionMillis, duration: status.durationMillis || 0 });
                }
                else if (status.error) {
                    setPlaying(false);
                    setError("The audio stopped. Tap play to try again.");
                }
            });
            if (version !== session.current) {
                await loaded.sound.unloadAsync();
                return;
            }
            sound.current = loaded.sound;
        }
        catch (cause) {
            console.warn("Meditation playback error", meditation.id, cause);
            if (version === session.current) {
                setPlaying(false);
                setError("Audio could not load. Check your connection and try again.");
            }
        }
        finally {
            if (version === session.current) {
                busyRef.current = false;
                setBusy(false);
            }
        }
    }
    const time = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
    if (!meditation)
        return <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + layout.pageTop }}><BodyPageHeading title="Meditation unavailable" trail="BALANCE" subtitle="Return to Balance to choose another practice."/></ScrollView>;
    const image = meditation.id === "beginner" ? require("@/assets/images/meditation-beginner.png") : meditation.id === "intermediate" ? require("@/assets/images/meditation-intermediate.png") : require("@/assets/images/meditation-advanced.png");
    return <ScrollView style={styles.screen} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + layout.pageTop, paddingBottom: insets.bottom + 36 }}>
      <BodyPageHeading title={meditation.title} trail="BALANCE / PRACTICES" subtitle="Guided meditation"/>
      <View style={styles.content}>
        <View style={styles.player}>
          <View style={styles.artwork}><Image source={image} resizeMode="contain" style={styles.image} accessibilityLabel={meditation.title}/></View>
          <View style={styles.controls}>
            <Text style={styles.eyebrow}>GUIDED MEDITATION · {meditation.id.toUpperCase()}</Text>
            <Text style={styles.playerTitle}>A moment to reconnect.</Text>
            <Text style={styles.caption}>Listen at your own pace.</Text>
            <View style={styles.track}><View style={[styles.fill,{width: playback.duration ? String(Math.min(100,playback.position / playback.duration * 100)) + "%" : "0%"}]}/></View>
            <View style={styles.timeRow}><Text style={styles.caption}>{time(playback.position)}</Text><Text style={styles.caption}>{playback.duration ? time(playback.duration) : "—:——"}</Text></View>
            <Button onPress={() => void toggleAudio()} loading={busy} iconName={playing ? "pause-outline" : "play-outline"}>{playing ? "Pause meditation" : busy ? "Preparing audio…" : "Play meditation"}</Button>
            {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          </View>
        </View>
        <Text style={styles.description}>{meditation.content.description.replace(/<[^>]*>/g, "")}</Text>
        <View style={styles.completion}>
          <Button disabled={locked} iconName="checkmark-circle-outline" onPress={() => {markComplete(meditation.id);const owner=useAuthStore.getState().user?.id;if(owner)void recordPractice(owner,{id:"guided-"+meditation.id+"-"+dateKey(new Date()),practiceId:meditation.id,completedAt:new Date().toISOString(),seconds:0,method:"self-report"}).catch(()=>setError("Completion was marked, but your practice history could not be saved."))}}>{meditation.isRead ? "Log practice again" : locked ? "Complete previous level first" : "Mark as complete"}</Button>
          <Text style={styles.caption}>Return whenever you need.</Text>
        </View>
      </View>
    </ScrollView>;
}
const styles=StyleSheet.create({
 screen:{flex:1,backgroundColor:colors.background},
 content:{paddingHorizontal:22,gap:22},
 player:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:20,overflow:"hidden"},
 artwork:{height:220,backgroundColor:colors.background,justifyContent:"center",alignItems:"center",padding:8},
 image:{width:"100%",height:"100%"},
 controls:{padding:22,gap:14},
 eyebrow:{...type.eyebrow,color:colors.gold},
 playerTitle:{...type.section},
 caption:type.caption,
 track:{height:3,borderRadius:3,backgroundColor:colors.border,overflow:"hidden",marginTop:8},
 fill:{height:"100%",backgroundColor:colors.gold,borderRadius:3},
 timeRow:{flexDirection:"row",justifyContent:"space-between",marginTop:-8},
 error:{...type.body,color:colors.danger},
 description:{...type.body,lineHeight:24},
 completion:{gap:12},
});
