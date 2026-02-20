import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../firebaseConfig';

export default function RegisterScreen() {
  const router = useRouter();
  
  // Form State
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');       // ✅ Your Number
  const [emergencyContact, setEmergencyContact] = useState(''); // ✅ Guardian Number
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    // 1. Validation
    if (!fullName || !email || !password || !phoneNumber || !emergencyContact) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (phoneNumber.length < 10 || emergencyContact.length < 10) {
      Alert.alert('Error', 'Please enter valid phone numbers');
      return;
    }

    setLoading(true);
    try {
      // 2. Create User in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 3. Save User Details + Emergency Contact to Firestore
      await setDoc(doc(db, "users", user.uid), {
        fullName: fullName,
        email: email,
        phoneNumber: phoneNumber,           // ✅ Saved: User's Phone
        emergencyContact: emergencyContact, // ✅ Saved: Guardian's Phone
        createdAt: new Date(),
        userId: user.uid
      });

      Alert.alert("Success", "Account Created! Please Login.");
      router.replace('/'); // Send to Login Screen
    } catch (error: any) {
      Alert.alert('Registration Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"} 
      style={styles.container}
    >
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        
        {/* Header Section */}
        <LinearGradient colors={['#880E4F', '#C2185B']} style={styles.header}>
          <MaterialCommunityIcons name="shield-account" size={80} color="#FFF" />
          <Text style={styles.title}>Join ARES</Text>
          <Text style={styles.subtitle}>Create your secure account</Text>
        </LinearGradient>

        {/* Form Section */}
        <View style={styles.formContainer}>
          
          {/* Full Name Input */}
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="account" size={20} color="#880E4F" style={styles.icon} />
            <TextInput 
              style={styles.input} 
              placeholder="Full Name" 
              value={fullName} 
              onChangeText={setFullName} 
              placeholderTextColor="#666"
            />
          </View>

          {/* ✅ Your Phone Number Input */}
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="cellphone" size={20} color="#880E4F" style={styles.icon} />
            <TextInput 
              style={styles.input} 
              placeholder="Your Phone Number" 
              value={phoneNumber} 
              onChangeText={setPhoneNumber} 
              keyboardType="phone-pad"
              maxLength={15}
              placeholderTextColor="#666"
            />
          </View>

          {/* ✅ Emergency Contact Input (ICON FIXED HERE) */}
          <View style={[styles.inputWrapper, { borderColor: '#D81B60', borderWidth: 1 }]}>
            {/* 👇 "contact-phone" ko replace karke "card-account-phone" kar diya */}
            <MaterialCommunityIcons name="card-account-phone" size={20} color="#D81B60" style={styles.icon} />
            <TextInput 
              style={styles.input} 
              placeholder="Parent/Emergency Number" 
              value={emergencyContact} 
              onChangeText={setEmergencyContact} 
              keyboardType="phone-pad"
              maxLength={15}
              placeholderTextColor="#D81B60"
            />
          </View>

          {/* Email Input */}
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="email" size={20} color="#880E4F" style={styles.icon} />
            <TextInput 
              style={styles.input} 
              placeholder="Email Address" 
              value={email} 
              onChangeText={setEmail} 
              autoCapitalize="none" 
              keyboardType="email-address"
              placeholderTextColor="#666"
            />
          </View>

          {/* Password Input */}
          <View style={styles.inputWrapper}>
            <MaterialCommunityIcons name="lock" size={20} color="#880E4F" style={styles.icon} />
            <TextInput 
              style={styles.input} 
              placeholder="Password" 
              value={password} 
              onChangeText={setPassword} 
              secureTextEntry 
              placeholderTextColor="#666"
            />
          </View>

          {/* Register Button */}
          <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnText}>REGISTER</Text>}
          </TouchableOpacity>

          {/* Login Link */}
          <TouchableOpacity onPress={() => router.back()} style={styles.linkBox}>
            <Text style={styles.linkText}>Already have an account? Login</Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FCE4EC' },
  header: { height: 280, justifyContent: 'center', alignItems: 'center', borderBottomLeftRadius: 50, borderBottomRightRadius: 50, paddingTop: 40 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#FFF', marginTop: 10 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)', marginTop: 5 },
  formContainer: { flex: 1, padding: 20, marginTop: 20 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 10, marginBottom: 15, paddingHorizontal: 15, elevation: 2, height: 50 },
  icon: { marginRight: 10 },
  input: { flex: 1, height: 50, color: '#333', fontSize: 16 },
  btn: { backgroundColor: '#C2185B', borderRadius: 10, height: 50, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 3 },
  btnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 1 },
  linkBox: { marginTop: 20, alignItems: 'center', paddingBottom: 20 },
  linkText: { color: '#880E4F', fontWeight: 'bold', fontSize: 14 }
});