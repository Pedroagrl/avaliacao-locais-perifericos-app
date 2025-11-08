import React, { useContext, useEffect, useMemo, useState } from 'react';
import { View, ActivityIndicator, Text, TouchableOpacity, Linking, UIManager, Platform } from 'react-native';
import { ThemeContext } from './App';
import { db } from './firebaseConfig';

function hasAirMapViewManager() {
  const getCfg = UIManager.getViewManagerConfig ? UIManager.getViewManagerConfig('AIRMap') : null;
  const hasOld =
    typeof UIManager.hasViewManagerConfig === 'function'
      ? UIManager.hasViewManagerConfig('AIRMap')
      : false;
  return !!(getCfg || hasOld);
}

export default function MapaGeralScreen({ navigation }) {
  const { colors } = useContext(ThemeContext);
  const [items, setItems] = useState(null);
  const [mapsAvailable, setMapsAvailable] = useState(false);

  useEffect(() => {
    setMapsAvailable(hasAirMapViewManager());
  }, []);

  useEffect(() => {
    const unsub = db
      .collection('avaliacoes')
      .where('location', '!=', null)
      .orderBy('location')
      .limit(500)
      .onSnapshot((s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
        setItems(list);
      });
    return () => unsub();
  }, []);

  const first = items?.find?.((it) => it?.location)?.location || null;
  const osmCenter = useMemo(() => {
    if (first) {
      return { lat: first.latitude, lng: first.longitude };
    }
    return { lat: -3.7327, lng: -38.5269 };
  }, [first]);

  const openOSM = () => {
    const url = `https://www.openstreetmap.org/#map=13/${osmCenter.lat}/${osmCenter.lng}`;
    Linking.openURL(url);
  };

  if (!items) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
        <Text style={{ color: colors.subtext, marginTop: 8 }}>Carregando locais…</Text>
      </View>
    );
  }

  if (!mapsAvailable) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16, textAlign: 'center' }}>
          Mapa nativo indisponível neste ambiente.
        </Text>
        <Text style={{ color: colors.subtext, marginTop: 8, textAlign: 'center' }}>
          No Expo Snack, isso geralmente acontece quando a versão do {'\n'}
          <Text style={{ fontWeight: '700', color: colors.text }}>react-native-maps</Text> não está alinhada ao SDK.
        </Text>
        <TouchableOpacity
          onPress={openOSM}
          style={{ marginTop: 14, backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 }}
        >
          <Text style={{ color: '#fff', fontWeight: '800' }}>Abrir no OpenStreetMap</Text>
        </TouchableOpacity>

        <View style={{ height: 16 }} />
        <Text style={{ color: colors.subtext, fontSize: 12, textAlign: 'center' }}>
          Dica: remova e reinstale “react-native-maps” usando a versão compatível pelo Expo.
        </Text>
      </View>
    );
  }

  const RM = require('react-native-maps');
  const MapView = RM.default;
  const Marker = RM.Marker;

  const initial = first
    ? { latitude: first.latitude, longitude: first.longitude, latitudeDelta: 0.1, longitudeDelta: 0.1 }
    : { latitude: -3.7327, longitude: -38.5269, latitudeDelta: 0.2, longitudeDelta: 0.2 };

  return (
    <MapView style={{ flex: 1 }} initialRegion={initial}>
      {items.map((it) => {
        if (!it?.location) return null;
        const { latitude, longitude } = it.location;
        return (
          <Marker
            key={it.id}
            coordinate={{ latitude, longitude }}
            title={it.titulo || 'Local'}
            description={it.bairro || ''}
            onCalloutPress={() => navigation.navigate('Detalhes', { item: { ...it, id: it.id } })}
          />
        );
      })}
    </MapView>
  );
}
