import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function RescueTracker() {
  const [eta, setEta] = useState<number | null>(null);
  const [distance, setDistance] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Using dummy coordinates (Indore region) for testing the UI
  const victimLocation = { latitude: 22.7196, longitude: 75.8577 }; 
  const helperLocation = { latitude: 22.7533, longitude: 75.8937 }; 

  useEffect(() => {
    const fetchRouteData = async () => {
      try {
        setLoading(true);
        const start = `${helperLocation.longitude},${helperLocation.latitude}`;
        const end = `${victimLocation.longitude},${victimLocation.latitude}`;
        
        const url = `https://router.project-osrm.org/route/v1/driving/${start};${end}?overview=false`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.routes && data.routes.length > 0) {
          const distanceInMeters = data.routes[0].distance;
          const durationInSeconds = data.routes[0].duration;

          setEta(Math.round(durationInSeconds / 60));
          setDistance((distanceInMeters / 1000).toFixed(1));
        }
      } catch (error) {
        console.error("Routing error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRouteData();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>🚨 HELP IS ON THE WAY</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#FF3B30" />
      ) : (
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.label}>ETA</Text>
            <Text style={styles.value}>{eta} min</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statBox}>
            <Text style={styles.label}>DISTANCE</Text>
            <Text style={styles.value}>{distance} km</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1C1C1E',
    padding: 20,
    borderRadius: 15,
    margin: 15,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  header: {
    color: '#FF3B30',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    letterSpacing: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 2,
    height: 40,
    backgroundColor: '#333',
    marginHorizontal: 15,
  },
  label: {
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  value: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
});