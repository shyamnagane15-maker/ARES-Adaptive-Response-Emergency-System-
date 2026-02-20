import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// ✅ CORRECT IMPORTS (Standard Path)
// @ts-ignore: Ignore specific typescript warnings if they appear
import { getAuth, getReactNativePersistence, initializeAuth } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyAtaaZ7Li3P7IyRPtQVa8Axbp_VvMYpsO0",
  authDomain: "aresapp-tf404.firebaseapp.com",
  projectId: "aresapp-tf404",
  storageBucket: "aresapp-tf404.firebasestorage.app",
  messagingSenderId: "849148484453",
  appId: "1:849148484453:web:b751f79d73ff3350899f8c",
  measurementId: "G-PLCGS5274C" 
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ✅ FIX: 'any' type lagane se 'implicitly has any type' error gayab ho jayega
let auth: any;

try {
  // 💾 Persistence Try Karo
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
  console.log("✅ Firebase Auth with Persistence Initialized");
} catch (e) {
  // ⚠️ Agar fail ho jaye, toh Normal Auth use karo (App rukna nahi chahiye)
  console.log("⚠️ Persistence Failed, switching to default Auth:", e);
  auth = getAuth(app);
}

const storage = getStorage(app);

export { auth, db, storage };
