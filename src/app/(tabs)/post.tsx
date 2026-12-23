import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';
import { z } from 'zod';

import {
  resolveFoodIcon,
  suggestFoodIconKey,
  type FoodIconKey,
} from '@/constants/foodIcons';
import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { useMarketplaceController } from '@/hooks/useMarketplaceController';
import { formatVnd } from '@/models/marketplace';
import {
  LISTING_PRESET_IMAGES,
  type CreateListingDraft,
  type ListingShareType,
} from '@/models/ordersAndImpact';
import { ecosaveApi } from '@/services/api/ecosaveApi';
import { AppText, Button, FoodIconPicker, Input } from '@/shared/components';
import { useAppStore } from '@/stores/useAppStore';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';
import {
  DEFAULT_AREA_NAME,
  DEFAULT_USER_COORDS,
  useMarketplaceStore,
} from '@/stores/useMarketplaceStore';
import { usePantryStore, type PantryItem } from '@/stores/usePantryStore';

const step1Schema = z.object({
  title: z.string().trim().min(3, 'Vui lòng nhập tên món tối thiểu 3 ký tự'),
  description: z.string().trim().min(6, 'Vui lòng mô tả ngắn tối thiểu 6 ký tự'),
});

const step2PriceSchema = z.object({
  originalPrice: z.string().refine((val) => Number(val) > 0, 'Giá gốc phải lớn hơn 0'),
  rescuePrice: z.string().refine((val) => Number(val) >= 0, 'Giá giải cứu không hợp lệ'),
});

const step3AddressSchema = z.object({
  pickupAddress: z.string().trim().min(5, 'Vui lòng nhập địa chỉ nhận đồ rõ ràng'),
});

const CONDITION_TAGS = [
  'Nướng trong ngày',
  'Hữu cơ sạch',
  'Thuần chay',
  'Bảo quản mát',
  'Cần dùng sớm',
];

const PICKUP_WINDOWS = [
  '16:30 – 18:00',
  '18:00 – 19:30',
  '19:30 – 20:30',
  '20:30 – 21:30',
];

const STEP_TITLES: Record<number, string> = {
  1: 'Chọn món & Hình thức',
  2: 'Ảnh, Số lượng & Giá',
  3: 'Khung giờ & Địa điểm nhận',
  4: 'Xem trước & Đăng bài',
  5: 'Đăng bài thành công',
};

type ItemSourceMode = 'pantry' | 'manual';

