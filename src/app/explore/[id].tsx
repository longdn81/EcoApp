import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { useMarketplaceController } from '@/hooks/useMarketplaceController';
import { formatDistance, formatVnd } from '@/models/marketplace';
import {
  AppText,
  Button,
  MerchantBadge,
  PickupTimeSlotPicker,
} from '@/shared/components';

export default function OfferDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const controller = useMarketplaceController();

  const offer = useMemo(() => controller.getOfferById(id), [controller, id]);
  const merchant = useMemo(
    () => controller.getMerchantById(offer.merchantId),
    [controller, offer.merchantId]
  );

  const isFreeCommunity = offer.type === 'community_free';
  const isSoldOut = offer.remainingStock <= 0;
  const isFavorite = controller.wishlistIds.includes(offer.id);
  const isAlreadyReserved = controller.reservedOfferIds.includes(offer.id);

  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    offer.pickupSlots.find((s) => s.remaining > 0)?.id ??
      offer.pickupSlots[0]?.id ??
      ''
  );
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [reservedSuccess, setReservedSuccess] = useState(isAlreadyReserved);

  const { addRecentlyViewed } = controller;

  // C20: Automatically track recently viewed when opening C12/C17
  useEffect(() => {
    addRecentlyViewed(offer.id);
  }, [addRecentlyViewed, offer.id]);

  const rescuedCount = Math.max(offer.totalStock - offer.remainingStock, 0);
  const progressPercent =
    offer.totalStock > 0
      ? Math.min(Math.round((rescuedCount / offer.totalStock) * 100), 100)
      : 100;

  const handleReserveOrClaim = () => {
    if (isSoldOut) return;
    controller.reserveOffer(offer.id);
    setReservedSuccess(true);
    router.push(`/orders/reserve?offerId=${offer.id}` as Href);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1}>
        {/* Top Bar */}
        <XStack style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <AppText
            variant="subhead"
            color="text"
            weight="700"
            numberOfLines={1}
            style={styles.headerTitle}
          >
            {isFreeCommunity ? 'Chi tiết bài đăng cho tặng' : 'Chi tiết ưu đãi'}
          </AppText>

          <Pressable
            onPress={() => controller.toggleWishlist(offer.id)}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Lưu yêu thích"
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavorite ? colors.error : colors.text}
            />
          </Pressable>
        </XStack>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 96 },
          ]}
        >
          {/* Hero Photo -> opens C15 Photo Gallery */}
          <Pressable
            onPress={() => {
              setActivePhotoIndex(0);
              setGalleryVisible(true);
            }}
            style={styles.heroWrap}
            accessibilityRole="button"
            accessibilityLabel="Mở thư viện hình ảnh món ăn"
          >
            <Image source={{ uri: offer.imageUrl }} style={styles.heroImage} />

            <View
              style={[
                styles.heroBadge,
                isFreeCommunity && styles.heroBadgeFree,
                isSoldOut && styles.heroBadgeSoldOut,
              ]}
            >
              <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                {isSoldOut
                  ? 'Hết suất hôm nay'
                  : isFreeCommunity
                    ? 'Cho tặng miễn phí 0đ'
                    : `Giảm -${offer.discountPercent}%`}
              </AppText>
            </View>

            <View style={styles.galleryChip}>
              <Ionicons name="images-outline" size={14} color={colors.white} />
              <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                {`Xem ${offer.galleryUrls.length} ảnh`}
              </AppText>
            </View>
          </Pressable>

          <YStack p={16} gap={14}>
            {/* Title, Price & Stock Progress */}
            <View style={styles.card}>
              <View style={styles.badgeWrap}>
                <View style={styles.verifiedPill}>
                  <Ionicons
                    name="shield-checkmark"
                    size={13}
                    color={colors.primaryDark}
                  />
                  <AppText
                    variant="caption"
                    color="primaryDark"
                    weight="700"
                    numberOfLines={1}
                  >
                    {isFreeCommunity
                      ? offer.giverBadge ?? 'Thành viên Vàng xanh'
                      : 'Cam kết chất lượng 100%'}
                  </AppText>
                </View>

                {offer.postedAgo ? (
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    {offer.postedAgo}
                  </AppText>
                ) : null}
              </View>

              <AppText variant="subhead" color="text" weight="700" style={styles.offerTitle}>
                {offer.title}
              </AppText>

              <View style={styles.priceRow}>
                <AppText
                  variant="h2"
                  color={isFreeCommunity ? 'info' : 'primaryDark'}
                  style={styles.priceText}
                  numberOfLines={1}
                >
                  {isFreeCommunity ? 'Miễn phí 0đ' : formatVnd(offer.discountedPrice)}
                </AppText>
                {offer.originalPrice > offer.discountedPrice ? (
                  <AppText
                    variant="body"
                    color="textMuted"
                    style={styles.strikePrice}
                    numberOfLines={1}
                  >
                    {formatVnd(offer.originalPrice)}
                  </AppText>
                ) : null}
              </View>

              <View style={styles.progressWrap}>
                <XStack style={styles.spaceBetween}>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    {`Đã giải cứu ${rescuedCount}/${offer.totalStock} suất`}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={isSoldOut ? 'error' : 'primaryDark'}
                    weight="700"
                    numberOfLines={1}
                  >
                    {isSoldOut ? 'Đã hết suất' : `Còn ${offer.remainingStock} suất`}
                  </AppText>
                </XStack>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
                </View>
              </View>

              {/* CO2e Environmental Impact */}
              <View style={styles.impactBox}>
                <Ionicons name="leaf" size={18} color={colors.primary} />
                <YStack flex={1}>
                  <AppText variant="caption" color="primaryDark" weight="700">
                    {`Giảm phát thải ${offer.co2SavedKg} kg CO₂e`}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    Mỗi suất giải cứu góp phần giảm lãng phí thực phẩm đô thị.
                  </AppText>
                </YStack>
              </View>
            </View>

            {/* C13 Merchant / Giver Profile Link */}
            <MerchantBadge
              name={merchant.name}
              subtitle={merchant.categoryLabel}
              rating={merchant.rating}
              reviewCount={merchant.reviewCount}
              distanceMeters={offer.distanceMeters}
              verified={merchant.verified}
              onPress={() => router.push(`/explore/merchant/${merchant.id}` as Href)}
            />

            {/* Description & C17 Origin/Expiry or C12 Surprise Contents */}
            <View style={styles.card}>
              <AppText variant="body" color="text" weight="700">
                {isFreeCommunity
                  ? 'Nguồn gốc & Lý do chia sẻ'
                  : 'Mô tả & Thành phần món'}
              </AppText>
              <AppText variant="body" color="textMuted" style={styles.descText}>
                {offer.originNote ?? offer.description}
              </AppText>

              {offer.estimatedContents ? (
                <View style={styles.infoNoteBox}>
                  <Ionicons name="cube-outline" size={16} color={colors.primaryDark} />
                  <AppText variant="caption" color="text" style={styles.flex1}>
                    {`Trong túi có: ${offer.estimatedContents}`}
                  </AppText>
                </View>
              ) : null}

              {offer.expiryHint ? (
                <View style={styles.infoNoteBox}>
                  <Ionicons name="hourglass-outline" size={16} color={colors.warning} />
                  <AppText variant="caption" color="text" style={styles.flex1}>
                    {offer.expiryHint}
                  </AppText>
                </View>
              ) : null}

              <View style={styles.dietWrap}>
                {offer.diets.map((diet) => (
                  <View key={diet} style={styles.dietTag}>
                    <AppText
                      variant="caption"
                      color="primaryDark"
                      weight="600"
                      numberOfLines={1}
                    >
                      {diet}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>

            {/* C16 Pickup Window Selector */}
            <View style={styles.card}>
              <PickupTimeSlotPicker
                slots={offer.pickupSlots}
                selectedSlotId={selectedSlotId}
                onSelectSlot={setSelectedSlotId}
              />
            </View>

            {/* C18 Pickup Location & Takeaway Notes */}
            <Pressable
              onPress={() => setLocationModalVisible(true)}
              style={styles.card}
              accessibilityRole="button"
            >
              <XStack style={styles.spaceBetween}>
                <XStack gap={6} style={styles.inlineCenter}>
                  <Ionicons name="location-outline" size={18} color={colors.primaryDark} />
                  <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                    Điểm nhận hàng & Lưu ý
                  </AppText>
                </XStack>
                <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                  Chi tiết
                </AppText>
              </XStack>

              <AppText variant="body" color="text" style={styles.addressBody}>
                {offer.pickupAddress}
              </AppText>

              <AppText variant="caption" color="textMuted">
                {`${formatDistance(offer.distanceMeters)} • Mang về (Takeaway) • ${offer.pickupNotes}`}
              </AppText>
            </Pressable>
          </YStack>
        </ScrollView>

        {/* Fixed Bottom CTA Bar with SafeAreaInsets */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) + 4 },
          ]}
        >
          <View style={styles.bottomPriceCol}>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {isFreeCommunity ? 'Chia sẻ cộng đồng' : 'Giá giải cứu'}
            </AppText>
            <AppText
              variant="subhead"
              color={isFreeCommunity ? 'info' : 'primaryDark'}
              weight="700"
              numberOfLines={1}
            >
              {isFreeCommunity ? 'Miễn phí 0đ' : formatVnd(offer.discountedPrice)}
            </AppText>
          </View>

          <Button
            label={
              isSoldOut
                ? 'Đã hết suất'
                : reservedSuccess
                  ? 'Xem đơn & Mã QR'
                  : isFreeCommunity
                    ? 'Xin nhận món này'
                    : 'Đặt giữ món ngay'
            }
            disabled={isSoldOut}
            onPress={handleReserveOrClaim}
            style={styles.ctaButton}
          />
        </View>
      </YStack>

      {/* C15 Fullscreen Photo Gallery Modal */}
      <Modal
        visible={galleryVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGalleryVisible(false)}
      >
        <View style={styles.galleryOverlay}>
          <SafeAreaView style={styles.gallerySafe} edges={['top', 'bottom']}>
            <XStack style={styles.galleryHeader}>
              <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
                {`Thư viện ảnh (${activePhotoIndex + 1}/${offer.galleryUrls.length})`}
              </AppText>
              <Pressable
                onPress={() => setGalleryVisible(false)}
                style={styles.galleryCloseBtn}
                accessibilityRole="button"
              >
                <Ionicons name="close" size={22} color={colors.white} />
              </Pressable>
            </XStack>

            <View style={styles.galleryMainWrap}>
              <Image
                source={{
                  uri: offer.galleryUrls[activePhotoIndex] ?? offer.imageUrl,
                }}
                style={styles.galleryMainImg}
                resizeMode="contain"
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.galleryThumbsRow}
              contentContainerStyle={styles.galleryThumbsContent}
            >
              {offer.galleryUrls.map((url, idx) => (
                <Pressable
                  key={`${url}-${idx}`}
                  onPress={() => setActivePhotoIndex(idx)}
                  style={[
                    styles.galleryThumbWrap,
                    idx === activePhotoIndex && styles.galleryThumbActive,
                  ]}
                  accessibilityRole="button"
                >
                  <Image source={{ uri: url }} style={styles.galleryThumbImg} />
                </Pressable>
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {/* C18 Pickup Location & Notes Modal */}
      <Modal
        visible={locationModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setLocationModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.locationSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <XStack style={styles.spaceBetween}>
              <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                Chi tiết địa điểm nhận đồ
              </AppText>
              <Pressable
                onPress={() => setLocationModalVisible(false)}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </XStack>

            <View style={styles.miniMapBox}>
              <Ionicons name="navigate" size={26} color={colors.primaryDark} />
              <AppText variant="body" color="text" weight="700" align="center">
                {offer.pickupAddress}
              </AppText>
              <AppText variant="caption" color="primaryDark" weight="600">
                {`Khoảng cách ước tính: ${formatDistance(offer.distanceMeters)}`}
              </AppText>
            </View>

            <YStack gap={6}>
              <AppText variant="body" color="text" weight="700">
                Lưu ý khi lấy hàng
              </AppText>
              <AppText variant="body" color="textMuted" style={styles.descText}>
                {offer.pickupNotes}
              </AppText>
              <AppText variant="caption" color="textMuted">
                • Mang theo mã QR đơn hàng EcoSave khi tới quầy nhận.
              </AppText>
              <AppText variant="caption" color="textMuted">
                • Đến đúng khung giờ đã chọn để đảm bảo độ tươi ngon nhất.
              </AppText>
            </YStack>

            <Button
              label="Đã hiểu"
              onPress={() => setLocationModalVisible(false)}
            />
          </View>
        </View>
      </Modal>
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
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
  headerTitle: {
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroWrap: {
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: 230,
    backgroundColor: colors.primarySoft,
  },
  heroBadge: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  heroBadgeFree: {
    backgroundColor: colors.info,
  },
  heroBadgeSoldOut: {
    backgroundColor: colors.textMuted,
  },
  galleryChip: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  badgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  offerTitle: {
    fontSize: 20,
    lineHeight: 26,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  priceText: {
    fontSize: 24,
    lineHeight: 30,
  },
  strikePrice: {
    textDecorationLine: 'line-through',
  },
  progressWrap: {
    gap: 6,
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inlineCenter: {
    alignItems: 'center',
  },
  progressTrack: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  impactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 10,
  },
  descText: {
    fontSize: 14,
    lineHeight: 21,
  },
  infoNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 10,
  },
  flex1: {
    flex: 1,
  },
  dietWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dietTag: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  addressBody: {
    fontSize: 14,
    fontWeight: '600',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bottomPriceCol: {
    minWidth: 100,
  },
  ctaButton: {
    flex: 1,
  },
  galleryOverlay: {
    flex: 1,
    backgroundColor: '#0b1120',
  },
  gallerySafe: {
    flex: 1,
    justifyContent: 'space-between',
  },
  galleryHeader: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  galleryCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryMainWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  galleryMainImg: {
    width: '100%',
    height: 360,
    borderRadius: radius.lg,
  },
  galleryThumbsRow: {
    height: 76,
    flexGrow: 0,
    marginBottom: 12,
  },
  galleryThumbsContent: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
  },
  galleryThumbWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  galleryThumbActive: {
    borderColor: colors.primary,
  },
  galleryThumbImg: {
    width: '100%',
    height: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  locationSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    gap: 14,
  },
  miniMapBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: 6,
  },
});
