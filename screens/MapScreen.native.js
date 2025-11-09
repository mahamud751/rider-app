import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { haversineKm } from '../utils/haversine';

export default function MapScreen({ navigation }) {
  const { logout, user } = useAuth();
  // Chapainawabganj District approx bounds and center (Bangladesh)
  const DISTRICT = {
    minLat: 24.3,
    maxLat: 24.9,
    minLon: 88.0,
    maxLon: 88.5,
    center: { latitude: 24.6, longitude: 88.27 },
  };

  const clamp = (r) => ({
    latitude: Math.min(Math.max(r.latitude, DISTRICT.minLat), DISTRICT.maxLat),
    longitude: Math.min(Math.max(r.longitude, DISTRICT.minLon), DISTRICT.maxLon),
    latitudeDelta: r.latitudeDelta,
    longitudeDelta: r.longitudeDelta,
  });

  const [region, setRegion] = useState({
    latitude: DISTRICT.center.latitude,
    longitude: DISTRICT.center.longitude,
    latitudeDelta: 0.18,
    longitudeDelta: 0.18,
  });
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [selecting, setSelecting] = useState('pickup'); // 'pickup' | 'dropoff'
  const [warning, setWarning] = useState('');

  // Avoid importing react-native-maps on web to prevent bundling errors.
  let MapViewComp = null;
  let MarkerComp = null;
  let PolygonComp = null;
  if (Platform.OS !== 'web') {
    const RNMaps = require('react-native-maps');
    MapViewComp = RNMaps.default;
    MarkerComp = RNMaps.Marker;
    PolygonComp = RNMaps.Polygon;
  }

  useEffect(() => {
    // Initialize pickup at district center
    setPickup({ latitude: DISTRICT.center.latitude, longitude: DISTRICT.center.longitude });
  }, []);

  const onLongPress = (e) => {
    const coord = e.nativeEvent.coordinate;
    const inside =
      coord.latitude >= DISTRICT.minLat &&
      coord.latitude <= DISTRICT.maxLat &&
      coord.longitude >= DISTRICT.minLon &&
      coord.longitude <= DISTRICT.maxLon;
    if (!inside) {
      setWarning('Please select within Chapainawabganj District.');
      return;
    }
    setWarning('');
    if (selecting === 'pickup') {
      setPickup({ latitude: coord.latitude, longitude: coord.longitude });
    } else {
      setDropoff({ latitude: coord.latitude, longitude: coord.longitude });
    }
  };

  const distance = haversineKm(pickup, dropoff);
  const baseFare = 3.0; // base fee
  const perKm = 1.25; // price per km
  const estimate = dropoff ? (baseFare + perKm * distance).toFixed(2) : null;

  return (
    <View style={{ flex: 1 }}>
      {Platform.OS === 'web' ? (
        <View style={styles.webFallback}>
          <Text style={{ textAlign: 'center' }}>
            Map preview is best on iOS/Android. Use long-press on mobile to select pickup/drop-off.
          </Text>
        </View>
      ) : (
        region && MapViewComp && (
          <MapViewComp
            style={styles.map}
            region={region}
            onRegionChangeComplete={(r) => setRegion(clamp(r))}
            onLongPress={onLongPress}
          >
            {pickup && <MarkerComp coordinate={pickup} title="Pickup" pinColor="#34c759" />}
            {dropoff && <MarkerComp coordinate={dropoff} title="Drop-off" pinColor="#ff3b30" />}
            {PolygonComp && (
              <PolygonComp
                coordinates={[
                  { latitude: DISTRICT.minLat, longitude: DISTRICT.minLon },
                  { latitude: DISTRICT.minLat, longitude: DISTRICT.maxLon },
                  { latitude: DISTRICT.maxLat, longitude: DISTRICT.maxLon },
                  { latitude: DISTRICT.maxLat, longitude: DISTRICT.minLon },
                ]}
                strokeColor="#0a84ff"
                fillColor="rgba(10,132,255,0.08)"
                strokeWidth={2}
              />
            )}
          </MapViewComp>
        )
      )}

      <View style={styles.topBar}>
        <Text style={styles.greeting}>Hi, {user?.name || user?.email}</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.link}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomCard}>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.toggle, selecting === 'pickup' && styles.toggleActive]}
            onPress={() => setSelecting('pickup')}
          >
            <Text style={[styles.toggleText, selecting === 'pickup' && styles.toggleTextActive]}>Pickup</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggle, selecting === 'dropoff' && styles.toggleActive]}
            onPress={() => setSelecting('dropoff')}
          >
            <Text style={[styles.toggleText, selecting === 'dropoff' && styles.toggleTextActive]}>Drop-off</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.note}>Long-press the map to set {selecting} location</Text>
        {warning ? <Text style={styles.warning}>{warning}</Text> : null}
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.label}>Distance</Text>
            <Text style={styles.value}>{distance ? distance.toFixed(2) + ' km' : '--'}</Text>
          </View>
          <View>
            <Text style={styles.label}>Estimate</Text>
            <Text style={styles.value}>{estimate ? `$${estimate}` : '--'}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.requestBtn, !(pickup && dropoff) && styles.requestBtnDisabled]}
          disabled={!(pickup && dropoff)}
          onPress={() => navigation.navigate('RideConfirm', { pickup, dropoff, estimate })}
        >
          <Text style={styles.requestText}>Request Ride</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  webFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  topBar: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  greeting: { fontWeight: '600' },
  link: { color: '#0a84ff' },
  bottomCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  row: { flexDirection: 'row', gap: 8 },
  toggle: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, alignItems: 'center' },
  toggleActive: { backgroundColor: '#111', borderColor: '#111' },
  toggleText: { color: '#111' },
  toggleTextActive: { color: '#fff', fontWeight: '600' },
  note: { marginTop: 8, color: '#666' },
  warning: { marginTop: 8, color: '#ff3b30' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  label: { color: '#666' },
  value: { fontSize: 18, fontWeight: '600' },
  requestBtn: { marginTop: 16, backgroundColor: '#34c759', padding: 14, borderRadius: 10, alignItems: 'center' },
  requestBtnDisabled: { opacity: 0.5 },
  requestText: { color: '#fff', fontWeight: '600' },
});