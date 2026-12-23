import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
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
  HOT_KEYWORDS,
  type FilterState,
  type MarketplaceItem,
} from '@/models/marketplace';
import {
  AppText,
  EmptyRescueState,
  FilterBottomSheet,
  MarketplaceItemCard,
} from '@/shared/components';

export default function ExploreSearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const controller = useMarketplaceController(query);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [draftFilters, setDraftFilters] = useState<FilterState>(controller.filters);

  const draftPreviewCount = useMemo(
    () =>
      filterMarketplaceItems(controller.allItems, draftFilters, {
        query,
        segment: 'all',
      }).length,
    [controller.allItems, draftFilters, query]
  );

  const results = useMemo(
    () =>
      filterMarketplaceItems(controller.allItems, controller.filters, {
        query,
        segment: 'all',
      }),
    [controller.allItems, controller.filters, query]
  );

  const handleSelectKeyword = (word: string) => {
    setQuery(word);
    controller.addRecentSearch(word);
  };

  const handleSubmitQuery = () => {
    if (query.trim()) {
      controller.addRecentSearch(query);
    }
  };

  const handleOpenOffer = (item: MarketplaceItem) => {
    if (query.trim()) {
      controller.addRecentSearch(query);
    }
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

  const handleResetAll = () => {
    const clean: FilterState = { ...DEFAULT_FILTERS, categories: [], diets: [] };
    setQuery('');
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        {/* C04 Search Input Header */}
        <XStack gap={8} style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <View style={styles.inputBox}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSubmitQuery}
              placeholder="Tìm món ăn, cửa hàng, chế độ ăn..."
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              editable={true}
              textContentType="none"
              autoComplete="off"
              autoCorrect={false}
              spellCheck={false}
              selectionColor={colors.primary}
              autoFocus
              style={styles.textInput}
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={handleOpenFilter}
            style={[
              styles.iconBtn,
              controller.activeFilterCount > 0 && styles.iconBtnActive,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc tìm kiếm"
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={controller.activeFilterCount > 0 ? colors.white : colors.text}
            />
          </Pressable>
        </XStack>

        {/* Active Filter Summary Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalRow}
          contentContainerStyle={styles.horizontalContent}
        >
          <Pressable
            onPress={handleOpenFilter}
            style={styles.metaChip}
            accessibilityRole="button"
          >
            <Ionicons name="location-outline" size={13} color={colors.primaryDark} />
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              {`≤ ${controller.filters.distanceKm.toFixed(1)} km`}
            </AppText>
          </Pressable>

          {controller.filters.diets.map((diet) => (
            <Pressable
              key={diet}
              onPress={handleOpenFilter}
              style={styles.metaChip}
              accessibilityRole="button"
            >
              <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
                {diet}
              </AppText>
            </Pressable>
          ))}

          {controller.filters.categories.map((cat) => (
            <Pressable
              key={cat}
              onPress={handleOpenFilter}
              style={styles.metaChip}
              accessibilityRole="button"
            >
              <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
                {cat}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* C04 Hot Keywords & Recent Searches */}
          {query.trim().length === 0 ? (
            <YStack gap={16}>
              <YStack gap={8}>
                <AppText variant="body" color="text" weight="700">
                  Từ khóa nổi bật
                </AppText>
                <View style={styles.wrapChips}>
                  {HOT_KEYWORDS.map((keyword) => (
                    <Pressable
                      key={keyword}
                      onPress={() => handleSelectKeyword(keyword)}
                      style={styles.keywordChip}
                      accessibilityRole="button"
                    >
                      <AppText variant="caption" color="text" weight="600" numberOfLines={1}>
                        {keyword}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              </YStack>

              {controller.recentSearches.length > 0 ? (
                <YStack gap={8}>
                  <XStack style={styles.sectionHeader}>
                    <AppText variant="body" color="text" weight="700">
                      Tìm kiếm gần đây
                    </AppText>
                    <Pressable
                      onPress={controller.clearRecentSearches}
                      accessibilityRole="button"
                    >
                      <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
                        Xóa tất cả
                      </AppText>
                    </Pressable>
                  </XStack>

                  <View style={styles.wrapChips}>
                    {controller.recentSearches.map((item) => (
                      <Pressable
                        key={item}
                        onPress={() => handleSelectKeyword(item)}
                        style={styles.recentChip}
                        accessibilityRole="button"
                      >
                        <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                        <AppText variant="caption" color="text" numberOfLines={1}>
                          {item}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </YStack>
              ) : null}
            </YStack>
          ) : null}

          {/* C05 Search Results or C23 Empty State */}
          <YStack gap={10}>
            <XStack style={styles.sectionHeader}>
              <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                {query.trim().length > 0
                  ? `Kết quả cho "${query.trim()}"`
                  : 'Đề xuất đang mở giải cứu'}
              </AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {`${results.length} món`}
              </AppText>
            </XStack>

            {results.length === 0 ? (
              <EmptyRescueState
                title="Không tìm thấy thực phẩm phù hợp"
                description="Không có món nào khớp từ khóa hoặc bộ lọc hiện tại. Hãy nới rộng bán kính lên 10km để tìm thêm."
                onExpandRadius={controller.expandRadiusToMax}
                onResetFilters={handleResetAll}
              />
            ) : (
              results.map((item) => (
                <MarketplaceItemCard
                  key={item.id}
                  item={item}
                  isFavorite={controller.wishlistIds.includes(item.id)}
                  onToggleFavorite={controller.toggleWishlist}
                  onPress={handleOpenOffer}
                />
              ))
            )}
          </YStack>
        </ScrollView>
      </YStack>

      <FilterBottomSheet
        visible={sheetVisible}
        filters={draftFilters}
        resultCount={draftPreviewCount}
        onClose={() => setSheetVisible(false)}
        onReset={handleResetAll}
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
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  inputBox: {
    flex: 1,
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  horizontalRow: {
    height: 36,
    flexGrow: 0,
  },
  horizontalContent: {
    alignItems: 'center',
    gap: 8,
  },
  metaChip: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  scrollContent: {
    gap: 16,
    paddingBottom: 28,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  keywordChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  sectionHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
});
