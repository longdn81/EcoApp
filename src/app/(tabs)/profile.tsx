import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { useImpactSummaryQuery } from '@/hooks/useEcoSaveQueries';
import { useMarketplaceController } from '@/hooks/useMarketplaceController';
import { formatVnd } from '@/models/marketplace';
import type { RewardVoucher } from '@/models/ordersAndImpact';
import { ecosaveApi } from '@/services/api/ecosaveApi';
import { authRepository } from '@/services/repositories/authRepository';
import { AppText, Button, Input } from '@/shared/components';
import { useAppStore } from '@/stores/useAppStore';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';
import { useMarketplaceStore } from '@/stores/useMarketplaceStore';

type ModuleETab = 'E01' | 'E02' | 'E03' | 'E04' | 'E05';

const E_TABS: { key: ModuleETab; label: string }[] = [
  { key: 'E01', label: 'Tác động' },
  { key: 'E02', label: 'Điểm & Huy hiệu' },
  { key: 'E03', label: 'Đổi thưởng' },
  { key: 'E04', label: 'Cửa hàng' },
  { key: 'E05', label: 'Cài đặt' },
];

const REWARD_CATS: ('Tất cả' | RewardVoucher['category'])[] = [
  'Tất cả',
  'Ẩm thực xanh',
  'Quà tặng',
  'Cộng đồng',
];

