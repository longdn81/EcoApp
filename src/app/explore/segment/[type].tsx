import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
  CommunityGiftCard,
  EmptyRescueState,
  FilterBottomSheet,
  MarketplaceItemCard,
  SurpriseBagCard,
} from '@/shared/components';

const SEGMENT_META: Record<
  SegmentType,
  { title: string; subtitle: string; badge: string }
> = {
  nearby: {
    title: 'Món ăn gần bạn',
    subtitle: 'Sắp xếp ưu tiên từ gần nhất theo vị trí của bạn',
    badge: 'C03 • Gần bạn',
  },
  free: {
    title: 'Thực phẩm cho miễn phí 0đ',
    subtitle: 'Chia sẻ trực tiếp từ cộng đồng & hàng xóm sống xanh',
    badge: 'C09 • Cộng đồng 0đ',
  },
  markdown: {
    title: 'Giảm giá cuối ngày 50%–70%',
    subtitle: 'Giải cứu suất ăn ngon từ đối tác trước giờ đóng cửa',
    badge: 'C10 • Flash Sale',
  },
  surprise: {
    title: 'Khám phá Túi Mù',
    subtitle: 'Bảo đảm EcoSave • Giá trị thực luôn gấp 2–3 lần giá giải cứu',
    badge: 'C11 • Túi Mù',
  },
  personalized: {
    title: 'Gợi ý dành riêng cho bạn',
    subtitle: 'AI chọn lọc theo khẩu vị, khoảng cách và lịch sử xem',
    badge: 'C21 • AI Chọn Lọc',
  },
  wishlist: {
    title: 'Món ăn yêu thích',
    subtitle: 'Danh sách ưu đãi bạn đã thả tim để theo dõi nhanh',
    badge: 'C19 • Yêu thích',
  },
  recent: {
    title: 'Đã xem gần đây',
    subtitle: 'Tự động lưu lại các món bạn vừa xem chi tiết',
    badge: 'C20 • Lịch sử xem',
  },
};

const SEGMENT_TABS: { key: SegmentType; label: string }[] = [
  { key: 'free', label: '0đ Miễn phí' },
  { key: 'markdown', label: 'Giảm cuối ngày' },
  { key: 'surprise', label: 'Túi mù' },
  { key: 'personalized', label: 'Gợi ý AI' },
  { key: 'nearby', label: 'Gần bạn' },
  { key: 'wishlist', label: 'Yêu thích' },
  { key: 'recent', label: 'Đã xem' },
];

function isSegmentType(value: string | undefined): value is SegmentType {
  return (
    value === 'nearby' ||
    value === 'free' ||
    value === 'markdown' ||
    value === 'surprise' ||
    value === 'personalized' ||
    value === 'wishlist' ||
    value === 'recent'
  );
}

