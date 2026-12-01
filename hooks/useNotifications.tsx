import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useNotificationInbox } from './useNotificationInbox';

export function useNotifications() {
    useNotificationInbox();
    const [pushToken, setPushToken] = useState<Notifications.ExpoPushToken | undefined>();
    const [notification, setNotification] = useState<Notifications.Notification | undefined>();

    const notificationListener = useRef<Notifications.EventSubscription | null>(null);
    const responseListener = useRef<Notifications.EventSubscription | null>(null);

    useEffect(() => {
        // Set notification handler once
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldPlaySound: true,
                // The foreground inbox writes the exact count. The OS handles
                // the badge in the push payload when the app is closed.
                shouldSetBadge: false,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        });

        async function registerForPushNotification() {
            try {
                // Set up Android notification channel
                if (Platform.OS === 'android') {
                    await Notifications.setNotificationChannelAsync("default", {
                        name: 'default',
                        importance: Notifications.AndroidImportance.MAX,
                        vibrationPattern: [0, 250, 250, 250],
                        lightColor: '#FF231F7C',
                        showBadge: true
                    });
                }
                // Check existing permissions
                const existingPermission = await Notifications.getPermissionsAsync();
                let permission = existingPermission;

                // Request permissions if not granted
                if (!existingPermission.granted && existingPermission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) {
                    permission = await Notifications.requestPermissionsAsync({ios:{allowAlert:true,allowSound:true,allowBadge:true}});
                }

                // If permission is still not granted, return null
                if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) {
                    console.warn("Push notification permission not granted");
                    return null;
                }

                // Get the push token
                const token = await Notifications.getExpoPushTokenAsync({
                    projectId: Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId,
                });



                return token;
            } catch (error) {
                console.error("Error registering for push notifications:", error);
                return null;
            }
        }

        // Retry when the app returns to the foreground; permissions or connectivity may have changed.
        let active = true;
        let registering = false;
        let lastToken = "";
        const register = async () => {
            if (registering || !active) return;
            registering = true;
            try {
                const token = await registerForPushNotification();
                if (active && token && token.data !== lastToken) {
                    lastToken = token.data;
                    setPushToken(token);
                }
            } finally {
                registering = false;
            }
        };
        void register();
        const appStateSubscription = AppState.addEventListener("change", state => {
            if (state === "active") void register();
        });

        // Set up notification listeners
        notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
            setNotification(notification);
        });

        responseListener.current = Notifications.addNotificationResponseReceivedListener((resp) => {
            // Navigation and unread state are handled by useNotificationInbox.
        });

        // Cleanup
        return () => {
            active = false;
            appStateSubscription.remove();
            if (notificationListener.current) {
                notificationListener.current.remove();
            }
            if (responseListener.current) {
                responseListener.current.remove();
            }
        };
    }, []);

    return {
        pushToken,
        notification
    };
}
