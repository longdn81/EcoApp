import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { AppText, Button } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';
import { useMarketplaceStore } from '@/stores/useMarketplaceStore';

export default function OrderDirectionsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orders = useEcoSaveStore((s) => s.orders);
  const userCoords = useMarketplaceStore((s) => s.userCoords);
  const remoteItems = useMarketplaceStore((s) => s.remoteItems);

  const order = useMemo(
    () => orders.find((o) => o.id === id) ?? orders[0],
    [id, orders]
  );

  const [travelMode, setTravelMode] = useState<'walk' | 'bike'>('walk');

  const destination = useMemo(() => {
    const matched = remoteItems.find((i) => i.id === order?.offerId);
    if (matched) {
      return { latitude: matched.latitude, longitude: matched.longitude };
    }
    return {
      latitude: userCoords.latitude + 0.006,
      longitude: userCoords.longitude + 0.005,
    };
  }, [order?.offerId, remoteItems, userCoords.latitude, userCoords.longitude]);

  const mapRegion = useMemo(() => {
    const midLat = (userCoords.latitude + destination.latitude) / 2;
    const midLng = (userCoords.longitude + destination.longitude) / 2;
    const latDelta = Math.max(0.015, Math.abs(userCoords.latitude - destination.latitude) * 2.2);
    const lngDelta = Math.max(0.015, Math.abs(userCoords.longitude - destination.longitude) * 2.2);
    return {
      latitude: midLat,
      longitude: midLng,
      latitudeDelta: latDelta,
      longitudeDelta: lngDelta,
    };
  }, [destination.latitude, destination.longitude, userCoords.latitude, userCoords.longitude]);

  if (!order) return null;

  const openExternalMaps = () => {
    const dirFlag = travelMode === 'walk' ? 'w' : 'd';
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?daddr=${destination.latitude},${destination.longitude}&dirflg=${dirFlag}`
        : `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}&travelmode=${travelMode === 'walk' ? 'walking' : 'driving'}`;
    void Linking.openURL(url);
  };

  const routeSteps = [
    `1. Xuất phát từ vị trí hiện tại của bạn hướng về ${order.pickupAddress}.`,
    `2. Di chuyển theo lộ trình gợi ý trên bản đồ (ước tính ${order.distanceLabel}).`,
    `3. Tới ${order.merchantName} và xuất trình mã QR tại quầy nhận nhanh EcoSave.`,
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1}>
        <XStack style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <YStack flex={1}>
            <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
              Dẫn đường đến điểm nhận
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {order.merchantName}
            </AppText>
          </YStack>
        </XStack>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 92 },
          ]}
        >
          {/* Real Interactive Route Map */}
          <View style={styles.mapCanvas}>
            <MapView
              style={styles.realMap}
              initialRegion={mapRegion}
              showsUserLocation
              showsMyLocationButton={false}
              showsCompass
            >
              <Marker
                coordinate={userCoords}
                title="Vị trí của bạn"
                pinColor={colors.info}
              />
              <Marker
                coordinate={destination}
                title={order.merchantName}
                description={order.pickupAddress}
                pinColor={colors.primaryDark}
              />
              <Polyline
                coordinates={[userCoords, destination]}
                strokeColor={colors.primary}
                strokeWidth={4}
              />
            </MapView>

            <View style={styles.etaBanner}>
              <Ionicons
                name={travelMode === 'walk' ? 'walk' : 'bicycle'}
                size={16}
                color={colors.primaryDark}
              />
              <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                {travelMode === 'walk'
                  ? `Đi bộ • ${order.distanceLabel}`
                  : `Xe máy • ${order.distanceLabel}`}
              </AppText>
            </View>
          </View>

          <XStack gap={8}>
            <Button
              label="Đi bộ"
              variant={travelMode === 'walk' ? 'primary' : 'outline'}
              onPress={() => setTravelMode('walk')}
              style={styles.flex1}
            />
            <Button
              label="Xe máy"
              variant={travelMode === 'bike' ? 'primary' : 'outline'}
              onPress={() => setTravelMode('bike')}
              style={styles.flex1}
            />
          </XStack>

          <Button
            label={
              Platform.OS === 'ios'
                ? 'Mở chỉ đường trên Apple Maps'
                : 'Mở chỉ đường trên Google Maps'
            }
            variant="outline"
            onPress={openExternalMaps}
          />

          <View style={styles.card}>
            <AppText variant="subhead" color="text" weight="700">
              Lộ trình chi tiết
            </AppText>
            {routeSteps.map((stepText) => (
              <XStack key={stepText} gap={8} style={styles.stepRow}>
                <Ionicons name="arrow-forward-circle" size={18} color={colors.primary} />
                <AppText variant="body" color="text" style={styles.stepText}>
                  {stepText}
                </AppText>
              </XStack>
            ))}
          </View>

          <View style={styles.card}>
            <AppText variant="body" color="text" weight="700">
              Địa chỉ & Khung giờ
            </AppText>
            <AppText variant="caption" color="textMuted">
              {order.pickupAddress}
            </AppText>
            <AppText variant="caption" color="primaryDark" weight="700">
              {`Khung giờ nhận: ${order.pickupSlot}`}
            </AppText>
          </View>
        </ScrollView>

        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) + 4 },
          ]}
        >
          <Button
            label="Tôi đã tới điểm nhận • Mở mã QR"
            onPress={() => router.replace(`/orders/qr/${order.id}` as Href)}
            style={styles.flex1}
          />
        </View>
      </YStack>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    gap: 14,
  },
  mapCanvas: {
    height: 260,
    borderRadius: radius.lg,
    backgroundColor: '#e8f5ee',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    overflow: 'hidden',
    position: 'relative',
  },
  realMap: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  etaBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  stepRow: {
    alignItems: 'flex-start',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
  },
});
