import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { formatVnd } from '@/models/marketplace';
import type { FoodListing, ListingStatus } from '@/models/ordersAndImpact';
import { AppText, Button, Input } from '@/shared/components';
import { ecosaveApi } from '@/services/api/ecosaveApi';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

type FilterTab = 'ALL' | ListingStatus;

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'ACTIVE', label: 'Đang hiển thị' },
  { key: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { key: 'PAUSED', label: 'Đã tạm dừng' },
  { key: 'SOLD_OUT', label: 'Đã hết' },
];

const STATUS_BADGE: Record<ListingStatus, { label: string; bg: string; color: string }> = {
  ACTIVE: { label: 'Đang hiển thị', bg: colors.primarySoft, color: colors.primaryDark },
  PENDING_APPROVAL: { label: 'Chờ duyệt', bg: colors.warningSoft, color: '#b45309' },
  PAUSED: { label: 'Đã tạm dừng', bg: colors.surfaceMuted, color: colors.textMuted },
  SOLD_OUT: { label: 'Đã hết suất', bg: colors.errorSoft, color: colors.error },
};

export default function MyListingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const listings = useEcoSaveStore((s) => s.listings);
  const requests = useEcoSaveStore((s) => s.requests);
  const updateListing = useEcoSaveStore((s) => s.updateListing);
  const toggleListingStatus = useEcoSaveStore((s) => s.toggleListingStatus);

  const [tab, setTab] = useState<FilterTab>('ALL');
  const [editing, setEditing] = useState<FoodListing | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editQty, setEditQty] = useState('1');
  const [editPrice, setEditPrice] = useState('0');
  const [editSlot, setEditSlot] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [uploadingEditImg, setUploadingEditImg] = useState(false);

  const filtered = useMemo(
    () => (tab === 'ALL' ? listings : listings.filter((l) => l.status === tab)),
    [listings, tab]
  );

  const pendingReqCount = useMemo(
    () => requests.filter((r) => r.status === 'PENDING').length,
    [requests]
  );

  const openEditModal = (item: FoodListing) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditQty(String(item.remainingQuantity));
    setEditPrice(String(item.rescuePrice));
    setEditSlot(item.pickupSlot);
    setEditImageUrl(item.imageUrl);
  };

  const handleChangeEditImage = async () => {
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
      setEditImageUrl(asset.uri);
      setUploadingEditImg(true);
      const uploaded = await ecosaveApi.uploadImageToCloudinary(
        { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType },
        'listings'
      );
      setUploadingEditImg(false);
      if (uploaded) {
        setEditImageUrl(uploaded.url);
      }
    } catch {
      setUploadingEditImg(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    await updateListing(editing.id, {
      title: editTitle.trim() || editing.title,
      imageUrl: editImageUrl || editing.imageUrl,
      quantity: Math.max(0, Number(editQty) || 0),
      rescuePrice: Math.max(0, Number(editPrice) || 0),
      pickupSlot: editSlot.trim() || editing.pickupSlot,
    });
    setEditing(null);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        {/* Header */}
        <XStack style={styles.headerRow}>
          <XStack gap={10} style={styles.inlineCenter}>
            <Pressable
              onPress={() => router.back()}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <YStack>
              <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                Tin đăng của tôi
              </AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                Quản lý & chỉnh sửa tin chia sẻ
              </AppText>
            </YStack>
          </XStack>

          <Pressable
            onPress={() => router.push('/post/requests' as Href)}
            style={styles.reqBtn}
            accessibilityRole="button"
          >
            <Ionicons name="people-outline" size={16} color={colors.white} />
            <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
              {`Yêu cầu (${pendingReqCount})`}
            </AppText>
          </Pressable>
        </XStack>

        {/* Stats Banner */}
        <View style={styles.statsBanner}>
          <View style={styles.statCol}>
            <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
              {String(listings.length)}
            </AppText>
            <AppText variant="caption" color="white" numberOfLines={1}>
              Tin đã đăng
            </AppText>
          </View>
          <View style={styles.statCol}>
            <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
              {String(requests.length)}
            </AppText>
            <AppText variant="caption" color="white" numberOfLines={1}>
              Người nhận
            </AppText>
          </View>
          <View style={styles.statCol}>
            <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
              18.4 kg
            </AppText>
            <AppText variant="caption" color="white" numberOfLines={1}>
              CO₂e giảm
            </AppText>
          </View>
        </View>

        {/* Filter Pills — Fixed Height */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalPills}
          contentContainerStyle={styles.horizontalPillsContent}
        >
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTab(t.key)}
                style={[styles.pill, active && styles.pillActive]}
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

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
          {filtered.map((item) => {
            const badge = STATUS_BADGE[item.status];
            return (
              <View key={item.id} style={styles.card}>
                <XStack gap={12}>
                  <Image source={{ uri: item.imageUrl }} style={styles.thumb} />
                  <YStack flex={1} gap={4}>
                    <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                      <AppText
                        variant="caption"
                        color={badge.color}
                        weight="700"
                        numberOfLines={1}
                      >
                        {badge.label}
                      </AppText>
                    </View>
                    <AppText variant="body" color="text" weight="700" numberOfLines={2}>
                      {item.title}
                    </AppText>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      {`${item.pickupSlot} • Còn ${item.remainingQuantity}/${item.quantity} phần`}
                    </AppText>
                    <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                      {item.rescuePrice === 0 ? 'Miễn phí 0đ' : formatVnd(item.rescuePrice)}
                    </AppText>
                  </YStack>
                </XStack>

                <XStack gap={8}>
                  <Button
                    label="Chỉnh sửa"
                    variant="outline"
                    onPress={() => openEditModal(item)}
                    style={styles.flex1}
                  />
                  <Button
                    label={item.status === 'PAUSED' ? 'Bật lại tin' : 'Tạm dừng'}
                    variant={item.status === 'PAUSED' ? 'primary' : 'secondary'}
                    onPress={() => toggleListingStatus(item.id)}
                    style={styles.flex1}
                  />
                </XStack>
              </View>
            );
          })}
        </ScrollView>
      </YStack>

      {/* D12 Edit Listing Modal */}
      <Modal
        visible={Boolean(editing)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditing(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View
            style={[
              styles.modalCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <XStack style={styles.headerRow}>
              <AppText variant="subhead" color="text" weight="700">
                Chỉnh sửa tin đăng
              </AppText>
              <Pressable onPress={() => setEditing(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </XStack>

            {editImageUrl ? (
              <XStack gap={12} style={styles.inlineCenter}>
                <View style={styles.editThumbWrap}>
                  <Image source={{ uri: editImageUrl }} style={styles.editThumb} />
                  {uploadingEditImg ? (
                    <View style={styles.editThumbOverlay}>
                      <ActivityIndicator size="small" color={colors.white} />
                    </View>
                  ) : null}
                </View>
                <Button
                  label={uploadingEditImg ? 'Đang tải...' : 'Đổi ảnh (Cloudinary)'}
                  variant="outline"
                  disabled={uploadingEditImg}
                  onPress={handleChangeEditImage}
                  style={styles.flex1}
                />
              </XStack>
            ) : null}

            <Input
              label="Tên món ăn"
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <XStack gap={10}>
              <YStack flex={1}>
                <Input
                  label="Số suất còn lại"
                  value={editQty}
                  onChangeText={setEditQty}
                  keyboardType="numeric"
                />
              </YStack>
              <YStack flex={1}>
                <Input
                  label="Giá giải cứu (VNĐ)"
                  value={editPrice}
                  onChangeText={setEditPrice}
                  keyboardType="numeric"
                />
              </YStack>
            </XStack>
            <Input
              label="Khung giờ nhận"
              value={editSlot}
              onChangeText={setEditSlot}
            />

            <Button label="Lưu thay đổi" onPress={handleSaveEdit} />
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
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  inlineCenter: {
    alignItems: 'center',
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
  reqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  statsBanner: {
    flexDirection: 'row',
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: spacing.md,
    justifyContent: 'space-around',
  },
  statCol: {
    alignItems: 'center',
    gap: 2,
  },
  horizontalPills: {
    height: 40,
    flexGrow: 0,
  },
  horizontalPillsContent: {
    alignItems: 'center',
    gap: 8,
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
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 12,
  },
  thumb: {
    width: 78,
    height: 78,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  flex1: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    gap: 12,
  },
  editThumbWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  editThumb: {
    width: '100%',
    height: '100%',
  },
  editThumbOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17,24,39,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
