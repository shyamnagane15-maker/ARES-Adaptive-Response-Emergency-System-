import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Firebase Imports
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // --- UPDATED LOGIN LOGIC ---
  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      console.log("Attempting login...");
      // 1. Firebase se Login karne waaste
      await signInWithEmailAndPassword(auth, email, password);
      console.log("Login Success!");

      // 2.  FORCE REDIRECT TO EMERGENCY PAGE (Jab login successful ho jaye)
      router.replace('/emergency'); 
      
    } catch (error: any) {
      console.log("Login Error:", error);
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <LinearGradient colors={['#FCE4EC', '#F8BBD0']} style={styles.background} />
      
      <View style={styles.logoBox}>
        <MaterialCommunityIcons name="shield-lock" size={80} color="#880E4F" />
        <Text style={styles.title}>ARES</Text>
        <Text style={styles.subtitle}>SAFETY PROTOCOL</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Email Address</Text>
        <TextInput 
          style={styles.input} 
          placeholder="Enter your email"
          placeholderTextColor="#B0BEC5"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput 
          style={styles.input} 
          placeholder="Enter your password"
          placeholderTextColor="#B0BEC5"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {loading ? (
          <ActivityIndicator size="large" color="#D81B60" style={{ marginTop: 20 }} />
        ) : (
          <TouchableOpacity style={styles.btn} onPress={handleLogin}>
            <Text style={styles.btnText}>ACCESS SYSTEM</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color="#FFF" style={{ marginLeft: 10 }} />
          </TouchableOpacity>
        )}

        {/*  THIS BUTTON WILL TAKE US TO REGISTER PAGE REGISTER PAGE */}
        <TouchableOpacity onPress={() => router.push('/register')} style={styles.linkBtn}>
          <Text style={styles.linkText}>New User? <Text style={{ fontWeight: 'bold', textDecorationLine: 'underline' }}>Create Account</Text></Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  background: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  
  logoBox: { alignItems: 'center', marginBottom: 50 },
  title: { fontSize: 40, fontWeight: '900', color: '#880E4F', letterSpacing: 5 },
  subtitle: { fontSize: 14, color: '#C2185B', letterSpacing: 2, marginTop: 5 },

  form: { width: '85%', backgroundColor: 'rgba(255,255,255,0.9)', padding: 25, borderRadius: 20, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  
  label: { color: '#880E4F', fontWeight: 'bold', marginBottom: 5, marginLeft: 5 },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#F8BBD0', color: '#333' },
  
  btn: { backgroundColor: '#D81B60', padding: 18, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 10, shadowColor: "#D81B60", shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },

  linkBtn: { marginTop: 25, alignItems: 'center' },
  linkText: { color: '#880E4F', fontSize: 14 }
});