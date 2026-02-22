import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Firebase Imports
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleType, setRoleType] = useState<'user' | 'admin'>('user'); // Step 1: 2 types of login

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      // 1. Authenticate via Firebase
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // 2. Fetch User Role from Firestore to verify they are logging into the correct portal
      const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        if (userData.role !== roleType) {
          Alert.alert("Access Denied", `You are registered as a ${userData.role}, not a ${roleType}.`);
          auth.signOut();
          setLoading(false);
          return;
        }

        // 3. Route based on role
        if (roleType === 'user') {
          router.replace('/emergency'); 
        } else {
          // Route for Admins/Rescue Personnel (You can change this path later)
          router.replace('/dashboard'); 
        }
      } else {
        Alert.alert("Error", "User data not found in database.");
      }
    } catch (error: any) {
      Alert.alert("Login Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <LinearGradient colors={['#FCE4EC', '#F8BBD0']} style={styles.background} />
      
      <View style={styles.logoBox}>
        <MaterialCommunityIcons name="shield-lock" size={80} color="#880E4F" />
        <Text style={styles.title}>ARES</Text>
        <Text style={styles.subtitle}>SAFETY PROTOCOL</Text>
      </View>

      <View style={styles.form}>
        {/* Role Selector Tabs */}
        <View style={styles.roleContainer}>
          <TouchableOpacity 
            style={[styles.roleBtn, roleType === 'user' && styles.roleBtnActive]} 
            onPress={() => setRoleType('user')}
          >
            <Text style={[styles.roleText, roleType === 'user' && styles.roleTextActive]}>Victim / User</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.roleBtn, roleType === 'admin' && styles.roleBtnActive]} 
            onPress={() => setRoleType('admin')}
          >
            <Text style={[styles.roleText, roleType === 'admin' && styles.roleTextActive]}>Rescue Admin</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Email Address</Text>
        <TextInput 
          style={styles.input} placeholder="Enter your email" placeholderTextColor="#B0BEC5"
          value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput 
          style={styles.input} placeholder="Enter your password" placeholderTextColor="#B0BEC5"
          value={password} onChangeText={setPassword} secureTextEntry
        />

        {loading ? (
          <ActivityIndicator size="large" color="#D81B60" style={{ marginTop: 20 }} />
        ) : (
          <TouchableOpacity style={styles.btn} onPress={handleLogin}>
            <Text style={styles.btnText}>ACCESS SYSTEM</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color="#FFF" style={{ marginLeft: 10 }} />
          </TouchableOpacity>
        )}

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
  logoBox: { alignItems: 'center', marginBottom: 30 },
  title: { fontSize: 40, fontWeight: '900', color: '#880E4F', letterSpacing: 5 },
  subtitle: { fontSize: 14, color: '#C2185B', letterSpacing: 2, marginTop: 5 },
  form: { width: '85%', backgroundColor: 'rgba(255,255,255,0.9)', padding: 25, borderRadius: 20, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  
  // New Styles for Role Selector
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, backgroundColor: '#FCE4EC', borderRadius: 10, padding: 5 },
  roleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  roleBtnActive: { backgroundColor: '#D81B60' },
  roleText: { color: '#880E4F', fontWeight: 'bold' },
  roleTextActive: { color: '#FFF' },

  label: { color: '#880E4F', fontWeight: 'bold', marginBottom: 5, marginLeft: 5 },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#F8BBD0', color: '#333' },
  btn: { backgroundColor: '#D81B60', padding: 18, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 10, shadowColor: "#D81B60", shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },
  linkBtn: { marginTop: 25, alignItems: 'center' },
  linkText: { color: '#880E4F', fontSize: 14 }
});