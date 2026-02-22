import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export default function RescueDashboard() {
  // State to manage what phase of the rescue we are in
  const [alertStatus, setAlertStatus] = useState('idle'); // 'idle', 'searching', 'accepted'
  
  // Defaulting to Indore coordinates
  const [userLocation, setUserLocation] = useState({ 
    latitude: 22.7196, 
    longitude: 75.8577 
  }); 
  
  const [rescuerLocation, setRescuerLocation] = useState(null);

  // Simulated SOS Trigger
  const handleSOSPress = (emergencyType) => {
    setAlertStatus('searching');
    console.log(`SOS Triggered: ${emergencyType}`);
    
    // Simulating a rescue team accepting the request after 3 seconds
    setTimeout(() => {
      setAlertStatus('accepted');
      // Spawning the rescuer slightly northeast of the user
      setRescuerLocation({ 
        latitude: 22.7250, 
        longitude: 75.8600 
      });
    }, 3000);
  };

  return (
    <View style={styles.container}>
      
      {/* Top Half: Live Map */}
      <View style={styles.mapContainer}>
        <MapView 
          style={styles.map}
          initialRegion={{
            ...userLocation,
            latitudeDelta: 0.05, // Controls how zoomed in the map is
            longitudeDelta: 0.05,
          }}
        >
          {/* Victim Marker */}
          <Marker 
            coordinate={userLocation} 
            title="You" 
            pinColor="red" 
          />
          
          {/* Rescuer Marker (Only appears if alert is accepted) */}
          {alertStatus === 'accepted' && rescuerLocation && (
            <Marker 
              coordinate={rescuerLocation} 
              title="Rescue Team" 
              pinColor="blue" 
            />
          )}
        </MapView>

        {/* Floating ETA Card */}
        {alertStatus === 'accepted' && (
          <View style={styles.etaCard}>
            <Text style={styles.etaText}>Help is arriving in 4 mins</Text>
            <Text style={styles.distanceText}>Distance: 1.2 km</Text>
          </View>
        )}
      </View>

      {/* Bottom Half: SOS Buttons */}
      <View style={styles.controlsContainer}>
        {alertStatus === 'idle' && <Text style={styles.statusText}>Press a button in an emergency</Text>}
        {alertStatus === 'searching' && <Text style={styles.statusText}>Locating nearest team...</Text>}
        {alertStatus === 'accepted' && <Text style={styles.statusText}>Team dispatched. Stay calm.</Text>}
        
        <TouchableOpacity style={[styles.sosButton, { backgroundColor: '#FF4C4C' }]} onPress={() => handleSOSPress('medical')}>
          <Text style={styles.buttonText}>Medical SOS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.sosButton, { backgroundColor: '#FF8C00' }]} onPress={() => handleSOSPress('police')}>
          <Text style={styles.buttonText}>Police SOS</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.sosButton, { backgroundColor: '#5D3FD3' }]} onPress={() => handleSOSPress('fire')}>
          <Text style={styles.buttonText}>Fire SOS</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  mapContainer: { flex: 0.55, position: 'relative' },
  map: { width: '100%', height: '100%' },
  etaCard: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  etaText: { fontSize: 18, fontWeight: 'bold', color: 'green', textAlign: 'center' },
  distanceText: { fontSize: 14, color: '#555', marginTop: 5, textAlign: 'center' },
  controlsContainer: { flex: 0.45, padding: 20, justifyContent: 'space-evenly' },
  statusText: { color: 'white', textAlign: 'center', fontSize: 16, marginBottom: 5, fontWeight: 'bold' },
  sosButton: {
    paddingVertical: 18,
    borderRadius: 15,
    alignItems: 'center',
    elevation: 3,
  },
  buttonText: { color: 'white', fontSize: 20, fontWeight: 'bold', letterSpacing: 1 },
});