export default function PostScreen() {
  'use no memo';
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const draft = useEcoSaveStore((s) => s.draft);
  const updateDraft = useEcoSaveStore((s) => s.updateDraft);
  const resetDraft = useEcoSaveStore((s) => s.resetDraft);
  const createListing = useEcoSaveStore((s) => s.createListing);

  const pantryItems = usePantryStore((s) => s.items);
  const hydratePantry = usePantryStore((s) => s.hydratePantry);
  const currentUser = useAppStore((s) => s.currentUser);
  const marketplaceAddress = useMarketplaceStore((s) => s.manualAddress);
  const marketplaceCoords = useMarketplaceStore((s) => s.userCoords);
  const marketplaceController = useMarketplaceController();

  const defaultAddress =
    currentUser?.address?.trim() ||
    marketplaceAddress?.trim() ||
    DEFAULT_AREA_NAME;
  const defaultCoords = marketplaceCoords ?? DEFAULT_USER_COORDS;

  const [step, setStep] = useState<number>(1);
  const [sourceMode, setSourceMode] = useState<ItemSourceMode>('pantry');
  const [selectedPantryId, setSelectedPantryId] = useState<string | null>(
    draft.pantryItemId ?? null
  );
  const [manualIconPicked, setManualIconPicked] = useState<boolean>(false);
  const [stepError, setStepError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<string>('');
  const [fetchingGps, setFetchingGps] = useState<boolean>(false);

  useEffect(() => {
    void hydratePantry();
  }, [hydratePantry]);

  const sortedPantry = useMemo(
    () => [...pantryItems].sort((a, b) => a.expiryDays - b.expiryDays),
    [pantryItems]
  );

  const { control, getValues, setValue, reset } = useForm<CreateListingDraft>({
    defaultValues: {
      ...draft,
      pickupAddress: defaultAddress,
      latitude: draft.latitude ?? defaultCoords.latitude,
      longitude: draft.longitude ?? defaultCoords.longitude,
      icon: draft.icon || 'other',
      category: draft.category || 'Bánh mì',
    },
  });

  const watched = useWatch({ control });
  const values: CreateListingDraft = { ...draft, ...watched };
  const selectedIcon = resolveFoodIcon(values.icon, undefined, values.title);
  const stepTitle = STEP_TITLES[step] ?? STEP_TITLES[1];

  const handleSelectPantryItem = (item: PantryItem) => {
    const iconOpt = resolveFoodIcon(item.icon, item.iconName, item.name);
    const suggestedQty = Math.max(1, Math.min(30, Math.round(item.quantity) || 1));
    setSelectedPantryId(item.id);
    setValue('pantryItemId', item.id);
    setValue('title', item.name);
    setValue('icon', iconOpt.key);
    setValue('category', item.category || iconOpt.defaultCategory);
    setValue('quantity', suggestedQty);
    setValue(
      'description',
      `${item.name} từ tủ lạnh nhà mình (${item.quantity} ${item.unit}, HSD còn ${item.expiryDays} ngày). Còn tươi, ưu tiên nhận trong ngày.`
    );
    setValue('conditionTag', item.expiryDays <= 2 ? 'Cần dùng sớm' : 'Bảo quản mát');
    setStepError('');
  };

  const handleSwitchMode = (mode: ItemSourceMode) => {
    setSourceMode(mode);
    setStepError('');
    if (mode === 'manual') {
      setSelectedPantryId(null);
      setValue('pantryItemId', undefined);
    }
  };

  const handlePickAndUpload = async (source: 'library' | 'camera') => {
    setUploadNotice('');
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setUploadNotice(
          source === 'camera'
            ? 'Cần cấp quyền camera để chụp ảnh món ăn.'
            : 'Cần cấp quyền thư viện ảnh để chọn hình.'
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 0.7,
              base64: true,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.7,
              base64: true,
            });

      const asset = result.assets?.[0];
      if (result.canceled || !asset) return;

      setValue('imageUrl', asset.uri);
      setUploadingPhoto(true);

      const uploaded = await ecosaveApi.uploadImageToCloudinary(
        { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType },
        'listings'
      );
      setUploadingPhoto(false);

      if (uploaded) {
        setValue('imageUrl', uploaded.url);
        updateDraft({ imageUrl: uploaded.url });
        setUploadNotice('Đã tải ảnh lên Cloudinary thành công!');
      } else {
        setUploadNotice('Chưa tải được lên Cloudinary — đang dùng ảnh tạm trên thiết bị.');
      }
    } catch {
      setUploadingPhoto(false);
      setUploadNotice('Không thể mở trình chọn ảnh. Bạn có thể chọn ảnh mẫu bên dưới.');
    }
  };

  const handleUseCurrentGps = async () => {
    setStepError('');
    setFetchingGps(true);
    try {
      const ok = await marketplaceController.requestLocationAccess();
      if (ok) {
        const latest = useMarketplaceStore.getState();
        setValue('pickupAddress', latest.manualAddress);
        setValue('latitude', latest.userCoords.latitude);
        setValue('longitude', latest.userCoords.longitude);
        updateDraft({
          pickupAddress: latest.manualAddress,
          latitude: latest.userCoords.latitude,
          longitude: latest.userCoords.longitude,
        });
      }
    } finally {
      setFetchingGps(false);
    }
  };

  const syncAndGoNext = () => {
    setStepError('');
    const current = getValues();
    updateDraft(current);

    if (step === 1) {
      const parsed = step1Schema.safeParse({
        title: current.title,
        description: current.description,
      });
      if (!parsed.success) {
        setStepError(parsed.error.issues[0]?.message ?? 'Vui lòng chọn hoặc nhập thông tin món ăn.');
        return;
      }
    }

    if (step === 2 && current.shareType !== 'free') {
      const parsed = step2PriceSchema.safeParse({
        originalPrice: current.originalPrice,
        rescuePrice: current.rescuePrice,
      });
      if (!parsed.success) {
        setStepError(parsed.error.issues[0]?.message ?? 'Giá chưa hợp lệ.');
        return;
      }
      if (Number(current.rescuePrice) >= Number(current.originalPrice)) {
        setStepError('Giá giải cứu phải thấp hơn giá gốc để tạo ưu đãi.');
        return;
      }
    }

    if (step === 3) {
      const parsed = step3AddressSchema.safeParse({
        pickupAddress: current.pickupAddress,
      });
      if (!parsed.success) {
        setStepError(parsed.error.issues[0]?.message ?? 'Thiếu địa chỉ nhận.');
        return;
      }
    }

    setStep((prev) => Math.min(prev + 1, 5));
  };

  const goBackStep = () => {
    setStepError('');
    updateDraft(getValues());
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handlePublish = async () => {
    setStepError('');
    setSubmitting(true);
    const current = getValues();
    const payloadDraft: CreateListingDraft = {
      ...current,
      pickupAddress: current.pickupAddress.trim() || defaultAddress,
      latitude: current.latitude ?? defaultCoords.latitude,
      longitude: current.longitude ?? defaultCoords.longitude,
      icon: current.icon || 'other',
      category: current.category || selectedIcon.defaultCategory,
    };
    updateDraft(payloadDraft);
    try {
      await createListing(payloadDraft);
      if (payloadDraft.pantryItemId) {
        void hydratePantry();
      }
      void marketplaceController.syncNearbyListings({
        latitude: payloadDraft.latitude,
        longitude: payloadDraft.longitude,
        areaName: payloadDraft.pickupAddress,
        force: false,
      });
      setStep(5);
    } catch (error) {
      console.error('[Post] publish failed:', error);
      setStepError(
        error instanceof Error
          ? `Không thể đăng bài lên máy chủ: ${error.message}`
          : 'Không thể đăng bài lên máy chủ. Vui lòng thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartNew = () => {
    resetDraft();
    setSelectedPantryId(null);
    setManualIconPicked(false);
    setStepError('');
    reset({
      ...useEcoSaveStore.getState().draft,
      pickupAddress: defaultAddress,
      latitude: defaultCoords.latitude,
      longitude: defaultCoords.longitude,
    });
    setStep(1);
  };

  const origNum = Number(values.originalPrice) || 0;
  const rescueNum =
    values.shareType === 'free' ? 0 : Number(values.rescuePrice) || 0;
  const discountPct =
    origNum > 0 && rescueNum < origNum
      ? Math.round(((origNum - rescueNum) / origNum) * 100)
      : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <YStack flex={1}>
          {/* Header */}
          <XStack style={styles.topBar}>
            <YStack flex={1}>
              <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
                Đăng tin giải cứu
              </AppText>
              <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                {step <= 4 ? `Bước ${step}/4 — ${stepTitle}` : stepTitle}
              </AppText>
            </YStack>

            <XStack gap={8} style={styles.inlineCenter}>
              <Pressable
                onPress={() => router.push('/post/my-listings' as Href)}
                style={styles.headerChip}
                accessibilityRole="button"
              >
                <Ionicons name="list-outline" size={15} color={colors.primaryDark} />
                <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                  Tin của tôi
                </AppText>
              </Pressable>

              <Pressable
                onPress={() => router.push('/orders/scan-qr' as Href)}
                style={styles.qrChip}
                accessibilityRole="button"
              >
                <Ionicons name="qr-code-outline" size={15} color={colors.white} />
                <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                  Quét QR
                </AppText>
              </Pressable>
            </XStack>
          </XStack>

          {/* Progress Bar */}
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.min(step, 4) * 25}%` }]} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 96 },
            ]}
          >
            {/* Bước 1: Nguồn món ăn (Tủ lạnh / Tự nhập) + Hình thức chia sẻ */}
            {step === 1 ? (
              <YStack gap={14}>
                <XStack style={styles.segmentWrap}>
                  <Pressable
                    onPress={() => handleSwitchMode('pantry')}
                    style={[
                      styles.segmentBtn,
                      sourceMode === 'pantry' && styles.segmentBtnActive,
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name="snow-outline"
                      size={16}
                      color={sourceMode === 'pantry' ? colors.white : colors.primaryDark}
                    />
                    <AppText
                      variant="caption"
                      color={sourceMode === 'pantry' ? 'white' : 'primaryDark'}
                      weight="700"
                      numberOfLines={1}
                    >
                      Chọn từ Tủ lạnh
                    </AppText>
                  </Pressable>

                  <Pressable
                    onPress={() => handleSwitchMode('manual')}
                    style={[
                      styles.segmentBtn,
                      sourceMode === 'manual' && styles.segmentBtnActive,
                    ]}
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name="create-outline"
                      size={16}
                      color={sourceMode === 'manual' ? colors.white : colors.primaryDark}
                    />
                    <AppText
                      variant="caption"
                      color={sourceMode === 'manual' ? 'white' : 'primaryDark'}
                      weight="700"
                      numberOfLines={1}
                    >
                      Tự nhập món mới
                    </AppText>
                  </Pressable>
                </XStack>

                {sourceMode === 'pantry' ? (
                  <YStack gap={10}>
                    <AppText variant="subhead" color="text" weight="700">
                      Món đang có trong tủ lạnh (ưu tiên sắp hết hạn)
                    </AppText>

                    {sortedPantry.length === 0 ? (
                      <View style={styles.emptyCard}>
                        <Ionicons name="basket-outline" size={32} color={colors.textMuted} />
                        <AppText variant="body" color="text" weight="600" align="center">
                          Tủ lạnh của bạn đang trống
                        </AppText>
                        <AppText variant="caption" color="textMuted" align="center">
                          Hãy tự nhập thông tin món ăn mới để đăng chia sẻ ngay.
                        </AppText>
                        <Button
                          label="Tự nhập món mới"
                          variant="outline"
                          onPress={() => handleSwitchMode('manual')}
                        />
                      </View>
                    ) : (
                      sortedPantry.map((item) => {
                        const active = selectedPantryId === item.id;
                        const iconOpt = resolveFoodIcon(item.icon, item.iconName, item.name);
                        const isUrgent = item.expiryDays <= 2;
                        return (
                          <Pressable
                            key={item.id}
                            onPress={() => handleSelectPantryItem(item)}
                            style={[styles.pantryCard, active && styles.pantryCardActive]}
                            accessibilityRole="button"
                          >
                            <View style={styles.pantryEmojiBox}>
                              <Text style={styles.pantryEmoji}>{iconOpt.emoji}</Text>
                            </View>
                            <YStack flex={1} gap={2}>
                              <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                                {item.name}
                              </AppText>
                              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                                {`${item.quantity} ${item.unit} • ${item.category}`}
                              </AppText>
                            </YStack>
                            <View
                              style={[
                                styles.expiryBadge,
                                isUrgent ? styles.expiryBadgeUrgent : styles.expiryBadgeNormal,
                              ]}
                            >
                              <AppText
                                variant="caption"
                                color={isUrgent ? 'white' : 'primaryDark'}
                                weight="700"
                                numberOfLines={1}
                              >
                                {`Còn ${item.expiryDays} ngày`}
                              </AppText>
                            </View>
                          </Pressable>
                        );
                      })
                    )}
                  </YStack>
                ) : null}

                {/* Editable Dish Info (always visible in manual mode, or after choosing pantry item) */}
                {sourceMode === 'manual' || selectedPantryId ? (
                  <YStack gap={12} style={styles.card}>
                    <AppText variant="subhead" color="text" weight="700">
                      {sourceMode === 'pantry'
                        ? 'Thông tin đã điền sẵn (có thể sửa)'
                        : 'Thông tin món ăn mới'}
                    </AppText>

                    <Controller
                      control={control}
                      name="title"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Tên món / Combo *"
                          value={value}
                          onChangeText={(next) => {
                            onChange(next);
                            if (sourceMode === 'manual' && !manualIconPicked) {
                              const suggested = suggestFoodIconKey(next);
                              setValue('icon', suggested);
                              setValue('category', resolveFoodIcon(suggested).defaultCategory);
                            }
                          }}
                          placeholder="VD: Cá hồi phi lê, Hộp bánh ngọt cuối ngày..."
                        />
                      )}
                    />

                    <FoodIconPicker
                      compact
                      label="Biểu tượng món ăn"
                      value={selectedIcon.key}
                      onChange={(nextKey: FoodIconKey) => {
                        setManualIconPicked(true);
                        setValue('icon', nextKey);
                        setValue('category', resolveFoodIcon(nextKey).defaultCategory);
                      }}
                    />

                    <Controller
                      control={control}
                      name="description"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Mô tả ngắn & hạn dùng *"
                          value={value}
                          onChangeText={onChange}
                          placeholder="Nêu rõ độ tươi, số lượng và thời gian nên dùng..."
                          multiline
                        />
                      )}
                    />

                    <View style={styles.wrapChips}>
                      {CONDITION_TAGS.map((tag) => {
                        const active = values.conditionTag === tag;
                        return (
                          <Pressable
                            key={tag}
                            onPress={() => setValue('conditionTag', tag)}
                            style={[styles.chip, active && styles.chipActive]}
                            accessibilityRole="button"
                          >
                            <AppText
                              variant="caption"
                              color={active ? 'white' : 'text'}
                              weight="600"
                              numberOfLines={1}
                            >
                              {tag}
                            </AppText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </YStack>
                ) : null}

                {/* Share Type Selector */}
                <YStack gap={8}>
                  <AppText variant="subhead" color="text" weight="700">
                    Hình thức chia sẻ
                  </AppText>
                  <XStack gap={8}>
                    {(
                      [
                        { key: 'free', label: 'Tặng 0đ', icon: 'gift-outline' },
                        { key: 'discount', label: 'Giảm giá', icon: 'flash-outline' },
                        { key: 'surprise_bag', label: 'Túi mù', icon: 'bag-handle-outline' },
                      ] as {
                        key: ListingShareType;
                        label: string;
                        icon: keyof typeof Ionicons.glyphMap;
                      }[]
                    ).map((opt) => {
                      const active = values.shareType === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => setValue('shareType', opt.key)}
                          style={[
                            styles.shareTypeTile,
                            active && styles.shareTypeTileActive,
                          ]}
                          accessibilityRole="button"
                        >
                          <Ionicons
                            name={opt.icon}
                            size={20}
                            color={active ? colors.white : colors.primaryDark}
                          />
                          <AppText
                            variant="caption"
                            color={active ? 'white' : 'text'}
                            weight="700"
                            numberOfLines={1}
                          >
                            {opt.label}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </XStack>
                </YStack>
              </YStack>
            ) : null}

            {/* Bước 2: Ảnh, Số lượng & Giá */}
            {step === 2 ? (
              <YStack gap={14}>
                <View style={styles.photoPreviewBox}>
                  <Image
                    source={{ uri: values.imageUrl }}
                    style={styles.photoPreview}
                  />
                  {uploadingPhoto ? (
                    <View style={styles.uploadOverlay}>
                      <ActivityIndicator size="large" color={colors.white} />
                      <AppText variant="caption" color="white" weight="700">
                        Đang tải ảnh lên Cloudinary...
                      </AppText>
                    </View>
                  ) : null}
                  <View style={styles.photoTag}>
                    <Ionicons name="cloud-upload-outline" size={14} color={colors.white} />
                    <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                      {values.imageUrl.includes('res.cloudinary.com')
                        ? 'Đã lưu Cloudinary'
                        : 'Ảnh bìa tin đăng'}
                    </AppText>
                  </View>
                </View>

                <XStack gap={10}>
                  <Button
                    label="Chọn từ thư viện"
                    variant="primary"
                    disabled={uploadingPhoto}
                    onPress={() => {
                      void handlePickAndUpload('library');
                    }}
                    style={styles.flex1}
                  />
                  <Button
                    label="Chụp ảnh"
                    variant="outline"
                    disabled={uploadingPhoto}
                    onPress={() => {
                      void handlePickAndUpload('camera');
                    }}
                    style={styles.flex1}
                  />
                </XStack>

                {uploadNotice ? (
                  <View style={styles.impactNotice}>
                    <Ionicons name="information-circle" size={18} color={colors.primaryDark} />
                    <AppText variant="caption" color="primaryDark" weight="600" style={styles.flex1}>
                      {uploadNotice}
                    </AppText>
                  </View>
                ) : null}

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.thumbScroll}
                  contentContainerStyle={styles.thumbScrollContent}
                >
                  {LISTING_PRESET_IMAGES.map((img) => {
                    const active = values.imageUrl === img.url;
                    return (
                      <Pressable
                        key={img.url}
                        onPress={() => setValue('imageUrl', img.url)}
                        style={[styles.presetThumbCard, active && styles.presetThumbActive]}
                        accessibilityRole="button"
                      >
                        <Image source={{ uri: img.url }} style={styles.presetThumbImg} />
                        <AppText
                          variant="caption"
                          color={active ? 'primaryDark' : 'text'}
                          weight="600"
                          numberOfLines={1}
                        >
                          {img.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={styles.stepperCard}>
                  <Pressable
                    onPress={() =>
                      setValue('quantity', Math.max(1, values.quantity - 1))
                    }
                    style={styles.stepCircleBtn}
                    accessibilityRole="button"
                  >
                    <Ionicons name="remove" size={24} color={colors.text} />
                  </Pressable>

                  <YStack style={styles.stepperCenter}>
                    <AppText variant="h2" color="primaryDark">
                      {String(values.quantity)}
                    </AppText>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      suất chia sẻ
                    </AppText>
                  </YStack>

                  <Pressable
                    onPress={() =>
                      setValue('quantity', Math.min(30, values.quantity + 1))
                    }
                    style={styles.stepCircleBtnPrimary}
                    accessibilityRole="button"
                  >
                    <Ionicons name="add" size={24} color={colors.white} />
                  </Pressable>
                </View>

                {values.shareType === 'free' ? (
                  <View style={styles.freeConfirmCard}>
                    <Ionicons name="gift" size={28} color={colors.info} />
                    <AppText variant="subhead" color="info" weight="700">
                      Chia sẻ miễn phí (0đ)
                    </AppText>
                    <AppText variant="caption" color="textMuted" align="center">
                      {`Ước tính giảm ${(values.quantity * 1.3).toFixed(1)} kg CO₂e và nhận +50 EcoPoints.`}
                    </AppText>
                  </View>
                ) : (
                  <YStack gap={12}>
                    <Controller
                      control={control}
                      name="originalPrice"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Giá bán gốc (VNĐ)"
                          value={value}
                          onChangeText={onChange}
                          keyboardType="numeric"
                          placeholder="VD: 85000"
                        />
                      )}
                    />
                    <Controller
                      control={control}
                      name="rescuePrice"
                      render={({ field: { value, onChange } }) => (
                        <Input
                          label="Giá giải cứu (VNĐ)"
                          value={value}
                          onChangeText={onChange}
                          keyboardType="numeric"
                          placeholder="VD: 29000"
                        />
                      )}
                    />
                    <View style={styles.impactNotice}>
                      <Ionicons name="pricetag" size={18} color={colors.primaryDark} />
                      <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                        {discountPct > 0
                          ? `Mức giảm: -${discountPct}% (${formatVnd(rescueNum)} so với ${formatVnd(origNum)})`
                          : 'Giá giải cứu cần thấp hơn giá gốc.'}
                      </AppText>
                    </View>
                  </YStack>
                )}
              </YStack>
            ) : null}

            {/* Bước 3: Khung giờ & Địa điểm nhận */}
            {step === 3 ? (
              <YStack gap={14}>
                <AppText variant="subhead" color="text" weight="700">
                  Khung giờ nhận hôm nay
                </AppText>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.horizontalRow}
                  contentContainerStyle={styles.horizontalContent}
                >
                  {PICKUP_WINDOWS.map((slot) => {
                    const active = values.pickupSlot === slot;
                    return (
                      <Pressable
                        key={slot}
                        onPress={() => setValue('pickupSlot', slot)}
                        style={[styles.slotChip, active && styles.slotChipActive]}
                        accessibilityRole="button"
                      >
                        <AppText
                          variant="caption"
                          color={active ? 'white' : 'text'}
                          weight="700"
                          numberOfLines={1}
                        >
                          {slot}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Controller
                  control={control}
                  name="pickupSlot"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Hoặc tùy chỉnh khung giờ"
                      value={value}
                      onChangeText={onChange}
                      placeholder="VD: 18:00 – 19:30"
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="pickupAddress"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Địa điểm nhận *"
                      value={value}
                      onChangeText={onChange}
                      placeholder="VD: Ngũ Hành Sơn, Đà Nẵng"
                    />
                  )}
                />

                <Button
                  label={
                    fetchingGps
                      ? 'Đang lấy vị trí GPS...'
                      : 'Dùng vị trí GPS hiện tại'
                  }
                  variant="outline"
                  loading={fetchingGps}
                  disabled={fetchingGps}
                  onPress={() => {
                    void handleUseCurrentGps();
                  }}
                />

                <Controller
                  control={control}
                  name="pickupNotes"
                  render={({ field: { value, onChange } }) => (
                    <Input
                      label="Lưu ý cho người nhận"
                      value={value}
                      onChangeText={onChange}
                      placeholder="VD: Nhận tại sảnh / quầy EcoSave, mang túi vải..."
                      multiline
                    />
                  )}
                />
              </YStack>
            ) : null}

            {/* Bước 4: Xem trước & Đăng bài */}
            {step === 4 ? (
              <YStack gap={14}>
                <AppText variant="subhead" color="text" weight="700">
                  Xem trước bài đăng của bạn
                </AppText>

                <View style={styles.previewCard}>
                  <Image
                    source={{ uri: values.imageUrl }}
                    style={styles.previewImg}
                  />
                  <YStack p={16} gap={8}>
                    <XStack style={styles.spaceBetween}>
                      <View style={styles.inlineBadge}>
                        <AppText
                          variant="caption"
                          color="primaryDark"
                          weight="700"
                          numberOfLines={1}
                        >
                          {values.shareType === 'free'
                            ? 'Miễn phí 0đ'
                            : values.shareType === 'surprise_bag'
                              ? `Túi mù -${discountPct}%`
                              : `Giảm -${discountPct}%`}
                        </AppText>
                      </View>
                      <AppText variant="caption" color="textMuted" numberOfLines={1}>
                        {`${values.quantity} suất • ${values.conditionTag}`}
                      </AppText>
                    </XStack>

                    <XStack gap={8} style={styles.inlineCenter}>
                      <Text style={styles.previewEmoji}>{selectedIcon.emoji}</Text>
                      <AppText variant="subhead" color="text" weight="700" style={styles.flex1}>
                        {values.title || 'Thực phẩm cứu trợ EcoSave'}
                      </AppText>
                    </XStack>

                    <AppText variant="caption" color="textMuted">
                      {values.description || 'Thực phẩm tươi ngon chia sẻ trong ngày.'}
                    </AppText>

                    <XStack gap={8} style={styles.inlineCenter}>
                      <AppText variant="subhead" color="primaryDark" weight="700">
                        {values.shareType === 'free' ? '0đ' : formatVnd(rescueNum)}
                      </AppText>
                      {values.shareType !== 'free' && origNum > rescueNum ? (
                        <AppText
                          variant="caption"
                          color="textMuted"
                          style={styles.strike}
                        >
                          {formatVnd(origNum)}
                        </AppText>
                      ) : null}
                    </XStack>

                    <AppText variant="caption" color="textMuted">
                      {`Khung giờ: ${values.pickupSlot}`}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {`Địa điểm: ${values.pickupAddress}`}
                    </AppText>

                    {values.pantryItemId ? (
                      <View style={styles.impactNotice}>
                        <Ionicons name="snow-outline" size={16} color={colors.primaryDark} />
                        <AppText variant="caption" color="primaryDark" weight="600" style={styles.flex1}>
                          Liên kết Tủ lạnh: sẽ tự động cập nhật số lượng khi đăng bài.
                        </AppText>
                      </View>
                    ) : null}
                  </YStack>
                </View>
              </YStack>
            ) : null}

            {/* Bước 5: Thành công */}
            {step === 5 ? (
              <YStack gap={16} style={styles.successWrap}>
                <View style={styles.successIconCircle}>
                  <Ionicons name="checkmark-circle" size={64} color={colors.primary} />
                </View>
                <AppText variant="h2" color="text" align="center" style={styles.successTitle}>
                  Đăng bài thành công!
                </AppText>
                <AppText variant="body" color="textMuted" align="center">
                  Tin chia sẻ của bạn đã hiển thị trên Bản đồ Khám phá EcoSave.
                </AppText>

                <YStack gap={10} style={styles.fullWidth}>
                  <Button
                    label="Quản lý Tin đăng của tôi"
                    onPress={() => router.push('/post/my-listings' as Href)}
                  />
                  <Button
                    label="Đăng thêm thực phẩm mới"
                    variant="outline"
                    onPress={handleStartNew}
                  />
                </YStack>
              </YStack>
            ) : null}

            {stepError ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={colors.error} />
                <AppText variant="caption" color="error" weight="600" style={styles.flex1}>
                  {stepError}
                </AppText>
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Navigation Bar */}
          {step <= 4 ? (
            <View
              style={[
                styles.bottomBar,
                { paddingBottom: Math.max(insets.bottom, 12) + 4 },
              ]}
            >
              {step > 1 ? (
                <Button
                  label="Quay lại"
                  variant="outline"
                  onPress={goBackStep}
                  style={styles.backBtn}
                />
              ) : null}

              <Button
                label={step === 4 ? 'Đăng bài ngay' : 'Tiếp tục'}
                loading={submitting}
                disabled={submitting || uploadingPhoto}
                onPress={step === 4 ? () => void handlePublish() : syncAndGoNext}
                style={styles.nextBtn}
              />
            </View>
          ) : null}
        </YStack>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex1: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  inlineCenter: {
    alignItems: 'center',
  },
  headerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  qrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  scrollContent: {
    padding: spacing.md,
    gap: 14,
  },
  segmentWrap: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: 4,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  pantryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 12,
  },
  pantryCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  pantryEmojiBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pantryEmoji: {
    fontSize: 22,
  },
  expiryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  expiryBadgeUrgent: {
    backgroundColor: '#ba1a1a',
  },
  expiryBadgeNormal: {
    backgroundColor: '#e7eeff',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  shareTypeTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  shareTypeTileActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inlineBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  photoPreviewBox: {
    position: 'relative',
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: 190,
    backgroundColor: colors.primarySoft,
  },
  uploadOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17,24,39,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoTag: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(17,24,39,0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  thumbScroll: {
    height: 102,
    flexGrow: 0,
  },
  thumbScrollContent: {
    alignItems: 'center',
    gap: 10,
  },
  presetThumbCard: {
    width: 112,
    padding: 6,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  presetThumbActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  presetThumbImg: {
    width: '100%',
    height: 64,
    borderRadius: radius.md,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  stepCircleBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleBtnPrimary: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperCenter: {
    alignItems: 'center',
  },
  impactNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 10,
  },
  freeConfirmCard: {
    backgroundColor: colors.infoSoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  horizontalRow: {
    height: 44,
    flexGrow: 0,
  },
  horizontalContent: {
    alignItems: 'center',
    gap: 8,
  },
  slotChip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  slotChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: 170,
  },
  previewEmoji: {
    fontSize: 22,
  },
  strike: {
    textDecorationLine: 'line-through',
  },
  successWrap: {
    alignItems: 'center',
    paddingTop: 24,
  },
  successIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 26,
    lineHeight: 32,
  },
  fullWidth: {
    width: '100%',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    padding: 10,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  backBtn: {
    minWidth: 108,
  },
  nextBtn: {
    flex: 1,
  },
});