const REMINDER_TIMES: ('07:30' | '08:00' | '08:30')[] = [
  '07:30',
  '08:00',
  '08:30',
];

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useImpactSummaryQuery();

  const impact = useEcoSaveStore((s) => s.impact);
  const badges = useEcoSaveStore((s) => s.badges);
  const rewards = useEcoSaveStore((s) => s.rewards);
  const pointHistory = useEcoSaveStore((s) => s.pointHistory);
  const merchant = useEcoSaveStore((s) => s.merchant);
  const settings = useEcoSaveStore((s) => s.settings);
  const redeemReward = useEcoSaveStore((s) => s.redeemReward);
  const toggleMerchantSurpriseBag = useEcoSaveStore(
    (s) => s.toggleMerchantSurpriseBag
  );
  const toggleMerchantOpen = useEcoSaveStore((s) => s.toggleMerchantOpen);
  const updateSettings = useEcoSaveStore((s) => s.updateSettings);
  const syncImpactFromBackend = useEcoSaveStore((s) => s.syncImpactFromBackend);
  const currentUser = useAppStore((s) => s.currentUser);
  const setAuthSession = useAppStore((s) => s.setAuthSession);
  const updateCurrentUser = useAppStore((s) => s.updateCurrentUser);
  const authToken = useAppStore((s) => s.authToken);
  const setManualAddress = useMarketplaceStore((s) => s.setManualAddress);
  const marketplaceController = useMarketplaceController();

  const [activeTab, setActiveTab] = useState<ModuleETab>('E01');
  const [rewardCat, setRewardCat] = useState<'Tất cả' | RewardVoucher['category']>('Tất cả');
  const [redeemFeedback, setRedeemFeedback] = useState<string>('');
  const [shareModalVisible, setShareModalVisible] = useState<boolean>(false);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);
  const [editModalVisible, setEditModalVisible] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editAddress, setEditAddress] = useState<string>('');
  const [editAvatar, setEditAvatar] = useState<string>('');
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [uploadingEditAvatar, setUploadingEditAvatar] = useState<boolean>(false);
  const [fetchingGps, setFetchingGps] = useState<boolean>(false);
  const [editError, setEditError] = useState<string>('');
  const [profileFeedback, setProfileFeedback] = useState<string>('');

  useEffect(() => {
    let active = true;
    authRepository
      .getMe()
      .then(({ user }) => {
        if (!active) return;
        if (authToken) {
          setAuthSession(authToken, user);
        } else {
          useAppStore.setState({ currentUser: user });
        }
        updateSettings({
          fullName: user.name,
          email: user.email,
          phone: user.phone || settings.phone,
          areaLabel: user.address || settings.areaLabel,
          avatarUrl: user.avatar || settings.avatarUrl,
        });
      })
      .catch(() => {
        // Keep cached settings if offline
      });
    void syncImpactFromBackend();
    return () => {
      active = false;
    };
    // Run once on mount to hydrate profile and points from MongoDB
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEditProfileModal = () => {
    setEditError('');
    setProfileFeedback('');
    setEditName(currentUser?.name || settings.fullName);
    setEditPhone(currentUser?.phone ?? settings.phone);
    setEditAddress(currentUser?.address ?? settings.areaLabel);
    setEditAvatar(currentUser?.avatar || settings.avatarUrl || '');
    setEditModalVisible(true);
  };

  const handleUploadEditAvatar = async () => {
    setEditError('');
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setEditError('Cần cấp quyền thư viện ảnh để đổi ảnh đại diện.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: true,
      });
      const asset = result.assets?.[0];
      if (result.canceled || !asset) return;
      setEditAvatar(asset.uri);
      setUploadingEditAvatar(true);
      const uploaded = await ecosaveApi.uploadImageToCloudinary(
        { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType },
        'avatars'
      );
      setUploadingEditAvatar(false);
      if (uploaded) {
        setEditAvatar(uploaded.url);
      } else {
        setEditError('Không thể tải ảnh lên Cloudinary. Vui lòng thử lại.');
      }
    } catch {
      setUploadingEditAvatar(false);
      setEditError('Không thể mở thư viện ảnh.');
    }
  };

  const handleFillGpsAddress = async () => {
    setEditError('');
    setFetchingGps(true);
    try {
      const ok = await marketplaceController.requestLocationAccess();
      if (ok) {
        setEditAddress(useMarketplaceStore.getState().manualAddress);
      }
    } finally {
      setFetchingGps(false);
    }
  };

  const handleSaveProfile = async () => {
    setEditError('');
    const trimmedName = editName.trim();
    if (trimmedName.length < 2) {
      setEditError('Họ và tên cần tối thiểu 2 ký tự.');
      return;
    }
    const avatarToSend = /^https?:\/\//i.test(editAvatar.trim())
      ? editAvatar.trim()
      : undefined;

    setSavingProfile(true);
    try {
      const { user } = await authRepository.updateProfile({
        name: trimmedName,
        phone: editPhone.trim(),
        address: editAddress.trim(),
        ...(avatarToSend ? { avatar: avatarToSend } : {}),
      });
      updateCurrentUser(user);
      updateSettings({
        fullName: user.name,
        email: user.email,
        phone: user.phone || '',
        areaLabel: user.address || settings.areaLabel,
        avatarUrl: user.avatar || settings.avatarUrl,
      });
      if (user.address) {
        setManualAddress(user.address);
      }
      setProfileFeedback('Đã lưu thay đổi hồ sơ vào hệ thống!');
      setEditModalVisible(false);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : 'Không thể lưu hồ sơ lúc này.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUploadAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: true,
      });
      const asset = result.assets?.[0];
      if (result.canceled || !asset) return;
      updateSettings({ avatarUrl: asset.uri });
      setUploadingAvatar(true);
      const uploaded = await ecosaveApi.uploadImageToCloudinary(
        { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType },
        'avatars'
      );
      setUploadingAvatar(false);
      if (uploaded) {
        updateSettings({ avatarUrl: uploaded.url });
        try {
          const { user } = await authRepository.updateProfile({ avatar: uploaded.url });
          updateCurrentUser(user);
        } catch {
          // Keep preview if profile patch fails
        }
      }
    } catch {
      setUploadingAvatar(false);
    }
  };

  const levelProgress = Math.min(
    Math.round((impact.ecoPoints / Math.max(impact.nextLevelPoints, 1)) * 100),
    100
  );

  const filteredRewards = useMemo(
    () =>
      rewardCat === 'Tất cả'
        ? rewards
        : rewards.filter((r) => r.category === rewardCat),
    [rewardCat, rewards]
  );

  const myRedeemedVouchers = useMemo(
    () => rewards.filter((r) => r.redeemed),
    [rewards]
  );

  const handleRedeem = async (rewardId: string) => {
    const res = await redeemReward(rewardId);
    setRedeemFeedback(res.message);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        {/* Header */}
        <XStack style={styles.spaceBetween}>
          <YStack flex={1}>
            <AppText variant="h2" color="text" style={styles.pageTitle} numberOfLines={1}>
              Hồ sơ & Tác động Xanh
            </AppText>
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              {`${impact.levelTitle} • ${impact.ecoPoints.toLocaleString('vi-VN')} EcoPoints`}
            </AppText>
          </YStack>
          <View style={styles.brandCircle}>
            <Ionicons name="leaf" size={22} color={colors.primary} />
          </View>
        </XStack>

        {/* Horizontal 5-Screen Switcher — Locked Height */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalTabs}
          contentContainerStyle={styles.horizontalTabsContent}
        >
          {E_TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[styles.tabPill, active && styles.tabPillActive]}
                accessibilityRole="button"
              >
                <AppText
                  variant="caption"
                  color={active ? 'white' : 'text'}
                  weight="700"
                  numberOfLines={1}
                >
                  {t.label}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* E01 — Impact Overview */}
          {activeTab === 'E01' ? (
            <YStack gap={14}>
              <View style={styles.impactHero}>
                <XStack style={styles.spaceBetween}>
                  <View style={styles.heroRankPill}>
                    <Ionicons name="ribbon" size={14} color={colors.white} />
                    <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                      {impact.levelTitle}
                    </AppText>
                  </View>

                  <Pressable
                    onPress={() => setShareModalVisible(true)}
                    style={styles.shareBtn}
                    accessibilityRole="button"
                  >
                    <Ionicons name="share-social-outline" size={14} color={colors.primaryDark} />
                    <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                      Khoe tác động
                    </AppText>
                  </Pressable>
                </XStack>

                <AppText variant="caption" color="white" style={styles.heroSub}>
                  Hành trình giải cứu thực phẩm
                </AppText>
                <AppText variant="h2" color="white" style={styles.heroBig}>
                  {`${impact.mealsRescued} bữa ăn & phần bánh`}
                </AppText>
              </View>

              <XStack gap={10}>
                <View style={styles.metricCard}>
                  <Ionicons name="scale-outline" size={20} color={colors.primary} />
                  <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                    {`${impact.foodSavedKg} kg`}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    Thực phẩm cứu
                  </AppText>
                </View>

                <View style={styles.metricCard}>
                  <Ionicons name="cloud-done-outline" size={20} color={colors.primaryDark} />
                  <AppText variant="subhead" color="primaryDark" weight="700" numberOfLines={1}>
                    {`${impact.co2SavedKg} kg`}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    CO₂e đã giảm
                  </AppText>
                </View>

                <View style={styles.metricCard}>
                  <Ionicons name="wallet-outline" size={20} color={colors.info} />
                  <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                    {`${Math.round(impact.moneySavedVnd / 1000)}k`}
                  </AppText>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    VNĐ tiết kiệm
                  </AppText>
                </View>
              </XStack>

              <View style={styles.treeCard}>
                <View style={styles.treeIcon}>
                  <Ionicons name="leaf" size={26} color={colors.primary} />
                </View>
                <YStack flex={1} gap={2}>
                  <AppText variant="body" color="primaryDark" weight="700">
                    {`Tương đương trồng ${impact.treesEquivalent} cây xanh trưởng thành`}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    Mỗi mã QR quét hoàn tất sẽ tự động cộng dồn vào biểu đồ tác động này.
                  </AppText>
                </YStack>
              </View>
            </YStack>
          ) : null}

          {/* E02 — EcoPoints & Badges */}
          {activeTab === 'E02' ? (
            <YStack gap={14}>
              <View style={styles.pointsHero}>
                <XStack style={styles.spaceBetween}>
                  <YStack gap={2}>
                    <AppText variant="caption" color="white">
                      Số dư hiện tại
                    </AppText>
                    <AppText variant="h2" color="white" style={styles.heroBig}>
                      {`${impact.ecoPoints.toLocaleString('vi-VN')} EcoPoints`}
                    </AppText>
                    <AppText variant="caption" color="white">
                      {`Giá trị quy đổi ≈ ${formatVnd(impact.ecoPoints * 50)}`}
                    </AppText>
                  </YStack>
                  <Button
                    label="Đổi thưởng"
                    variant="secondary"
                    onPress={() => setActiveTab('E03')}
                  />
                </XStack>

                <YStack gap={6}>
                  <XStack style={styles.spaceBetween}>
                    <AppText variant="caption" color="white" weight="600">
                      {`Tiến độ lên Cấp ${impact.level + 1}`}
                    </AppText>
                    <AppText variant="caption" color="white" weight="700">
                      {`${impact.ecoPoints} / ${impact.nextLevelPoints} pts`}
                    </AppText>
                  </XStack>
                  <View style={styles.levelTrack}>
                    <View style={[styles.levelFill, { width: `${levelProgress}%` }]} />
                  </View>
                </YStack>
              </View>

              <YStack gap={10}>
                <AppText variant="subhead" color="text" weight="700">
                  {`Huy hiệu sở hữu (${badges.filter((b) => b.unlocked).length}/${badges.length})`}
                </AppText>
                <View style={styles.badgeGrid}>
                  {badges.map((b) => (
                    <View
                      key={b.id}
                      style={[styles.badgeTile, !b.unlocked && styles.badgeTileLocked]}
                    >
                      <Ionicons
                        name={b.iconName as keyof typeof Ionicons.glyphMap}
                        size={24}
                        color={b.unlocked ? colors.primaryDark : colors.textMuted}
                      />
                      <AppText variant="caption" color="text" weight="700" numberOfLines={1}>
                        {b.title}
                      </AppText>
                      <AppText variant="caption" color="textMuted" numberOfLines={2} align="center">
                        {b.subtitle}
                      </AppText>
                    </View>
                  ))}
                </View>
              </YStack>

              <YStack gap={8}>
                <AppText variant="subhead" color="text" weight="700">
                  Lịch sử điểm thưởng
                </AppText>
                {pointHistory.map((item) => (
                  <View key={item.id} style={styles.card}>
                    <XStack style={styles.spaceBetween}>
                      <YStack flex={1} gap={2}>
                        <AppText variant="body" color="text" weight="600" numberOfLines={1}>
                          {item.title}
                        </AppText>
                        <AppText variant="caption" color="textMuted" numberOfLines={1}>
                          {item.dateLabel}
                        </AppText>
                      </YStack>
                      <AppText
                        variant="body"
                        color={item.pointsDelta >= 0 ? 'primaryDark' : 'error'}
                        weight="700"
                        numberOfLines={1}
                      >
                        {item.pointsDelta >= 0
                          ? `+${item.pointsDelta}`
                          : `${item.pointsDelta}`}
                      </AppText>
                    </XStack>
                  </View>
                ))}
              </YStack>
            </YStack>
          ) : null}

          {/* E03 — Rewards Store & Redeemed Vouchers */}
          {activeTab === 'E03' ? (
            <YStack gap={14}>
              <View style={styles.balanceBar}>
                <XStack gap={8} style={styles.inlineCenter}>
                  <Ionicons name="gift" size={20} color={colors.primaryDark} />
                  <AppText variant="body" color="primaryDark" weight="700">
                    {`Điểm khả dụng: ${impact.ecoPoints.toLocaleString('vi-VN')} EcoPoints`}
                  </AppText>
                </XStack>
              </View>

              {redeemFeedback ? (
                <View style={styles.feedbackBox}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                  <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                    {redeemFeedback}
                  </AppText>
                </View>
              ) : null}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.catScroll}
                contentContainerStyle={styles.horizontalTabsContent}
              >
                {REWARD_CATS.map((cat) => {
                  const active = rewardCat === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setRewardCat(cat)}
                      style={[styles.smallPill, active && styles.tabPillActive]}
                      accessibilityRole="button"
                    >
                      <AppText
                        variant="caption"
                        color={active ? 'white' : 'text'}
                        weight="700"
                        numberOfLines={1}
                      >
                        {cat}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {filteredRewards.map((rw) => {
                const canAfford = !rw.redeemed && impact.ecoPoints >= rw.pointsCost;
                return (
                  <View key={rw.id} style={styles.card}>
                    <XStack style={styles.spaceBetween}>
                      <View style={styles.catBadge}>
                        <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                          {rw.category}
                        </AppText>
                      </View>
                      <AppText variant="caption" color="textMuted" numberOfLines={1}>
                        {`Còn ${rw.remainingCount} vé`}
                      </AppText>
                    </XStack>

                    <AppText variant="subhead" color="text" weight="700">
                      {rw.title}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {`${rw.partner} • ${rw.description}`}
                    </AppText>

                    <XStack style={styles.spaceBetween}>
                      <AppText variant="body" color="primaryDark" weight="700" numberOfLines={1}>
                        {`${rw.pointsCost} EcoPoints`}
                      </AppText>
                      <Button
                        label={rw.redeemed ? 'Đã đổi' : 'Đổi ngay'}
                        variant={rw.redeemed ? 'secondary' : 'primary'}
                        disabled={!canAfford}
                        onPress={() => handleRedeem(rw.id)}
                      />
                    </XStack>
                  </View>
                );
              })}

              {myRedeemedVouchers.length > 0 ? (
                <YStack gap={8}>
                  <AppText variant="subhead" color="text" weight="700">
                    {`Voucher của tôi (${myRedeemedVouchers.length})`}
                  </AppText>
                  {myRedeemedVouchers.map((v) => (
                    <View key={v.id} style={styles.voucherCard}>
                      <AppText variant="body" color="primaryDark" weight="700">
                        {v.title}
                      </AppText>
                      <AppText variant="caption" color="text">
                        {`Mã sử dụng: ${v.voucherCode} • HSD: ${v.expiryDate}`}
                      </AppText>
                    </View>
                  ))}
                </YStack>
              ) : null}
            </YStack>
          ) : null}

          {/* E04 — Merchant Mode Dashboard */}
          {activeTab === 'E04' ? (
            <YStack gap={14}>
              <View style={styles.card}>
                <XStack style={styles.spaceBetween}>
                  <YStack flex={1} gap={2}>
                    <XStack gap={6} style={styles.inlineCenter}>
                      <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                        {merchant.storeName}
                      </AppText>
                      <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                    </XStack>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      {`${merchant.branchName} • ★ ${merchant.rating} (${merchant.reviewCount})`}
                    </AppText>
                    <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                      {`${merchant.tierLabel} • Khung giải cứu ${merchant.rescueWindow}`}
                    </AppText>
                  </YStack>
                </XStack>
              </View>

              <View style={styles.card}>
                <XStack style={styles.spaceBetween}>
                  <YStack flex={1} gap={2}>
                    <AppText variant="body" color="text" weight="700">
                      Đang mở cửa nhận đơn
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      Hiển thị cửa hàng trên Radar Cứu Trợ
                    </AppText>
                  </YStack>
                  <Switch
                    value={merchant.isOpen}
                    onValueChange={toggleMerchantOpen}
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </XStack>

                <View style={styles.divider} />

                <XStack style={styles.spaceBetween}>
                  <YStack flex={1} gap={2}>
                    <AppText variant="body" color="text" weight="700">
                      Bật Túi Mù hôm nay (Surprise Bag)
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      Tự động mở bán Túi Mù cuối ngày lúc 17:30
                    </AppText>
                  </YStack>
                  <Switch
                    value={merchant.surpriseBagEnabled}
                    onValueChange={toggleMerchantSurpriseBag}
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </XStack>
              </View>

              <XStack gap={10}>
                <View style={styles.metricCard}>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    Doanh thu tuần
                  </AppText>
                  <AppText variant="subhead" color="primaryDark" weight="700" numberOfLines={1}>
                    {formatVnd(merchant.weeklyRevenueVnd)}
                  </AppText>
                </View>

                <View style={styles.metricCard}>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    Tin đang bật
                  </AppText>
                  <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                    {String(merchant.activeListingsCount)}
                  </AppText>
                </View>

                <View style={styles.metricCard}>
                  <AppText variant="caption" color="textMuted" numberOfLines={1}>
                    Đơn chờ duyệt
                  </AppText>
                  <AppText variant="subhead" color="error" weight="700" numberOfLines={1}>
                    {String(merchant.pendingOrdersCount)}
                  </AppText>
                </View>
              </XStack>

              <YStack gap={10}>
                <Button
                  label="Quét mã QR giao món"
                  onPress={() => router.push('/orders/scan-qr' as Href)}
                />
                <XStack gap={8}>
                  <Button
                    label="Tin đăng"
                    variant="outline"
                    onPress={() => router.push('/post/my-listings' as Href)}
                    style={styles.flex1}
                  />
                  <Button
                    label="Duyệt yêu cầu"
                    variant="outline"
                    onPress={() => router.push('/post/requests' as Href)}
                    style={styles.flex1}
                  />
                </XStack>
              </YStack>
            </YStack>
          ) : null}

          {/* E05 — Profile & Settings */}
          {activeTab === 'E05' ? (
            <YStack gap={14}>
              <View style={styles.card}>
                <XStack gap={12} style={styles.inlineCenter}>
                  <Pressable
                    onPress={handleUploadAvatar}
                    style={styles.avatarLg}
                    accessibilityRole="button"
                    accessibilityLabel="Cập nhật ảnh đại diện"
                  >
                    {settings.avatarUrl ? (
                      <Image
                        source={{ uri: settings.avatarUrl }}
                        style={styles.avatarImg}
                      />
                    ) : (
                      <Ionicons name="person" size={26} color={colors.primaryDark} />
                    )}
                    {uploadingAvatar ? (
                      <View style={styles.avatarOverlay}>
                        <ActivityIndicator size="small" color={colors.white} />
                      </View>
                    ) : null}
                  </Pressable>
                  <YStack flex={1} gap={2}>
                    <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                      {settings.fullName}
                    </AppText>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      {`${settings.email}${settings.phone ? ` • ${settings.phone}` : ''}`}
                    </AppText>
                    <AppText variant="caption" color="primaryDark" weight="600" numberOfLines={1}>
                      {settings.areaLabel}
                    </AppText>
                  </YStack>
                </XStack>

                {profileFeedback ? (
                  <View style={styles.feedbackBox}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                    <AppText variant="caption" color="primaryDark" weight="600" style={styles.flex1}>
                      {profileFeedback}
                    </AppText>
                  </View>
                ) : null}

                <Button
                  label="Chỉnh sửa hồ sơ"
                  variant="outline"
                  onPress={openEditProfileModal}
                />
              </View>

              <View style={styles.card}>
                <AppText variant="subhead" color="text" weight="700">
                  Nhắc nhở & Bảo mật
                </AppText>

                <XStack style={styles.spaceBetween}>
                  <YStack flex={1} gap={2}>
                    <AppText variant="body" color="text" weight="600">
                      {`Nhắc nhở HSD lúc ${settings.expiryReminderTime} hàng ngày`}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      Cảnh báo thực phẩm trong tủ lạnh sắp hết hạn
                    </AppText>
                  </YStack>
                  <Switch
                    value={settings.expiryReminderEnabled}
                    onValueChange={(val) =>
                      updateSettings({ expiryReminderEnabled: val })
                    }
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </XStack>

                <XStack gap={8}>
                  {REMINDER_TIMES.map((time) => {
                    const active = settings.expiryReminderTime === time;
                    return (
                      <Pressable
                        key={time}
                        onPress={() =>
                          updateSettings({ expiryReminderTime: time })
                        }
                        style={[styles.timeChip, active && styles.tabPillActive]}
                        accessibilityRole="button"
                      >
                        <AppText
                          variant="caption"
                          color={active ? 'white' : 'text'}
                          weight="700"
                          numberOfLines={1}
                        >
                          {time}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </XStack>

                <View style={styles.divider} />

                <XStack style={styles.spaceBetween}>
                  <YStack flex={1} gap={2}>
                    <AppText variant="body" color="text" weight="600">
                      Thông báo Flash Sale gần bạn
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      Nhận cảnh báo khi quán yêu thích mở Túi Mù
                    </AppText>
                  </YStack>
                  <Switch
                    value={settings.flashSaleAlerts}
                    onValueChange={(val) =>
                      updateSettings({ flashSaleAlerts: val })
                    }
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </XStack>

                <View style={styles.divider} />

                <XStack style={styles.spaceBetween}>
                  <YStack flex={1} gap={2}>
                    <AppText variant="body" color="text" weight="600">
                      Khóa bảo mật sinh trắc học
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      Bảo vệ ví EcoPoints & lịch sử thanh toán
                    </AppText>
                  </YStack>
                  <Switch
                    value={settings.biometricLock}
                    onValueChange={(val) =>
                      updateSettings({ biometricLock: val })
                    }
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </XStack>
              </View>

              <Button
                label="Đăng xuất tài khoản"
                variant="outline"
                onPress={() => {
                  void authRepository.logout();
                  router.replace('/(auth)/login' as Href);
                }}
              />
            </YStack>
          ) : null}
        </ScrollView>
      </YStack>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetOverlay}
        >
          <View
            style={[
              styles.editSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <XStack style={styles.spaceBetween}>
              <AppText variant="subhead" color="text" weight="700">
                Chỉnh sửa hồ sơ
              </AppText>
              <Pressable
                onPress={() => setEditModalVisible(false)}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </XStack>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.editSheetScroll}
            >
              <XStack gap={12} style={styles.inlineCenter}>
                <View style={styles.avatarLg}>
                  {editAvatar ? (
                    <Image source={{ uri: editAvatar }} style={styles.avatarImg} />
                  ) : (
                    <Ionicons name="person" size={26} color={colors.primaryDark} />
                  )}
                  {uploadingEditAvatar ? (
                    <View style={styles.avatarOverlay}>
                      <ActivityIndicator size="small" color={colors.white} />
                    </View>
                  ) : null}
                </View>
                <Button
                  label={uploadingEditAvatar ? 'Đang tải...' : 'Đổi ảnh đại diện'}
                  variant="outline"
                  disabled={uploadingEditAvatar}
                  onPress={() => {
                    void handleUploadEditAvatar();
                  }}
                  style={styles.flex1}
                />
              </XStack>

              <Input
                label="Họ và tên *"
                value={editName}
                onChangeText={setEditName}
                placeholder="Nhập họ và tên"
              />

              <Input
                label="Số điện thoại"
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
                placeholder="VD: 0901234567"
              />

              <Input
                label="Địa chỉ mặc định"
                value={editAddress}
                onChangeText={setEditAddress}
                placeholder="VD: Ngũ Hành Sơn, Đà Nẵng"
              />

              <Button
                label={
                  fetchingGps
                    ? 'Đang lấy vị trí GPS...'
                    : 'Lấy địa chỉ GPS hiện tại'
                }
                variant="outline"
                loading={fetchingGps}
                disabled={fetchingGps}
                onPress={() => {
                  void handleFillGpsAddress();
                }}
              />

              <View style={styles.readOnlyBox}>
                <AppText variant="caption" color="textMuted">
                  Email đăng nhập (không thể thay đổi)
                </AppText>
                <AppText variant="body" color="text" weight="600">
                  {currentUser?.email || settings.email}
                </AppText>
              </View>

              {editError ? (
                <View style={styles.errorBox}>
                  <AppText variant="caption" color="error">
                    {editError}
                  </AppText>
                </View>
              ) : null}

              <Button
                label="Lưu thay đổi"
                loading={savingProfile}
                disabled={savingProfile || uploadingEditAvatar}
                onPress={() => {
                  void handleSaveProfile();
                }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Share Impact Modal */}
      <Modal
        visible={shareModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setShareModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.shareCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <Ionicons name="leaf" size={40} color={colors.primary} />
            <AppText variant="subhead" color="text" weight="700" align="center">
              {`Tôi đã giải cứu ${impact.mealsRescued} bữa ăn cùng EcoSave!`}
            </AppText>
            <AppText variant="body" color="primaryDark" weight="700" align="center">
              {`Giảm ${impact.co2SavedKg} kg CO₂e • Tương đương ${impact.treesEquivalent} cây xanh`}
            </AppText>
            <Button
              label="Đóng"
              onPress={() => setShareModalVisible(false)}
              style={styles.fullWidth}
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
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 22,
    lineHeight: 28,
  },
  brandCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalTabs: {
    height: 40,
    flexGrow: 0,
  },
  horizontalTabsContent: {
    alignItems: 'center',
    gap: 8,
    paddingRight: 8,
  },
  tabPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 28,
  },
  impactHero: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: 18,
    gap: 8,
  },
  heroRankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heroSub: {
    opacity: 0.85,
  },
  heroBig: {
    fontSize: 24,
    lineHeight: 30,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  treeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    padding: spacing.md,
  },
  treeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsHero: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: 18,
    gap: 14,
  },
  levelTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
  },
  levelFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeTile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  badgeTileLocked: {
    opacity: 0.55,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  balanceBar: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 10,
  },
  catScroll: {
    height: 36,
    flexGrow: 0,
  },
  smallPill: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  catBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  voucherCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    padding: 12,
    gap: 4,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  avatarLg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17,24,39,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  flex1: {
    flex: 1,
  },
  fullWidth: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  shareCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.5)',
    justifyContent: 'flex-end',
  },
  editSheet: {
    maxHeight: '88%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    gap: 12,
  },
  editSheetScroll: {
    gap: 12,
    paddingBottom: 12,
  },
  readOnlyBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: 2,
  },
  errorBox: {
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.error,
    padding: 10,
  },
});
