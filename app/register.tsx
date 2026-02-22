import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Firebase Imports
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import { auth, db } from '../firebaseConfig';

export default function RegisterScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [roleType, setRoleType] = useState<'user' | 'admin'>('user');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // User-Only Fields
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [relatives, setRelatives] = useState(['', '', '', '', '']); // Array of 5 strings

  const updateRelative = (index: number, value: string) => {
    const newRelatives = [...relatives];
    newRelatives[index] = value;
    setRelatives(newRelatives);
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleRegister = async () => {
    if (!email || !password || !fullName || !phone) {
      Alert.alert("Error", "Please fill in all core fields");
      return;
    }

    setLoading(true);
    try {
      // 1. Create Auth User
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      let uploadedPhotoUrl = "";

      // 2. If User role and photo selected, upload to Firebase Storage (Step 3)
      if (roleType === 'user' && photoUri) {
        const response = await fetch(photoUri);
        const blob = await response.blob();
        const storage = getStorage();
        const storageRef = ref(storage, `profile_photos/${user.uid}.jpg`);
        
        await uploadBytes(storageRef, blob);
        uploadedPhotoUrl = await getDownloadURL(storageRef);
      }

      // 3. Save all data to Firestore 'users' collection
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        role: roleType,
        fullName: fullName,
        phoneNumber: phone,
        email: email,
        photoUrl: uploadedPhotoUrl,
        emergencyContacts: roleType === 'user' ? relatives.filter(num => num.trim() !== '') : [],
        createdAt: new Date()
      });

      Alert.alert("Success", "Account Created Successfully!");
      router.replace('/'); // Send back to login

    } catch (error: any) {
      Alert.alert("Registration Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <LinearGradient colors={['#FCE4EC', '#F8BBD0']} style={styles.background} />
      
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.logoBox}>
          <MaterialCommunityIcons name="shield-account" size={60} color="#880E4F" />
          <Text style={styles.title}>REGISTRATION</Text>
        </View>

        <View style={styles.form}>
          {/* Role Selector */}
          <View style={styles.roleContainer}>
            <TouchableOpacity style={[styles.roleBtn, roleType === 'user' && styles.roleBtnActive]} onPress={() => setRoleType('user')}>
              <Text style={[styles.roleText, roleType === 'user' && styles.roleTextActive]}>Victim / User</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.roleBtn, roleType === 'admin' && styles.roleBtnActive]} onPress={() => setRoleType('admin')}>
              <Text style={[styles.roleText, roleType === 'admin' && styles.roleTextActive]}>Rescue Admin</Text>
            </TouchableOpacity>
          </View>

          {/* Core Fields */}
          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} placeholder="" placeholderTextColor="#B0BEC5" value={fullName} onChangeText={setFullName} />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput style={styles.input} placeholder="+91 9999999999" placeholderTextColor="#B0BEC5" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

          <Text style={styles.label}>Email Address</Text>
          <TextInput style={styles.input} placeholder="email@example.com" placeholderTextColor="#B0BEC5" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

          <Text style={styles.label}>Password</Text>
          <TextInput style={styles.input} placeholder="Secure Password" placeholderTextColor="#B0BEC5" value={password} onChangeText={setPassword} secureTextEntry />

          {/* Step 2: Conditional Fields specifically for Users */}
          {roleType === 'user' && (
            <View style={styles.userOnlySection}>
              <Text style={styles.sectionHeader}>Emergency Protocol Setup</Text>
              
              <Text style={styles.label}>Profile Photo (For Identification)</Text>
              <TouchableOpacity style={styles.photoUploadBtn} onPress={pickImage}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.previewImage} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="camera-plus" size={30} color="#880E4F" />
                    <Text style={styles.photoUploadText}>Tap to Upload</Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={styles.label}>5 Emergency Relatives Contacts</Text>
              {relatives.map((rel, index) => (
                <TextInput 
                  key={index}
                  style={styles.inputSmall} 
                  placeholder={`Relative ${index + 1} Number`} 
                  placeholderTextColor="#B0BEC5"
                  value={rel}
                  onChangeText={(val) => updateRelative(index, val)}
                  keyboardType="phone-pad"
                />
              ))}
            </View>
          )}

          {loading ? (
            <ActivityIndicator size="large" color="#D81B60" style={{ marginTop: 20 }} />
          ) : (
            <TouchableOpacity style={styles.btn} onPress={handleRegister}>
              <Text style={styles.btnText}>REGISTER SECURELY</Text>
              <MaterialCommunityIcons name="shield-check" size={20} color="#FFF" style={{ marginLeft: 10 }} />
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => router.back()} style={styles.linkBtn}>
            <Text style={styles.linkText}>Back to <Text style={{ fontWeight: 'bold', textDecorationLine: 'underline' }}>Login</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
  
  logoBox: { alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '900', color: '#880E4F', letterSpacing: 3, marginTop: 10 },
  
  form: { width: '85%', backgroundColor: 'rgba(255,255,255,0.9)', padding: 25, borderRadius: 20, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, backgroundColor: '#FCE4EC', borderRadius: 10, padding: 5 },
  roleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  roleBtnActive: { backgroundColor: '#D81B60' },
  roleText: { color: '#880E4F', fontWeight: 'bold' },
  roleTextActive: { color: '#FFF' },

  label: { color: '#880E4F', fontWeight: 'bold', marginBottom: 5, marginLeft: 5 },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#F8BBD0', color: '#333' },
  inputSmall: { backgroundColor: '#FFF', padding: 12, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#F8BBD0', color: '#333' },
  
  userOnlySection: { marginTop: 10, borderTopWidth: 1, borderColor: '#F8BBD0', paddingTop: 15 },
  sectionHeader: { color: '#C2185B', fontWeight: 'bold', fontSize: 16, marginBottom: 15, textAlign: 'center' },
  
  photoUploadBtn: { backgroundColor: '#FCE4EC', height: 120, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: '#D81B60', borderStyle: 'dashed' },
  photoUploadText: { color: '#880E4F', marginTop: 5, fontWeight: 'bold' },
  previewImage: { width: '100%', height: '100%', borderRadius: 10 },

  btn: { backgroundColor: '#D81B60', padding: 18, borderRadius: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 10, shadowColor: "#D81B60", shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },
  linkBtn: { marginTop: 20, alignItems: 'center' },
  linkText: { color: '#880E4F', fontSize: 14 }
});