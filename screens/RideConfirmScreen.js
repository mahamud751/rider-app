import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';

export default function RideConfirmScreen({ route, navigation }) {
  const { pickup, dropoff, estimate } = route.params || {};
  const [searching, setSearching] = useState(false);
  const [driverFound, setDriverFound] = useState(false);

  const onConfirm = async () => {
    setSearching(true);
    setDriverFound(false);
    // Simulate driver matching
    setTimeout(() => {
      setDriverFound(true);
      setSearching(false);
    }, 2000);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Ride</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Pickup</Text>
        <Text style={styles.value}>{pickup ? `${pickup.latitude.toFixed(4)}, ${pickup.longitude.toFixed(4)}` : '--'}</Text>
        <Text style={[styles.label, { marginTop: 8 }]}>Drop-off</Text>
        <Text style={styles.value}>{dropoff ? `${dropoff.latitude.toFixed(4)}, ${dropoff.longitude.toFixed(4)}` : '--'}</Text>
        <Text style={[styles.label, { marginTop: 8 }]}>Estimated Fare</Text>
        <Text style={styles.value}>{estimate ? `$${estimate}` : '--'}</Text>
      </View>

      <TouchableOpacity style={styles.confirmBtn} onPress={onConfirm} disabled={searching}>
        <Text style={styles.confirmText}>{searching ? 'Requesting...' : 'Confirm and Request'}</Text>
      </TouchableOpacity>

      {searching && (
        <View style={styles.statusRow}>
          <ActivityIndicator />
          <Text style={{ marginLeft: 8 }}>Searching for a driver...</Text>
        </View>
      )}
      {driverFound && (
        <View style={styles.statusRow}>
          <Text style={{ fontWeight: '600' }}>Driver matched! ETA 5 min.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  title: { fontSize: 24, fontWeight: '600' },
  card: { marginTop: 16, borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 16 },
  label: { color: '#666' },
  value: { fontSize: 16, fontWeight: '500' },
  confirmBtn: { marginTop: 20, backgroundColor: '#111', borderRadius: 10, padding: 14, alignItems: 'center' },
  confirmText: { color: 'white', fontWeight: '600' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
});