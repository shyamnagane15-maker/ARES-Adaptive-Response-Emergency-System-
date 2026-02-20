import { Stack, useRouter, useSegments } from "expo-router";
import { onAuthStateChanged, User } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { auth } from "../firebaseConfig";

export default function RootLayout() {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const segments = useSegments();

  // 1. Firebase Listener
  useEffect(() => {
    const subscriber = onAuthStateChanged(auth, (currentUser) => {
      console.log("Auth State Changed. User:", currentUser ? "Logged In" : "Logged Out");
      setUser(currentUser);
      if (initializing) setInitializing(false);
    });
    return subscriber;
  }, []);

  // 2. Navigation Logic (The Gatekeeper)
  useEffect(() => {
    if (initializing) return;

    const currentRoute = segments[0]; // Abhi hum kahan hain?

    if (user) {
      // ✅ Agar User hai aur wo "emergency" par NAHI hai -> Tabhi bhejo
      if (currentRoute !== "emergency") {
        router.replace("/emergency");
      }
    } else {
      // ❌ Agar User nahi hai, aur wo login/register par nahi hai -> Login pe bhejo
      if (currentRoute !== "index" && currentRoute !== "register") {
        router.replace("/");
      }
    }
  }, [user, initializing, segments]);

  // 3. Loading Spinner
  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#FFF" }}>
        <ActivityIndicator size="large" color="#D81B60" />
      </View>
    );
  }

  // 4. Screens
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="register" />
      <Stack.Screen name="emergency" />
    </Stack>
  );
}