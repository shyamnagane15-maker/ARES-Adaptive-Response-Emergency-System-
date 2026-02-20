import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// 1. Global Config
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// 2. Setup Function
export async function setupNotifications() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('ares-emergency', {
      name: 'Emergency Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      sound: 'default',
    });
  }
  return true;
}

// 3. Trigger Function (Fixed Logic)
export async function sendEmergencyNotification(alertId: string | null) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🚨 SOS ACTIVE - TRACKING ON",
      body: "ARES Protocol is broadcasting your location.",
      data: { alertId: alertId },
      color: '#D50000',
      priority: Notifications.AndroidNotificationPriority.MAX,
      sticky: true,
      sound: true, 
      // ❌ Yahan se 'channelId' hata diya (Ye error tha)
    },
    trigger: { 
        seconds: 1, // 1 second delay
        channelId: 'ares-emergency' // ✅ Correct Place for Channel ID
    }, 
  });
}

// 4. Cancel Function
export async function cancelAllNotifications() {
  await Notifications.dismissAllNotificationsAsync();
}