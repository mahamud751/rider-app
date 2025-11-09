import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { haversineKm } from '../utils/haversine';
import L from 'leaflet';

export default function MapScreen({ navigation }) {
  const { logout, user } = useAuth();
  const mapRef = useRef(null);
  const leafletMapRef = useRef(null);
  const pickupRef = useRef(null);
  const dropoffRef = useRef(null);
  const [selecting, setSelecting] = useState('pickup');
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [warning, setWarning] = useState('');

  // Chapainawabganj District approx bounds and center (Bangladesh)
  const DISTRICT = {
    minLat: 24.3,
    maxLat: 24.9,
    minLon: 88.0,
    maxLon: 88.5,
    center: { latitude: 24.6, longitude: 88.27 },
  };

  useEffect(() => {
    if (mapRef.current && !leafletMapRef.current) {
      const map = L.map(mapRef.current, {
        minZoom: 10,
        maxZoom: 17,
      }).setView([DISTRICT.center.latitude, DISTRICT.center.longitude], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(map);
      const bounds = L.latLngBounds(
        [DISTRICT.minLat, DISTRICT.minLon],
        [DISTRICT.maxLat, DISTRICT.maxLon]
      );
      map.setMaxBounds(bounds);
      map.fitBounds(bounds, { padding: [20, 20] });
      // Draw district boundary but keep it non-interactive so clicks reach the map
      L.rectangle(bounds, { color: '#0a84ff', weight: 2, interactive: false, fillOpacity: 0 }).addTo(map);

      // Try browser geolocation for centering
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            // Only center if inside bounds
            if (
              latitude >= DISTRICT.minLat &&
              latitude <= DISTRICT.maxLat &&
              longitude >= DISTRICT.minLon &&
              longitude <= DISTRICT.maxLon
            ) {
              map.setView([latitude, longitude], 14);
              const initial = { latitude, longitude };
              setPickup(initial);
              pickupRef.current = L.circleMarker([latitude, longitude], { color: '#34c759' }).addTo(map);
            }
          },
          () => {}
        );
      }

      map.on('click', (e) => {
        const latlng = e.latlng;
        const inside =
          latlng.lat >= DISTRICT.minLat &&
          latlng.lat <= DISTRICT.maxLat &&
          latlng.lng >= DISTRICT.minLon &&
          latlng.lng <= DISTRICT.maxLon;
        if (!inside) {
          setWarning('Please select within Chapainawabganj District.');
          return;
        }
        setWarning('');
        if (selecting === 'pickup') {
          setPickup({ latitude: latlng.lat, longitude: latlng.lng });
          if (pickupRef.current) {
            pickupRef.current.setLatLng(latlng);
          } else {
            pickupRef.current = L.circleMarker(latlng, { color: '#34c759' }).addTo(map);
          }
        } else {
          setDropoff({ latitude: latlng.lat, longitude: latlng.lng });
          if (dropoffRef.current) {
            dropoffRef.current.setLatLng(latlng);
          } else {
            dropoffRef.current = L.circleMarker(latlng, { color: '#ff3b30' }).addTo(map);
          }
        }
      });

      leafletMapRef.current = map;
    }
  }, [selecting]);

  const distance = haversineKm(pickup, dropoff);
  const baseFare = 3.0;
  const perKm = 1.25;
  const estimate = dropoff ? (baseFare + perKm * distance).toFixed(2) : null;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.mapContainer}>
        <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
      </View>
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
        <Text style={styles.note}>Click the map to set {selecting} location</Text>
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
  mapContainer: { flex: 1 },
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
    boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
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
    boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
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