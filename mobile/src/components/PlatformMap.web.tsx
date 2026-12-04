import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const Marker = ({ children }: any) => {
  return <View style={styles.markerWrapper}>{children}</View>;
};

export const Circle = (_props: any) => {
  return null;
};

const MapView = ({ style, region, initialRegion, children }: any) => {
  const coords = region || initialRegion || {
    latitude: -6.2088,
    longitude: 106.8456,
    latitudeDelta: 0.008,
    longitudeDelta: 0.008,
  };
  const lat = Number(coords.latitude || -6.2088);
  const lng = Number(coords.longitude || 106.8456);
  const delta = Number(coords.latitudeDelta || 0.006);

  // OpenStreetMap bounding box around the event coordinates
  const bbox = `${(lng - delta).toFixed(5)}%2C${(lat - delta).toFixed(5)}%2C${(lng + delta).toFixed(5)}%2C${(lat + delta).toFixed(5)}`;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(5)}%2C${lng.toFixed(5)}`;

  const IframeElement: any = 'iframe';

  return (
    <View style={[styles.webMapContainer, style]}>
      {/* Fallback Styled Map Grid (if offline) */}
      <View style={styles.gridHorizontal1} />
      <View style={styles.gridHorizontal2} />
      <View style={styles.gridHorizontal3} />
      <View style={styles.gridVertical1} />
      <View style={styles.gridVertical2} />
      <View style={styles.gridVertical3} />
      <View style={styles.roadMain} />
      <View style={styles.roadCross} />

      {/* Live Interactive OpenStreetMap Embed */}
      <View style={styles.iframeWrapper}>
        <IframeElement
          key={`${lat.toFixed(4)}-${lng.toFixed(4)}-${delta.toFixed(4)}`}
          src={osmEmbedUrl}
          style={{
            border: 0,
            width: '100%',
            height: '100%',
          }}
          loading="lazy"
          title="FND Production Venue Map"
        />
      </View>

      {/* Center 100m Geofence Radar Overlay (pointerEvents="none" so map stays draggable) */}
      <View pointerEvents="none" style={styles.centerOverlay}>
        <View style={styles.geofenceOuterRing}>
          <View style={styles.geofenceInnerRing}>{children}</View>
        </View>
        <View style={styles.coordBadge}>
          <Text style={styles.coordText}>
            📍 Zona Geofence (Radius 100m) • {lat.toFixed(4)}, {lng.toFixed(4)}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  webMapContainer: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  iframeWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
  },
  centerOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    marginBottom: 80,
  },
  gridHorizontal1: {
    position: 'absolute',
    top: '25%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  gridHorizontal2: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  gridHorizontal3: {
    position: 'absolute',
    top: '75%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  gridVertical1: {
    position: 'absolute',
    left: '25%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#CBD5E1',
  },
  gridVertical2: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#CBD5E1',
  },
  gridVertical3: {
    position: 'absolute',
    left: '75%',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#CBD5E1',
  },
  roadMain: {
    position: 'absolute',
    width: '140%',
    height: 18,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#CBD5E1',
    transform: [{ rotate: '-18deg' }],
  },
  roadCross: {
    position: 'absolute',
    width: 14,
    height: '140%',
    backgroundColor: '#F8FAFC',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#CBD5E1',
    transform: [{ rotate: '22deg' }],
  },
  geofenceOuterRing: {
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 2.5,
    borderColor: 'rgba(249, 115, 22, 0.9)',
    backgroundColor: 'rgba(249, 115, 22, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  geofenceInnerRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: 'rgba(249, 115, 22, 0.5)',
    backgroundColor: 'rgba(249, 115, 22, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coordBadge: {
    marginTop: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  coordText: {
    color: '#F8FAFC',
    fontSize: 11,
    fontWeight: '700',
  },
});

export default MapView;