export default function SegmentScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type: string }>();
  const initialSegment: SegmentType = isSegmentType(type) ? type : 'nearby';

  const [activeSegment, setActiveSegment] = useState<SegmentType>(initialSegment);
  const controller = useMarketplaceController();

  const [sheetVisible, setSheetVisible] = useState(false);
  const [draftFilters, setDraftFilters] = useState<FilterState>(controller.filters);

  const items = useMemo(
    () => controller.getSegmentItems(activeSegment),
    [activeSegment, controller]
  );

  const draftPreviewCount = useMemo(
    () => filterMarketplaceItems(controller.allItems, draftFilters).length,
    [controller.allItems, draftFilters]
  );

  const meta = SEGMENT_META[activeSegment];

  const openDetail = (item: MarketplaceItem) => {
    router.push(`/explore/${item.id}` as Href);
  };

  const handleOpenFilter = () => {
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

  const renderCard = (item: MarketplaceItem) => {
    const isFav = controller.wishlistIds.includes(item.id);
    if (activeSegment === 'surprise' || item.type === 'surprise_bag') {
      if (activeSegment === 'surprise') {
        return (
          <SurpriseBagCard
            key={item.id}
            item={item}
            isFavorite={isFav}
            onToggleFavorite={controller.toggleWishlist}
            onPress={openDetail}
          />
        );
      }
    }

    if (activeSegment === 'free') {
      return (
        <CommunityGiftCard
          key={item.id}
          item={item}
          isFavorite={isFav}
          onToggleFavorite={controller.toggleWishlist}
          onPress={openDetail}
        />
      );
    }

    return (
      <YStack key={item.id} gap={6}>
        {activeSegment === 'personalized' && item.aiReason ? (
          <View style={styles.aiReasonBar}>
            <Ionicons name="sparkles" size={13} color={colors.primaryDark} />
            <AppText
              variant="caption"
              color="primaryDark"
              weight="700"
              numberOfLines={1}
              style={styles.aiReasonText}
            >
              {item.aiReason}
            </AppText>
          </View>
        ) : null}
        <MarketplaceItemCard
          item={item}
          isFavorite={isFav}
          onToggleFavorite={controller.toggleWishlist}
          onPress={openDetail}
        />
      </YStack>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack style={styles.headerRow} gap={10}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <YStack flex={1}>
            <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
              {meta.title}
            </AppText>
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {`${items.length} ưu đãi khả dụng`}
            </AppText>
          </YStack>

          <Pressable
            onPress={handleOpenFilter}
            style={[
              styles.iconBtn,
              controller.activeFilterCount > 0 && styles.iconBtnActive,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Mở bộ lọc"
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={controller.activeFilterCount > 0 ? colors.white : colors.text}
            />
          </Pressable>
        </XStack>

        {/* Horizontal Segment Switcher — locked fixed height */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalPills}
          contentContainerStyle={styles.horizontalPillsContent}
        >
          {SEGMENT_TABS.map((tab) => {
            const active = activeSegment === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveSegment(tab.key)}
                style={[styles.pill, active && styles.pillActive]}
                accessibilityRole="button"
              >
                <AppText
                  variant="caption"
                  color={active ? 'white' : 'text'}
                  weight="700"
                  numberOfLines={1}
                >
                  {tab.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
          <View style={styles.bannerCard}>
            <View style={styles.bannerBadge}>
              <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                {meta.badge}
              </AppText>
            </View>
            <AppText variant="caption" color="textMuted">
              {meta.subtitle}
            </AppText>
          </View>

          {items.length === 0 ? (
            <EmptyRescueState
              title={
                activeSegment === 'wishlist'
                  ? 'Chưa có món ăn yêu thích'
                  : activeSegment === 'recent'
                    ? 'Bạn chưa xem món ăn nào gần đây'
                    : 'Không có ưu đãi phù hợp'
              }
              description={
                activeSegment === 'wishlist'
                  ? 'Nhấn biểu tượng trái tim trên các món ăn để lưu lại theo dõi nhanh.'
                  : activeSegment === 'recent'
                    ? 'Khi bạn mở chi tiết một món ăn hoặc bài cho tặng 0đ, lịch sử sẽ tự động lưu tại đây.'
                    : 'Hãy nới rộng bán kính lên 10km hoặc đặt lại bộ lọc để xem thêm kết quả.'
              }
              onExpandRadius={
                activeSegment !== 'wishlist' && activeSegment !== 'recent'
                  ? controller.expandRadiusToMax
                  : undefined
              }
              onResetFilters={
                activeSegment !== 'wishlist' && activeSegment !== 'recent'
                  ? handleResetFilters
                  : () => router.back()
              }
            />
          ) : (
            items.map(renderCard)
          )}
        </ScrollView>
      </YStack>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    alignItems: 'center',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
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
  pill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  listContent: {
    gap: 14,
    paddingBottom: 28,
  },
  bannerCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  bannerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  aiReasonBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  aiReasonText: {
    flex: 1,
  },
});
