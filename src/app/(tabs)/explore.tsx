import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import {
  filterMarketplaceItems,
  useMarketplaceController,
} from '@/hooks/useMarketplaceController';
import {
  DEFAULT_FILTERS,
  type FilterState,
  type MarketplaceItem,
  type SegmentType,
} from '@/models/marketplace';
import {
  AppText,
  Button,
  CommunityGiftCard,
  EmptyRescueState,
  FilterBottomSheet,
  Input,
  MarketplaceItemCard,
  SurpriseBagCard,
} from '@/shared/components';
import type { QuickSegmentFilter } from '@/stores/useMarketplaceStore';

export { MOCK_MARKETPLACE_ITEMS as mockMarketplaceItems } from '@/models/marketplace';

const QUICK_SEGMENTS: { key: QuickSegmentFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'community_free', label: 'Đồ miễn phí 0đ' },
  { key: 'surprise_bag', label: 'Túi mù' },
  { key: 'flash_sale', label: 'Giảm cuối ngày' },
];

const RADIUS_CHIPS = [1, 3, 5, 10];

function regionForRadius(
  coords: { latitude: number; longitude: number },
  radiusKm: number
) {
  const delta = Math.max(0.018, (radiusKm * 2.5) / 111.32);
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const controller = useMarketplaceController();

  const [sheetVisible, setSheetVisible] = useState(false);
  const [draftFilters, setDraftFilters] = useState<FilterState>(controller.filters);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [addressInput, setAddressInput] = useState(controller.manualAddress);
  const [selectedMapItemId, setSelectedMapItemId] = useState<string>('');

  const { initializeLocationAndNearby } = controller;
  useEffect(() => {
    void initializeLocationAndNearby();
  }, [initializeLocationAndNearby]);

  const openLocationModal = () => {
    setAddressInput(controller.manualAddress);
    setLocationModalVisible(true);
  };

  const draftPreviewCount = useMemo(
    () =>
      filterMarketplaceItems(controller.allItems, draftFilters, {
        segment: controller.selectedSegment,
      }).length,
    [controller.allItems, controller.selectedSegment, draftFilters]
  );

  const selectedMapItem: MarketplaceItem | undefined = useMemo(
    () =>
      controller.filteredItems.find((i) => i.id === selectedMapItemId) ??
      controller.filteredItems[0],
    [controller.filteredItems, selectedMapItemId]
  );

  const surpriseItems = useMemo(
    () => controller.getSegmentItems('surprise'),
    [controller]
  );
  const freeItems = useMemo(
    () => controller.getSegmentItems('free'),
    [controller]
  );
  const markdownItems = useMemo(
    () => controller.getSegmentItems('markdown'),
    [controller]
  );
  const personalizedItems = useMemo(
    () => controller.getSegmentItems('personalized'),
    [controller]
  );

  const openOfferDetail = (item: MarketplaceItem) => {
    router.push(`/explore/${item.id}` as Href);
  };

  const openSegment = (type: SegmentType) => {
    router.push(`/explore/segment/${type}` as Href);
  };

  const openFilterSheet = () => {
    setDraftFilters(controller.filters);
    setSheetVisible(true);
  };

  const handleApplyFilters = (next: FilterState) => {
    controller.setFilters(next);
    setSheetVisible(false);
  };

  const handleResetFilters = () => {
    const clean: FilterState = { ...DEFAULT_FILTERS, categories: [], diets: [] };
    setDraftFilters(clean);
    controller.resetFilters();
    setSheetVisible(false);
  };

  const toggleDraftCategory = (category: string) => {
    setDraftFilters((curr) => ({
      ...curr,
      categories: curr.categories.includes(category)
        ? curr.categories.filter((c) => c !== category)
        : [...curr.categories, category],
    }));
  };

  const toggleDraftDiet = (diet: string) => {
    setDraftFilters((curr) => ({
      ...curr,
      diets: curr.diets.includes(diet)
        ? curr.diets.filter((d) => d !== diet)
        : [...curr.diets, diet],
    }));
  };

  const handleGrantLocation = async () => {
    const ok = await controller.requestLocationAccess();
    if (ok) {
      setLocationModalVisible(false);
    }
  };

  const handleSaveManualAddress = () => {
    const clean = addressInput.trim();
    if (clean) {
      controller.setManualAddress(clean);
      void controller.syncNearbyListings({
        ...controller.userCoords,
        areaName: clean,
        force: false,
      });
    }
    setLocationModalVisible(false);
  };

  const handleSeedMoreNearby = async () => {
    await controller.syncNearbyListings({
      ...controller.userCoords,
      areaName: addressInput.trim() || controller.manualAddress,
      force: true,
    });
  };

  const handleSelectRadius = (km: number) => {
    controller.setDistanceKm(km);
    mapRef.current?.animateToRegion(regionForRadius(controller.userCoords, km), 350);
  };

  const handleRecenterMap = () => {
    mapRef.current?.animateToRegion(
      regionForRadius(controller.userCoords, controller.filters.distanceKm),
      350
    );
  };

  const handleSelectMapMarker = (item: MarketplaceItem) => {
    setSelectedMapItemId(item.id);
    mapRef.current?.animateToRegion(
      {
        latitude: item.latitude,
        longitude: item.longitude,
        latitudeDelta: Math.max(0.015, (controller.filters.distanceKm * 1.4) / 111.32),
        longitudeDelta: Math.max(0.015, (controller.filters.distanceKm * 1.4) / 111.32),
      },
      280
    );
  };

  const renderMapView = () => (
    <YStack flex={1} gap={12}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.horizontalPills}
        contentContainerStyle={styles.horizontalPillsContent}
      >
        {RADIUS_CHIPS.map((km) => {
          const active = Math.abs(controller.filters.distanceKm - km) < 0.1;
          return (
            <Pressable
              key={km}
              onPress={() => handleSelectRadius(km)}
              style={[styles.radiusPill, active && styles.radiusPillActive]}
              accessibilityRole="button"
            >
              <AppText
                variant="caption"
                color={active ? 'white' : 'text'}
                weight="700"
                numberOfLines={1}
              >
                {`Bán kính ${km} km`}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.radarMapCard}>
        <MapView
          ref={mapRef}
          style={styles.realMap}
          initialRegion={regionForRadius(
            controller.userCoords,
            controller.filters.distanceKm
          )}
          showsUserLocation={controller.locationStatus === 'granted'}
          showsMyLocationButton={false}
          showsCompass
        >
          <Circle
            center={controller.userCoords}
            radius={controller.filters.distanceKm * 1000}
            strokeColor="#10b981"
            strokeWidth={2}
            fillColor="rgba(16, 185, 129, 0.12)"
          />

          {controller.filteredItems.map((item) => {
            const isSelected = selectedMapItem?.id === item.id;
            const isFree = item.type === 'community_free';

            return (
              <Marker
                key={item.id}
                coordinate={{
                  latitude: item.latitude,
                  longitude: item.longitude,
                }}
                onPress={() => handleSelectMapMarker(item)}
                tracksViewChanges={false}
              >
                <View
                  style={[
                    styles.mapPin,
                    isFree && styles.mapPinFree,
                    isSelected && styles.mapPinSelected,
                  ]}
                >
                  <AppText
                    variant="caption"
                    color="white"
                    weight="700"
                    numberOfLines={1}
                  >
                    {isFree ? '0đ' : `${Math.round(item.discountedPrice / 1000)}k`}
                  </AppText>
                </View>
              </Marker>
            );
          })}
        </MapView>

        {controller.isSyncingNearby ? (
          <View style={styles.mapLoadingPill}>
            <ActivityIndicator size="small" color={colors.primaryDark} />
            <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
              Đang tìm quán quanh đây...
            </AppText>
          </View>
        ) : null}

        <Pressable
          onPress={handleRecenterMap}
          style={styles.recenterBtn}
          accessibilityRole="button"
          accessibilityLabel="Định vị lại vị trí của tôi"
        >
          <Ionicons name="locate" size={18} color={colors.primaryDark} />
        </Pressable>
      </View>

      {selectedMapItem ? (
        <MarketplaceItemCard
          item={selectedMapItem}
          isFavorite={controller.wishlistIds.includes(selectedMapItem.id)}
          onToggleFavorite={controller.toggleWishlist}
          onPress={openOfferDetail}
        />
      ) : (
        <EmptyRescueState
          onExpandRadius={controller.expandRadiusToMax}
          onResetFilters={handleResetFilters}
        />
      )}
    </YStack>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        {/* C01 Header: Location (C24), Wishlist (C19), Recent (C20), Notifications (C25) */}
        <XStack style={styles.topHeader}>
          <Pressable
            onPress={openLocationModal}
            style={styles.locationBtn}
            accessibilityRole="button"
          >
            <View style={styles.locationIconBox}>
              <Ionicons name="location" size={16} color={colors.primary} />
            </View>
            <YStack style={styles.locationTextCol}>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                Khu vực giải cứu
              </AppText>
              <XStack gap={4} style={styles.inlineCenter}>
                <AppText
                  variant="body"
                  color="text"
                  weight="700"
                  numberOfLines={1}
                  style={styles.addressText}
                >
                  {controller.manualAddress}
                </AppText>
                <Ionicons name="chevron-down" size={15} color={colors.textMuted} />
              </XStack>
            </YStack>
          </Pressable>

          <XStack gap={8} style={styles.inlineCenter}>
            <Pressable
              onPress={() => openSegment('wishlist')}
              style={styles.headerIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Món ăn yêu thích"
            >
              <Ionicons name="heart-outline" size={20} color={colors.text} />
              {controller.wishlistIds.length > 0 ? (
                <View style={styles.badgeDot} />
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => openSegment('recent')}
              style={styles.headerIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Món đã xem gần đây"
            >
              <Ionicons name="time-outline" size={20} color={colors.text} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/explore/notifications' as Href)}
              style={styles.headerIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Thông báo khám phá"
            >
              <Ionicons name="notifications-outline" size={20} color={colors.text} />
              {controller.unreadNotificationCount > 0 ? (
                <View style={styles.notiBadge}>
                  <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                    {String(controller.unreadNotificationCount)}
                  </AppText>
                </View>
              ) : null}
            </Pressable>
          </XStack>
        </XStack>

        {/* C04 Search Bar + C06 Filter Trigger + C22 Map/List Toggle */}
        <XStack gap={8} style={styles.inlineCenter}>
          <Pressable
            onPress={() => router.push('/explore/search' as Href)}
            style={styles.searchTrigger}
            accessibilityRole="button"
          >
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <AppText
              variant="body"
              color="textMuted"
              numberOfLines={1}
              style={styles.searchPlaceholder}
            >
              Tìm bánh mì, túi mù, món 0đ...
            </AppText>
          </Pressable>

          <Pressable
            onPress={openFilterSheet}
            style={[
              styles.squareActionBtn,
              controller.activeFilterCount > 0 && styles.squareActionBtnActive,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Mở bộ lọc thông minh"
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={controller.activeFilterCount > 0 ? colors.white : colors.text}
            />
          </Pressable>

          <Pressable
            onPress={() =>
              controller.setViewMode(controller.viewMode === 'list' ? 'map' : 'list')
            }
            style={styles.mapToggleBtn}
            accessibilityRole="button"
            accessibilityLabel="Chuyển đổi bản đồ và danh sách"
          >
            <Ionicons
              name={controller.viewMode === 'list' ? 'map-outline' : 'list-outline'}
              size={18}
              color={colors.white}
            />
            <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
              {controller.viewMode === 'list' ? 'Bản đồ' : 'Danh sách'}
            </AppText>
          </Pressable>
        </XStack>

        {/* C24 Location Permission Prompt Banner when not granted */}
        {controller.locationStatus !== 'granted' ? (
          <Pressable
            onPress={() => {
              void handleGrantLocation();
            }}
            style={styles.permissionBanner}
            accessibilityRole="button"
          >
            <Ionicons name="navigate-circle" size={20} color={colors.primaryDark} />
            <AppText
              variant="caption"
              color="primaryDark"
              weight="600"
              numberOfLines={1}
              style={styles.permissionBannerText}
            >
              Bật định vị để tìm suất giải cứu gần bạn nhất
            </AppText>
            <AppText variant="caption" color="primary" weight="700" numberOfLines={1}>
              Cấp quyền
            </AppText>
          </Pressable>
        ) : null}

        {/* Horizontal Filter Pills — locked fixed height */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalPills}
          contentContainerStyle={styles.horizontalPillsContent}
        >
          {QUICK_SEGMENTS.map((seg) => {
            const active = controller.selectedSegment === seg.key;
            return (
              <Pressable
                key={seg.key}
                onPress={() => controller.setSelectedSegment(seg.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
                accessibilityRole="button"
              >
                <AppText
                  variant="caption"
                  color={active ? 'white' : 'text'}
                  weight="700"
                  numberOfLines={1}
                >
                  {seg.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {controller.viewMode === 'map' ? (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.feedContent}>
            {renderMapView()}
          </ScrollView>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.feedContent}>
            {/* Radar Realtime Banner -> C02 Map */}
            <Pressable
              onPress={() => controller.setViewMode('map')}
              style={styles.radarBanner}
              accessibilityRole="button"
            >
              <YStack style={styles.radarBannerLeft} gap={4}>
                <XStack gap={6} style={styles.inlineCenter}>
                  <Ionicons name="radio-outline" size={16} color={colors.white} />
                  <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                    RADAR CỨU TRỢ REALTIME
                  </AppText>
                </XStack>
                <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
                  {`${controller.filteredItems.length} ưu đãi trong bán kính ${controller.filters.distanceKm}km`}
                </AppText>
              </YStack>
              <View style={styles.radarBannerCta}>
                <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                  Mở bản đồ
                </AppText>
              </View>
            </Pressable>

            {/* Quick Segment Navigation Grid: C09, C10, C11, C21 */}
            <View style={styles.segmentGrid}>
              <Pressable
                onPress={() => openSegment('free')}
                style={styles.segmentTile}
                accessibilityRole="button"
              >
                <Ionicons name="gift-outline" size={20} color={colors.info} />
                <AppText variant="caption" color="text" weight="700" numberOfLines={1}>
                  Miễn phí 0đ
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => openSegment('markdown')}
                style={styles.segmentTile}
                accessibilityRole="button"
              >
                <Ionicons name="flash-outline" size={20} color={colors.error} />
                <AppText variant="caption" color="text" weight="700" numberOfLines={1}>
                  Giảm cuối ngày
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => openSegment('surprise')}
                style={styles.segmentTile}
                accessibilityRole="button"
              >
                <Ionicons name="bag-handle-outline" size={20} color={colors.primaryDark} />
                <AppText variant="caption" color="text" weight="700" numberOfLines={1}>
                  Túi mù
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => openSegment('personalized')}
                style={styles.segmentTile}
                accessibilityRole="button"
              >
                <Ionicons name="sparkles-outline" size={20} color={colors.warning} />
                <AppText variant="caption" color="text" weight="700" numberOfLines={1}>
                  Gợi ý AI
                </AppText>
              </Pressable>
            </View>

            {controller.filteredItems.length === 0 ? (
              <EmptyRescueState
                onExpandRadius={controller.expandRadiusToMax}
                onResetFilters={handleResetFilters}
              />
            ) : (
              <YStack gap={20}>
                {/* C10 End-of-Day Markdown Preview */}
                {controller.selectedSegment === 'all' && markdownItems.length > 0 ? (
                  <YStack gap={10}>
                    <XStack style={styles.sectionHeader}>
                      <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                        Giải cứu cuối ngày (-50% đến -70%)
                      </AppText>
                      <Pressable onPress={() => openSegment('markdown')} accessibilityRole="button">
                        <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                          Xem tất cả
                        </AppText>
                      </Pressable>
                    </XStack>
                    <MarketplaceItemCard
                      item={markdownItems[0]}
                      isFavorite={controller.wishlistIds.includes(markdownItems[0].id)}
                      onToggleFavorite={controller.toggleWishlist}
                      onPress={openOfferDetail}
                    />
                  </YStack>
                ) : null}

                {/* C11 Surprise Bags Preview */}
                {controller.selectedSegment === 'all' && surpriseItems.length > 0 ? (
                  <YStack gap={10}>
                    <XStack style={styles.sectionHeader}>
                      <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                        Khám phá Túi Mù bất ngờ
                      </AppText>
                      <Pressable onPress={() => openSegment('surprise')} accessibilityRole="button">
                        <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                          Xem tất cả
                        </AppText>
                      </Pressable>
                    </XStack>
                    <SurpriseBagCard
                      item={surpriseItems[0]}
                      isFavorite={controller.wishlistIds.includes(surpriseItems[0].id)}
                      onToggleFavorite={controller.toggleWishlist}
                      onPress={openOfferDetail}
                    />
                  </YStack>
                ) : null}

                {/* C09 Community 0đ Preview */}
                {controller.selectedSegment === 'all' && freeItems.length > 0 ? (
                  <YStack gap={10}>
                    <XStack style={styles.sectionHeader}>
                      <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                        Thực phẩm 0đ cộng đồng
                      </AppText>
                      <Pressable onPress={() => openSegment('free')} accessibilityRole="button">
                        <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                          Xem tất cả
                        </AppText>
                      </Pressable>
                    </XStack>
                    <CommunityGiftCard
                      item={freeItems[0]}
                      isFavorite={controller.wishlistIds.includes(freeItems[0].id)}
                      onToggleFavorite={controller.toggleWishlist}
                      onPress={openOfferDetail}
                    />
                  </YStack>
                ) : null}

                {/* C21 AI Personalized Banner */}
                {controller.selectedSegment === 'all' && personalizedItems.length > 0 ? (
                  <Pressable
                    onPress={() => openSegment('personalized')}
                    style={styles.aiCard}
                    accessibilityRole="button"
                  >
                    <XStack gap={10} style={styles.inlineCenter}>
                      <View style={styles.aiIconBox}>
                        <Ionicons name="sparkles" size={18} color={colors.primaryDark} />
                      </View>
                      <YStack flex={1} gap={2}>
                        <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                          Gợi ý dành riêng cho bạn
                        </AppText>
                        <AppText variant="caption" color="textMuted" numberOfLines={1}>
                          {personalizedItems[0].aiReason ?? 'Dựa trên khẩu vị & khu vực của bạn'}
                        </AppText>
                      </YStack>
                      <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
                    </XStack>
                  </Pressable>
                ) : null}

                {/* C03 Nearby Listing */}
                <YStack gap={10}>
                  <XStack style={styles.sectionHeader}>
                    <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                      {`Gần bạn nhất (${controller.filteredItems.length})`}
                    </AppText>
                    <Pressable onPress={() => openSegment('nearby')} accessibilityRole="button">
                      <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                        Mở danh sách
                      </AppText>
                    </Pressable>
                  </XStack>

                  {controller.filteredItems.map((item) => (
                    <MarketplaceItemCard
                      key={item.id}
                      item={item}
                      isFavorite={controller.wishlistIds.includes(item.id)}
                      onToggleFavorite={controller.toggleWishlist}
                      onPress={openOfferDetail}
                    />
                  ))}
                </YStack>
              </YStack>
            )}
          </ScrollView>
        )}
      </YStack>

      {/* C06 + C07 + C08 Advanced Filter Sheet */}
      <FilterBottomSheet
        visible={sheetVisible}
        filters={draftFilters}
        resultCount={draftPreviewCount}
        onClose={() => setSheetVisible(false)}
        onReset={handleResetFilters}
        onApply={handleApplyFilters}
        onUpdateDistance={(km) =>
          setDraftFilters((curr) => ({ ...curr, distanceKm: km }))
        }
        onToggleCategory={toggleDraftCategory}
        onToggleDiet={toggleDraftDiet}
        onToggleOnlyAvailable={(onlyAvailable) =>
          setDraftFilters((curr) => ({ ...curr, onlyAvailable }))
        }
        onChangeSort={(sortBy) =>
          setDraftFilters((curr) => ({ ...curr, sortBy }))
        }
      />

      {/* C24 Location Permission & Manual Address Modal */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.locationModalCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <XStack style={styles.sectionHeader}>
              <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                Vị trí giải cứu thực phẩm
              </AppText>
              <Pressable
                onPress={() => setLocationModalVisible(false)}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </XStack>

            <View style={styles.locationHero}>
              <Ionicons name="location" size={32} color={colors.primary} />
              <AppText variant="body" color="text" weight="700" align="center">
                Cho phép EcoSave truy cập vị trí
              </AppText>
              <AppText variant="caption" color="textMuted" align="center">
                Giúp tìm chính xác các túi mù, món giảm giá và đồ chia sẻ 0đ gần bạn trong bán kính 0.5km – 10km.
              </AppText>
            </View>

            <Button
              label="Cấp quyền vị trí tự động (GPS)"
              onPress={handleGrantLocation}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                Hoặc nhập địa chỉ thủ công
              </AppText>
              <View style={styles.dividerLine} />
            </View>

            <Input
              label="Khu vực / Quận / Phường"
              value={addressInput}
              onChangeText={setAddressInput}
              placeholder="VD: Phường Thảo Điền, TP. Thủ Đức"
            />

            <Button
              label="Lưu địa chỉ này"
              variant="outline"
              onPress={handleSaveManualAddress}
            />

            <Button
              label={
                controller.isSyncingNearby
                  ? 'Đang tạo quán mẫu...'
                  : 'Tạo thêm quán mẫu quanh đây'
              }
              variant="secondary"
              loading={controller.isSyncingNearby}
              disabled={controller.isSyncingNearby}
              onPress={() => {
                void handleSeedMoreNearby();
              }}
            />

            {controller.nearbyNotice ? (
              <AppText variant="caption" color="primaryDark" align="center">
                {controller.nearbyNotice}
              </AppText>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  locationIconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationTextCol: {
    flex: 1,
  },
  addressText: {
    fontSize: 14,
    lineHeight: 18,
    flexShrink: 1,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  notiBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  searchTrigger: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchPlaceholder: {
    fontSize: 14,
    flex: 1,
  },
  squareActionBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  squareActionBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  mapToggleBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  permissionBannerText: {
    flex: 1,
  },
  horizontalPills: {
    height: 40,
    flexGrow: 0,
  },
  horizontalPillsContent: {
    alignItems: 'center',
    gap: 8,
    paddingRight: 8,
  },
  filterPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  feedContent: {
    gap: 16,
    paddingBottom: 28,
  },
  radarBanner: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  radarBannerLeft: {
    flex: 1,
  },
  radarBannerCta: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  segmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segmentTile: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  sectionHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  aiCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: 14,
  },
  aiIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radiusPill: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  radiusPillActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  radarMapCard: {
    height: 320,
    borderRadius: radius.lg,
    backgroundColor: '#e8f5ee',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    overflow: 'hidden',
    position: 'relative',
  },
  realMap: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mapLoadingPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    elevation: 2,
  },
  mapPin: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.white,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  mapPinFree: {
    backgroundColor: colors.info,
  },
  mapPinSelected: {
    backgroundColor: colors.text,
  },
  recenterBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  locationModalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    gap: 14,
  },
  locationHero: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
});
