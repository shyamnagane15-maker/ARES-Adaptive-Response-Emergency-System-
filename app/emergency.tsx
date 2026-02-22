import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import * as SMS from 'expo-sms';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, Linking, Platform, StatusBar, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import RescueTracker from '../components/RescueTracker';

// AUTH & FIREBASE
import { getAuth, signOut } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { auth, db } from '../firebaseConfig';

const { width } = Dimensions.get('window');

const THREAT_LEVELS = {
  HIGH: { label: "CRITICAL THREAT", color: ['#D50000', '#B71C1C'], sms: true, video: true },
  MEDIUM: { label: "DANGER ALERT", color: ['#FF6D00', '#E65100'], sms: true, video: false },
  LOW: { label: "SUSPICIOUS", color: ['#FFD600', '#FBC02D'], sms: false, video: false }
};

export default function EmergencyScreen() {
  const router = useRouter();
  
  // PERMISSIONS
  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  
  // STATE
  const [locationStatus, setLocationStatus] = useState<string>("Initializing...");
  const [loading, setLoading] = useState(false);
  const [savedContacts, setSavedContacts] = useState<string[]>([]);
  
  //  USER DETAILS STATE (Added Phone)
  // USER DETAILS STATE (Added Phone & Photo)
  const [currentUserDetails, setCurrentUserDetails] = useState({ 
    name: "Unknown", 
    email: "No Email", 
    phone: "No Phone",
    photoUrl: "" 
  });

  // TRACKING & LOGIC
  const [trackingDocId, setTrackingDocId] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<Location.LocationSubscription | null>(null);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdown, setCountdown] = useState(10); // 10 Sec Timer
  const [pendingAlertId, setPendingAlertId] = useState<string | null>(null);
  const [currentLevel, setCurrentLevel] = useState<keyof typeof THREAT_LEVELS>("HIGH");
  
  //  FAKE NOTIF STATE
  const [showFakeNotif, setShowFakeNotif] = useState(false);
  const slideAnim = useRef(new Animated.Value(-100)).current; 

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const cameraRef = useRef<CameraView>(null);

  //  SHAKE DETECTION STATE
  const [subscriptionAcc, setSubscriptionAcc] = useState<any>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const lastShake = useRef(0);

  // --- 1. INITIAL SETUP ---
  useEffect(() => {
    let isMounted = true;
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (isMounted) {
          if (status !== 'granted') setLocationStatus("Permission Denied ❌");
          else setLocationStatus("System Online");
      }
      if (!permission?.granted) await requestPermission();
      if (!micPermission?.granted) await requestMicPermission();
      
      await fetchUserDetails(); 
      subscribeShake();
    })();

    return () => { 
        isMounted = false; 
        stopTracking(); 
        unsubscribeShake(); 
    }; 
  }, []);

  // ---  SHAKE LOGIC ---
  const subscribeShake = () => {
    setShakeCount(0);
    Accelerometer.setUpdateInterval(100); 
    const sub = Accelerometer.addListener(data => {
      const { x, y, z } = data;
      const speed = Math.sqrt(x * x + y * y + z * z);

      if (speed > 1.8) {
        const now = Date.now();
        if (now - lastShake.current > 500) {
          lastShake.current = now;
          setShakeCount(prev => {
            const newCount = prev + 1;
            if (newCount >= 3) { 
               startGracePeriod("HIGH"); 
               return 0; 
            }
            return newCount;
          });
        }
      }
    });
    setSubscriptionAcc(sub);
  };

  const unsubscribeShake = () => {
    subscriptionAcc && subscriptionAcc.remove();
    setSubscriptionAcc(null);
  };

  //  FETCH USER DETAILS (Fetching Phone from DB)
  const fetchUserDetails = async () => {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          
          setCurrentUserDetails({
            name: data.fullName || data.name || "Anonymous User",
            email: data.email || user.email || "No Email",
            phone: data.phoneNumber || "Not Provided",
            photoUrl: data.photoUrl || "" // <-- Fetching the new photo
          });

          // Fetching the 5 relatives array
          const contacts = data.emergencyContacts || [];
          if (contacts.length > 0) {
            setSavedContacts(contacts);
          }
        }
      }
    } catch (e) { console.log("User Fetch Error", e); }
  };

  // --- 2. COUNTDOWN TIMER ---
  useEffect(() => {
    if (isCountingDown && countdown > 0) {
      timerRef.current = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    } else if (isCountingDown && countdown === 0) {
      executeFinalSOS(); 
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [isCountingDown, countdown]);

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to exit?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: 'destructive', onPress: async () => {
          try { await signOut(auth); router.replace('/'); } 
          catch (error: any) { Alert.alert("Error", error.message); }
      }}
    ]);
  };

  // --- 3. START ALERT (SENDING PHONE TO SERVER) ---
  const startGracePeriod = async (level: keyof typeof THREAT_LEVELS) => {
    if (isCountingDown || trackingDocId) return;

    Vibration.vibrate(200);
    setIsCountingDown(true);
    setCountdown(5); 
    setCurrentLevel(level);
    setLocationStatus(`⚠️ ARMING ${level}...`);

    try {
      // @ts-ignore
      const config = THREAT_LEVELS[level];
      const docRef = await addDoc(collection(db, "alerts"), {
        threatLevel: level,
        status: "PENDING_GRACE_PERIOD",
        timestamp: new Date(),
        
        // SENDING ALL DETAILS TO SERVER
        userName: currentUserDetails.name,
        userEmail: currentUserDetails.email,
        userPhone: currentUserDetails.phone, 
        userPhoto: currentUserDetails.photoUrl, // <-- Bhej diya photo!
        userId: auth.currentUser?.uid,

        location: "Waiting...",
        evidenceVideo: config.video ? "Pending..." : "Not Required",
        liveLocation: null
      });
      setPendingAlertId(docRef.id);
    } catch (error) {}
  };

  const cancelAlert = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsCountingDown(false);
    setLocationStatus("System Aborted 🛑");
    Vibration.vibrate([100, 100]);
    setShakeCount(0); 

    if (pendingAlertId) {
      try {
        await updateDoc(doc(db, "alerts", pendingAlertId), { 
            status: "CANCELLED_BY_USER",
            cancellationTime: new Date()
        });
      } catch(e) {}
    }
    setPendingAlertId(null);
  };

  // --- 5. EXECUTE SOS ---
  const executeFinalSOS = async () => {
    setIsCountingDown(false);
    unsubscribeShake(); 
    Vibration.vibrate([0, 500, 200, 500]); 
    setLoading(true);
    
    const config = THREAT_LEVELS[currentLevel];
    setLocationStatus(`${config.label} ACTIVE 📡`);

    triggerFakeNotification(); 

    let locationLink = "Loc Unavailable";
    if (config.video && pendingAlertId) recordAndUploadEvidence(pendingAlertId);

    try {
      let location = await Location.getLastKnownPositionAsync({});
      if (!location) location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (location) locationLink = `http://googleusercontent.com/maps.google.com/maps?q=${location.coords.latitude},${location.coords.longitude}`;
    } catch (e) {}

    if (pendingAlertId) {
      try {
        await updateDoc(doc(db, "alerts", pendingAlertId), {
          status: "ACTIVE",
          initialLocation: locationLink,
          activationTime: new Date()
        });
        setTrackingDocId(pendingAlertId);
        startLiveTracking(pendingAlertId);
      } catch (e) {}
    }

    setLoading(false);

    if (config.sms) {
        // SMS mein bhi details
        const message = `SOS! ${currentUserDetails.name} (${currentUserDetails.phone}) is in danger! Track: ${locationLink}`;
        const recipientList = savedContacts.length > 0 ? savedContacts : ['+919876543210'];
        try {
            const isAvailable = await SMS.isAvailableAsync();
            if (isAvailable) await SMS.sendSMSAsync(recipientList, message);
        } catch (e) {
            const separator = Platform.OS === 'ios' ? '&' : '?';
            const url = `sms:${recipientList[0]}${separator}body=${encodeURIComponent(message)}`;
            Linking.openURL(url);
        }
    }
  };

  const triggerFakeNotification = () => {
    setShowFakeNotif(true);
    Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, speed: 12, bounciness: 8 }).start();
    setTimeout(() => {
      Animated.timing(slideAnim, { toValue: -150, duration: 300, useNativeDriver: true }).start(() => setShowFakeNotif(false));
    }, 5000);
  };

  // --- HELPERS (SAME AS BEFORE) ---
  const recordAndUploadEvidence = async (docId: string) => {
    if (cameraRef.current) {
      try {
        const videoData = await cameraRef.current.recordAsync({ maxDuration: 20 });
        if (videoData && videoData.uri) {
            const videoUrl = await uploadFileAsync(videoData.uri, "video");
            if (videoUrl) await updateDoc(doc(db, "alerts", docId), { evidenceVideo: videoUrl });
        }
      } catch (e) {}
    }
  };

  const uploadFileAsync = async (uri: string, type: 'image' | 'video') => {
    try {
        const response = await fetch(uri);
        const blob = await response.blob();
        const storage = getStorage();
        const filename = `evidence/${type}_${new Date().getTime()}.mp4`;
        const storageRef = ref(storage, filename);
        await uploadBytes(storageRef, blob);
        return await getDownloadURL(storageRef);
    } catch (e) { return null; }
  };

  const startLiveTracking = async (docId: string) => {
    const sub = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 10 },
      async (newLoc) => {
        try {
            await updateDoc(doc(db, "alerts", docId), { 
                "liveLocation": { lat: newLoc.coords.latitude, long: newLoc.coords.longitude, timestamp: new Date() } 
            });
        } catch(e) {}
      }
    );
    setSubscription(sub);
  };

  const stopTracking = async () => {
    if (subscription) { subscription.remove(); setSubscription(null); }
    setTrackingDocId(null);
    setLocationStatus("System Standby");
    subscribeShake(); 
  };

  return (
    
    <View style={styles.container}>
      <RescueTracker />
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#FCE4EC', '#F8BBD0']} style={styles.background} />
      <View style={styles.hiddenCameraContainer}>
          {permission?.granted && ( <CameraView ref={cameraRef} style={styles.hiddenCamera} facing="back" mode="video" /> )}
      </View>
      {showFakeNotif && (
        <Animated.View style={[styles.fakeNotif, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.notifIcon}>
             <MaterialCommunityIcons name="shield-alert" size={24} color="#D32F2F" />
          </View>
          <View style={styles.notifContent}>
            <Text style={styles.notifTitle}>🚨 ARES PROTOCOL ACTIVE</Text>
            <Text style={styles.notifBody}>Triggered by Gesture (Shake)</Text>
          </View>
          <Text style={styles.notifTime}>NOW</Text>
        </Animated.View>
      )}
      {!isCountingDown && (
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={24} color="#C51162" />
        </TouchableOpacity>
      )}
      {isCountingDown && (
        <TouchableOpacity style={styles.cancelFloating} onPress={cancelAlert}>
          <LinearGradient colors={['#FF80AB', '#F50057']} style={styles.cancelInner}>
            <MaterialCommunityIcons name="close" size={24} color="#FFF" />
            <Text style={styles.cancelText}>CANCEL</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
      <View style={styles.headerBox}>
        <MaterialCommunityIcons name="shield-lock-outline" size={42} color="#880E4F" />
        <Text style={styles.headerTitle}>ARES<Text style={styles.headerSub}>PROTOCOL</Text></Text>
      </View>
      <View style={[styles.statusBox, isCountingDown && styles.statusAlert]}>
        <Text style={styles.statusLabel}>STATUS</Text>
        <Text style={[styles.statusText, isCountingDown && styles.blinkText]}>
          {isCountingDown ? `SENDING IN ${countdown}s` : locationStatus}
        </Text>
        {trackingDocId && <View style={styles.activeBadge}><Text style={styles.activeText}>TRACKING ACTIVE</Text></View>}
      </View>
      <View style={styles.controls}>
        <TouchableOpacity onPress={() => !isCountingDown && startGracePeriod("HIGH")} disabled={isCountingDown} style={styles.btnWrapper}>
            <LinearGradient colors={isCountingDown ? ['#E1BEE7', '#CE93D8'] : ['#D50000', '#B71C1C']} style={styles.panicBtn}>
                <MaterialCommunityIcons name="alert-decagram" size={32} color="#FFF" />
                <View style={styles.btnContent}><Text style={styles.btnTitle}>CRITICAL</Text><Text style={styles.btnSub}>SOS + Video + GPS</Text></View>
            </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => !isCountingDown && startGracePeriod("MEDIUM")} disabled={isCountingDown} style={styles.btnWrapper}>
            <LinearGradient colors={isCountingDown ? ['#E1BEE7', '#CE93D8'] : ['#FF6D00', '#E65100']} style={styles.panicBtn}>
                <MaterialCommunityIcons name="alert-octagon" size={28} color="#FFF" />
                <View style={styles.btnContent}><Text style={styles.btnTitle}>DANGER</Text><Text style={styles.btnSub}>Alert + Tracking (No Video)</Text></View>
            </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => !isCountingDown && startGracePeriod("LOW")} disabled={isCountingDown} style={styles.btnWrapper}>
            <LinearGradient colors={isCountingDown ? ['#E1BEE7', '#CE93D8'] : ['#FBC02D', '#F9A825']} style={styles.panicBtn}>
                <MaterialCommunityIcons name="eye-plus" size={28} color="#FFF" />
                <View style={styles.btnContent}><Text style={styles.btnTitle}>SUSPICIOUS</Text><Text style={styles.btnSub}>Silent Monitor Only</Text></View>
            </LinearGradient>
        </TouchableOpacity>
        {trackingDocId && (
            <TouchableOpacity onPress={stopTracking}>
                <LinearGradient colors={['#00BFA5', '#00897B']} style={styles.safeBtn}>
                    <MaterialCommunityIcons name="check-circle-outline" size={24} color="#FFF" />
                    <Text style={styles.safeText}>I AM SAFE</Text>
                </LinearGradient>
            </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  background: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  hiddenCameraContainer: { position: 'absolute', top: -10, left: -10, width: 1, height: 1, overflow: 'hidden' },
  hiddenCamera: { flex: 1 },
  logoutBtn: { position: 'absolute', top: 50, right: 20, zIndex: 10, backgroundColor: 'rgba(255,255,255,0.8)', padding: 10, borderRadius: 30, elevation: 5 },
  cancelFloating: { position: 'absolute', top: 50, right: 20, zIndex: 99, shadowColor: "#C51162", elevation: 5 },
  cancelInner: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 30 },
  cancelText: { color: '#FFF', fontWeight: 'bold', fontSize: 14, marginLeft: 5 },
  headerBox: { alignItems: 'center', marginBottom: 20, marginTop: 40 },
  headerTitle: { fontSize: 32, color: '#880E4F', fontWeight: '900', letterSpacing: 1 },
  headerSub: { color: '#C51162', fontWeight: '300' },
  statusBox: { width: width * 0.9, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: '#FF80AB', padding: 15, borderRadius: 15, marginBottom: 20, alignItems: 'center' },
  statusAlert: { borderColor: '#D50000', backgroundColor: '#FFEBEE' },
  statusLabel: { color: '#880E4F', fontSize: 10, fontWeight: 'bold' },
  statusText: { color: '#C51162', fontSize: 18, fontWeight: 'bold', marginTop: 2 },
  blinkText: { color: '#D50000' },
  activeBadge: { marginTop: 5, backgroundColor: '#C51162', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 4 },
  activeText: { color: '#FFF', fontSize: 10, fontWeight: 'bold' },
  controls: { width: width * 0.9 },
  btnWrapper: { marginBottom: 12, borderRadius: 15, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 5, elevation: 4 },
  panicBtn: { paddingVertical: 18, paddingHorizontal: 20, borderRadius: 15, flexDirection: 'row', alignItems: 'center' },
  btnContent: { marginLeft: 15 },
  btnTitle: { color: '#FFF', fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },
  btnSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12 },
  safeBtn: { marginTop: 10, padding: 15, borderRadius: 50, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  safeText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },
  fakeNotif: {
    position: 'absolute', top: 50, width: width * 0.95, 
    backgroundColor: '#FFF', borderRadius: 12, padding: 15,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 4.65, elevation: 8, zIndex: 999
  },
  notifIcon: { marginRight: 15 },
  notifContent: { flex: 1 },
  notifTitle: { fontWeight: 'bold', fontSize: 14, color: '#D32F2F', marginBottom: 2 },
  notifBody: { fontSize: 12, color: '#333' },
  notifTime: { fontSize: 10, color: '#999', alignSelf: 'flex-start' }
});