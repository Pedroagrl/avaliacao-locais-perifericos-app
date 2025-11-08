import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, Platform } from 'react-native';

let MapView, Polygon, PROVIDER_GOOGLE;
if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default || Maps.MapView;
  Polygon = Maps.Polygon;
  PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
}

export default function MapBairro({
  polygonCoords = [],
  bboxCoords = null,
  center = null,
  dark = false,
  backgroundColor = '#fff',
}) {
  if (Platform.OS === 'web') {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor,
          paddingHorizontal: 12,
        }}
      >
        <Text style={{ color: dark ? '#ccc' : '#555', textAlign: 'center' }}>
          O mapa não é renderizado no preview Web. Teste em um dispositivo ou emulador.
        </Text>
      </View>
    );
  }

  const mapRef = useRef(null);

  const polyFill = dark ? 'rgba(100,150,255,0.20)' : 'rgba(30,100,255,0.20)';
  const polyStroke = dark ? 'rgba(120,170,255,0.85)' : 'rgba(0,90,255,0.85)';

  const initialRegion = useMemo(() => {
    const lat = center?.latitude ?? polygonCoords?.[0]?.latitude ?? -3.7327; // Fortaleza fallback
    const lng = center?.longitude ?? polygonCoords?.[0]?.longitude ?? -38.5270;
    return {
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    };
  }, [center, polygonCoords]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;

    const coords =
      polygonCoords?.length >= 3
        ? polygonCoords
        : bboxCoords?.length >= 2
        ? bboxToPolyline(bboxCoords)
        : null;

    if (coords && coords.length >= 2) {
      m.fitToCoordinates(coords, {
        edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
        animated: false,
      });
    }
  }, [polygonCoords, bboxCoords]);

  return (
    <MapView
      ref={mapRef}
      provider={PROVIDER_GOOGLE}
      style={{ flex: 1 }}
      initialRegion={initialRegion}
      customMapStyle={dark ? DARK_STYLE : []}
      mapType="standard"
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      showsCompass={false}
      showsIndoors={false}
      showsMyLocationButton={false}
      showsUserLocation={false}
    >
      {polygonCoords?.length >= 3 ? (
        <Polygon
          coordinates={polygonCoords}
          strokeColor={polyStroke}
          fillColor={polyFill}
          strokeWidth={2}
        />
      ) : null}
    </MapView>
  );
}

function bboxToPolyline(bbox) {
  return bbox.map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
}

const DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#1d1d1d' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a3a3a3' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1d1d1d' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2a2a2a' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#b3b3b3' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#b3b3b3' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f151f' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8aa1c7' }] },
];
