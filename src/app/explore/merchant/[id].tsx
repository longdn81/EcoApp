import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import {
  formatDistance,
  type MarketplaceItem,
  type MerchantReview,
} from '@/models/marketplace';
import {
  AppText,
  Button,
  Input,
  MarketplaceItemCard,
} from '@/shared/components';

type MerchantTab = 'overview' | 'reviews';

export default function MerchantProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const controller = useMarketplaceController();

  const merchant = useMemo(
    () => controller.getMerchantById(id),
    [controller, id]
  );

  const merchantOffers = useMemo(
    () => controller.allItems.filter((item) => item.merchantId === merchant.id),
    [controller.allItems, merchant.id]
  );

  const isFollowing = controller.followedMerchantIds.includes(merchant.id);
  const [activeTab, setActiveTab] = useState<MerchantTab>('overview');
  const [starFilter, setStarFilter] = useState<number>(0);
  const [localReviews, setLocalReviews] = useState<MerchantReview[]>(
    merchant.reviews
  );
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [draftStar, setDraftStar] = useState(5);
  const [draftComment, setDraftComment] = useState('');

  const filteredReviews = useMemo(
    () =>
      starFilter === 0
        ? localReviews
        : localReviews.filter((rev) => rev.rating === starFilter),
    [localReviews, starFilter]
  );

  const handleOpenOffer = (item: MarketplaceItem) => {
    router.push(`/explore/${item.id}` as Href);
  };

  const handleSubmitReview = () => {
    const clean = draftComment.trim();
    if (!clean) return;
    const newReview: MerchantReview = {
      id: `rev-${Date.now()}`,
      authorName: 'Bạn (Thành viên EcoSave)',
      rating: draftStar,
      dateLabel: 'Vừa xong',
      comment: clean,
      tags: ['Giải cứu thành công'],
    };
    setLocalReviews((prev) => [newReview, ...prev]);
    setDraftComment('');
    setDraftStar(5);
    setReviewModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1}>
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
            Hồ sơ cửa hàng
          </AppText>

          <Pressable
            onPress={() => controller.toggleFollowMerchant(merchant.id)}
            style={[styles.followBtn, isFollowing && styles.followBtnActive]}
            accessibilityRole="button"
          >
            <AppText
              variant="caption"
              color={isFollowing ? 'white' : 'primaryDark'}
              weight="700"
              numberOfLines={1}
            >
              {isFollowing ? 'Đang theo dõi' : '+ Theo dõi'}
            </AppText>
          </Pressable>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* C13 Cover & Identity */}
          <Image source={{ uri: merchant.coverImageUrl }} style={styles.cover} />

          <YStack p={16} gap={14}>
            <View style={styles.card}>
              <XStack gap={6} style={styles.inlineCenter}>
                <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                  {merchant.name}
                </AppText>
                {merchant.verified ? (
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                ) : null}
              </XStack>

              <AppText variant="caption" color="textMuted">
                {merchant.categoryLabel}
              </AppText>

              <XStack gap={8} style={styles.statsRow}>
                <View style={styles.statBox}>
                  <XStack gap={4} style={styles.inlineCenter}>
                    <Ionicons name="star" size={14} color={colors.warning} />
                    <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                      {merchant.rating.toFixed(1)}
                    </AppText>
                  </XStack>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    {`${localReviews.length} đánh giá`}
                  </AppText>
                </View>

                <View style={styles.statBox}>
                  <AppText variant="body" color="primaryDark" weight="700" numberOfLines={1}>
                    {merchant.rescuedCountLabel}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    Suất giải cứu
                  </AppText>
                </View>

                <View style={styles.statBox}>
                  <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                    {formatDistance(merchant.distanceMeters)}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    Khoảng cách
                  </AppText>
                </View>
              </XStack>

              <View style={styles.infoLine}>
                <Ionicons name="location-outline" size={16} color={colors.primaryDark} />
                <AppText variant="caption" color="text" style={styles.flex1}>
                  {merchant.address}
                </AppText>
              </View>

              <View style={styles.infoLine}>
                <Ionicons name="time-outline" size={16} color={colors.primaryDark} />
                <AppText variant="caption" color="text" style={styles.flex1}>
                  {`${merchant.openStatus} • Giờ giải cứu: ${merchant.rescueWindow}`}
                </AppText>
              </View>
            </View>

            {/* C13 / C14 Tab Switcher */}
            <XStack gap={8}>
              <Button
                label="Tổng quan & Ưu đãi"
                variant={activeTab === 'overview' ? 'primary' : 'outline'}
                onPress={() => setActiveTab('overview')}
                style={styles.flex1}
              />
              <Button
                label={`Đánh giá (${localReviews.length})`}
                variant={activeTab === 'reviews' ? 'primary' : 'outline'}
                onPress={() => setActiveTab('reviews')}
                style={styles.flex1}
              />
            </XStack>

            {activeTab === 'overview' ? (
              <YStack gap={14}>
                <View style={styles.impactCard}>
                  <XStack gap={10} style={styles.inlineCenter}>
                    <Ionicons name="leaf" size={24} color={colors.primary} />
                    <YStack flex={1} gap={2}>
                      <AppText variant="body" color="primaryDark" weight="700">
                        {`Đã giảm ${merchant.co2SavedKgTotal.toLocaleString('vi-VN')} kg CO₂e`}
                      </AppText>
                      <AppText variant="caption" color="textMuted">
                        {merchant.philosophy}
                      </AppText>
                    </YStack>
                  </XStack>
                </View>

                <YStack gap={10}>
                  <AppText variant="subhead" color="text" weight="700">
                    {`Ưu đãi đang mở (${merchantOffers.length})`}
                  </AppText>
                  {merchantOffers.map((item) => (
                    <MarketplaceItemCard
                      key={item.id}
                      item={item}
                      isFavorite={controller.wishlistIds.includes(item.id)}
                      onToggleFavorite={controller.toggleWishlist}
                      onPress={handleOpenOffer}
                    />
                  ))}
                </YStack>
              </YStack>
            ) : (
              /* C14 Reviews & Ratings */
              <YStack gap={12}>
                <View style={styles.card}>
                  <XStack style={styles.spaceBetween}>
                    <YStack>
                      <AppText variant="h2" color="text" style={styles.ratingBig}>
                        {`${merchant.rating.toFixed(1)} / 5.0`}
                      </AppText>
                      <AppText variant="caption" color="textMuted">
                        {`Dựa trên ${localReviews.length} nhận xét đã xác thực`}
                      </AppText>
                    </YStack>
                    <Button
                      label="Viết đánh giá"
                      variant="secondary"
                      onPress={() => setReviewModalVisible(true)}
                    />
                  </XStack>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.starFilterRow}
                    contentContainerStyle={styles.starFilterContent}
                  >
                    {[0, 5, 4, 3].map((star) => {
                      const active = starFilter === star;
                      return (
                        <Pressable
                          key={star}
                          onPress={() => setStarFilter(star)}
                          style={[styles.starPill, active && styles.starPillActive]}
                          accessibilityRole="button"
                        >
                          <AppText
                            variant="caption"
                            color={active ? 'white' : 'text'}
                            weight="700"
                            numberOfLines={1}
                          >
                            {star === 0 ? 'Tất cả' : `${star} sao`}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>

                {filteredReviews.map((review) => (
                  <View key={review.id} style={styles.card}>
                    <XStack style={styles.spaceBetween}>
                      <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                        {review.authorName}
                      </AppText>
                      <AppText variant="caption" color="textMuted" numberOfLines={1}>
                        {review.dateLabel}
                      </AppText>
                    </XStack>

                    <XStack gap={2}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Ionicons
                          key={s}
                          name={s <= review.rating ? 'star' : 'star-outline'}
                          size={14}
                          color={colors.warning}
                        />
                      ))}
                    </XStack>

                    <AppText variant="body" color="textMuted" style={styles.commentText}>
                      {review.comment}
                    </AppText>

                    <View style={styles.tagWrap}>
                      {review.tags.map((tag) => (
                        <View key={tag} style={styles.reviewTag}>
                          <AppText
                            variant="caption"
                            color="primaryDark"
                            weight="600"
                            numberOfLines={1}
                          >
                            {tag}
                          </AppText>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </YStack>
            )}
          </YStack>
        </ScrollView>
      </YStack>

      {/* C14 Write Review Modal */}
      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View
            style={[
              styles.reviewSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <XStack style={styles.spaceBetween}>
              <AppText variant="subhead" color="text" weight="700">
                Đánh giá cửa hàng
              </AppText>
              <Pressable
                onPress={() => setReviewModalVisible(false)}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </XStack>

            <XStack gap={10} style={styles.starSelectRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setDraftStar(star)}
                  accessibilityRole="button"
                >
                  <Ionicons
                    name={star <= draftStar ? 'star' : 'star-outline'}
                    size={30}
                    color={colors.warning}
                  />
                </Pressable>
              ))}
            </XStack>

            <Input
              label="Nhận xét của bạn"
              value={draftComment}
              onChangeText={setDraftComment}
              placeholder="Chia sẻ trải nghiệm nhận đồ giải cứu..."
            />

            <Button
              label="Gửi nhận xét"
              disabled={draftComment.trim().length === 0}
              onPress={handleSubmitReview}
            />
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
  followBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  followBtnActive: {
    backgroundColor: colors.primary,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  cover: {
    width: '100%',
    height: 170,
    backgroundColor: colors.primarySoft,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  statsRow: {
    marginTop: 4,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
  impactCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: spacing.md,
  },
  ratingBig: {
    fontSize: 26,
    lineHeight: 32,
  },
  starFilterRow: {
    height: 38,
    flexGrow: 0,
  },
  starFilterContent: {
    alignItems: 'center',
    gap: 8,
  },
  starPill: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  starPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reviewTag: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.md,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  reviewSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    gap: 14,
  },
  starSelectRow: {
    justifyContent: 'center',
    paddingVertical: 6,
  },
});
