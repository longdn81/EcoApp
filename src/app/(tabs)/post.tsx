import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';
import { z } from 'zod';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { formatVnd } from '@/models/marketplace';
import {
  LISTING_PRESET_IMAGES,
  type CreateListingDraft,
  type ListingShareType,
} from '@/models/ordersAndImpact';
import { AppText, Button, Input } from '@/shared/components';
import { ecosaveApi } from '@/services/api/ecosaveApi';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

const step4Schema = z.object({
  title: z.string().trim().min(4, 'Vui lòng nhập tên món tối thiểu 4 ký tự'),
  description: z.string().trim().min(8, 'Vui lòng mô tả ngắn tối thiểu 8 ký tự'),
});

const step6Schema = z.object({
  originalPrice: z.string().refine((val) => Number(val) > 0, 'Giá gốc phải lớn hơn 0'),
  rescuePrice: z.string().refine((val) => Number(val) >= 0, 'Giá giải cứu không hợp lệ'),
});

const step8Schema = z.object({
  pickupAddress: z.string().trim().min(6, 'Vui lòng nhập địa chỉ nhận đồ rõ ràng'),
});

const CONDITION_TAGS = [
  'Nướng trong ngày',
  'Hữu cơ sạch',
  'Thuần chay',
  'Bảo quản mát',
  'Dư tiệc sạch',
];

const PICKUP_WINDOWS = [
  '16:30 – 18:00',
  '18:00 – 19:30',
  '19:30 – 20:30',
  '20:30 – 21:30',
];

const STEP_LABELS: Record<number, { code: string; title: string }> = {
  1: { code: 'D01', title: 'Tạo bài đăng giải cứu' },
  2: { code: 'D02', title: 'Chọn hình thức chia sẻ' },
  3: { code: 'D03', title: 'Tải ảnh thực phẩm' },
  4: { code: 'D04', title: 'Nhập tên & Mô tả' },
  5: { code: 'D05', title: 'Thiết lập số lượng suất' },
  6: { code: 'D06', title: 'Thiết lập giá bán' },
  7: { code: 'D07', title: 'Chọn khung giờ nhận' },
  8: { code: 'D08', title: 'Chọn địa điểm nhận' },
  9: { code: 'D09', title: 'Xem trước bài đăng' },
  10: { code: 'D10', title: 'Đăng bài thành công' },
};

export default function PostScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const draft = useEcoSaveStore((s) => s.draft);
  const updateDraft = useEcoSaveStore((s) => s.updateDraft);
  const resetDraft = useEcoSaveStore((s) => s.resetDraft);
  const createListing = useEcoSaveStore((s) => s.createListing);

  const [step, setStep] = useState<number>(1);
  const [stepError, setStepError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<string>('');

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
              quality: 0.8,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.8,
            });

      if (result.canceled || !result.assets[0]) return;

      const localUri = result.assets[0].uri;
      setValue('imageUrl', localUri);
      setUploadingPhoto(true);

      const uploaded = await ecosaveApi.uploadImageToCloudinary(
        localUri,
        'listings'
      );
      setUploadingPhoto(false);

      if (uploaded) {
        setValue('imageUrl', uploaded.url);
        updateDraft({ imageUrl: uploaded.url });
        setUploadNotice('Đã tải ảnh lên Cloudinary thành công!');
      } else {
        setUploadNotice(
          'Chưa kết nối được server — đang dùng tạm ảnh cục bộ trên thiết bị.'
        );
      }
    } catch {
      setUploadingPhoto(false);
      setUploadNotice('Không thể mở trình chọn ảnh. Bạn có thể chọn ảnh mẫu bên dưới.');
    }
  };

  const { control, getValues, setValue, reset } =
    useForm<CreateListingDraft>({
      defaultValues: draft,
    });

  const watched = useWatch({ control });
  const values: CreateListingDraft = { ...draft, ...watched };
  const stepMeta = STEP_LABELS[step] ?? STEP_LABELS[1];

  const syncAndGoNext = () => {
    setStepError('');
    const current = getValues();
    updateDraft(current);

    if (step === 4) {
      const parsed = step4Schema.safeParse({
        title: current.title,
        description: current.description,
      });
      if (!parsed.success) {
        setStepError(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ');
        return;
      }
    }

    if (step === 6 && current.shareType !== 'free') {
      const parsed = step6Schema.safeParse({
        originalPrice: current.originalPrice,
        rescuePrice: current.rescuePrice,
      });
      if (!parsed.success) {
        setStepError(parsed.error.issues[0]?.message ?? 'Giá chưa hợp lệ');
        return;
      }
      if (Number(current.rescuePrice) >= Number(current.originalPrice)) {
        setStepError('Giá giải cứu phải thấp hơn giá gốc để tạo ưu đãi.');
        return;
      }
    }

    if (step === 8) {
      const parsed = step8Schema.safeParse({
        pickupAddress: current.pickupAddress,
      });
      if (!parsed.success) {
        setStepError(parsed.error.issues[0]?.message ?? 'Thiếu địa chỉ nhận');
        return;
      }
    }

    setStep((prev) => Math.min(prev + 1, 10));
  };

  const goBackStep = () => {
    setStepError('');
    updateDraft(getValues());
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handlePublish = async () => {
    setSubmitting(true);
    const current = getValues();
    updateDraft(current);
    await createListing(current);
    setSubmitting(false);
    setStep(10);
  };

  const handleStartNew = () => {
    resetDraft();
    reset(useEcoSaveStore.getState().draft);
    setStepError('');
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
      <YStack flex={1}>
        {/* Top Bar with D11 & D22 shortcuts */}
        <XStack style={styles.topBar}>
          <YStack flex={1}>
            <AppText variant="subhead" color="text" weight="700" numberOfLines={1}>
              Đăng tin giải cứu
            </AppText>
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              {`${stepMeta.code} • Bước ${step}/10 — ${stepMeta.title}`}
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
          <View style={[styles.progressFill, { width: `${step * 10}%` }]} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 96 },
          ]}
        >
          {/* D01 — Create Listing Landing */}
          {step === 1 ? (
            <YStack gap={14}>
              <View style={styles.heroCard}>
                <View style={styles.heroPill}>
                  <Ionicons name="leaf" size={14} color={colors.white} />
                  <AppText variant="caption" color="white" weight="700" numberOfLines={1}>
                    Cộng đồng EcoSave
                  </AppText>
                </View>
                <AppText variant="h2" color="white" style={styles.heroNumber}>
                  45,280+ bữa ăn
                </AppText>
                <AppText variant="body" color="white" style={styles.heroDesc}>
                  Đã được chia sẻ và giải cứu kịp thời thay vì bị lãng phí. Đăng tin chỉ mất chưa tới 60 giây!
                </AppText>
              </View>

              <View style={styles.card}>
                <AppText variant="subhead" color="text" weight="700">
                  3 Cam kết chia sẻ thực phẩm sạch
                </AppText>
                {[
                  {
                    title: 'Vệ sinh là trên hết',
                    desc: 'Thực phẩm được bảo quản sạch sẽ, đóng gói cẩn thận trước khi giao.',
                  },
                  {
                    title: 'Minh bạch hạn dùng',
                    desc: 'Mô tả rõ tình trạng, ngày chế biến và khuyến nghị sử dụng.',
                  },
                  {
                    title: 'Giữ hẹn chu đáo',
                    desc: 'Xác nhận yêu cầu nhanh và giao đúng khung giờ đã đăng.',
                  },
                ].map((rule) => (
                  <XStack key={rule.title} gap={10} style={styles.ruleRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={colors.primary}
                    />
                    <YStack flex={1} gap={2}>
                      <AppText variant="body" color="text" weight="700">
                        {rule.title}
                      </AppText>
                      <AppText variant="caption" color="textMuted">
                        {rule.desc}
                      </AppText>
                    </YStack>
                  </XStack>
                ))}
              </View>
            </YStack>
          ) : null}

          {/* D02 — Choose Share Type */}
          {step === 2 ? (
            <YStack gap={12}>
              <AppText variant="subhead" color="text" weight="700">
                Bạn muốn chia sẻ theo hình thức nào?
              </AppText>
              {(
                [
                  {
                    key: 'free',
                    title: 'Cho tặng thực phẩm miễn phí (0đ)',
                    desc: 'Chia sẻ đồ dư sạch sẽ tới hàng xóm, sinh viên & cộng đồng quanh bạn.',
                    badge: '+50 EcoPoints',
                    icon: 'gift-outline',
                  },
                  {
                    key: 'discount',
                    title: 'Bán giải cứu giảm 50% – 70%',
                    desc: 'Phù hợp tiệm bánh, quán ăn thanh lý suất ngon cuối ngày.',
                    badge: 'Thu hồi vốn nhanh',
                    icon: 'flash-outline',
                  },
                  {
                    key: 'surprise_bag',
                    title: 'Túi Mù bất ngờ (Surprise Bag)',
                    desc: 'Gom nhiều món dư trong ngày thành túi bất ngờ giá hời.',
                    badge: 'Được yêu thích',
                    icon: 'bag-handle-outline',
                  },
                ] as {
                  key: ListingShareType;
                  title: string;
                  desc: string;
                  badge: string;
                  icon: keyof typeof Ionicons.glyphMap;
                }[]
              ).map((option) => {
                const active = values.shareType === option.key;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => setValue('shareType', option.key)}
                    style={[styles.choiceCard, active && styles.choiceCardActive]}
                    accessibilityRole="button"
                  >
                    <View
                      style={[
                        styles.choiceIconBox,
                        active && styles.choiceIconBoxActive,
                      ]}
                    >
                      <Ionicons
                        name={option.icon}
                        size={22}
                        color={active ? colors.white : colors.primaryDark}
                      />
                    </View>
                    <YStack flex={1} gap={4}>
                      <XStack style={styles.spaceBetween}>
                        <AppText
                          variant="body"
                          color="text"
                          weight="700"
                          style={styles.flex1}
                        >
                          {option.title}
                        </AppText>
                      </XStack>
                      <AppText variant="caption" color="textMuted">
                        {option.desc}
                      </AppText>
                      <View style={styles.inlineBadge}>
                        <AppText
                          variant="caption"
                          color="primaryDark"
                          weight="700"
                          numberOfLines={1}
                        >
                          {option.badge}
                        </AppText>
                      </View>
                    </YStack>
                  </Pressable>
                );
              })}
            </YStack>
          ) : null}

          {/* D03 — Upload Photo */}
          {step === 3 ? (
            <YStack gap={14}>
              <AppText variant="subhead" color="text" weight="700">
                Chọn hình ảnh thực tế của món ăn
              </AppText>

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
                  onPress={() => handlePickAndUpload('library')}
                  style={styles.flex1}
                />
                <Button
                  label="Chụp ảnh"
                  variant="outline"
                  disabled={uploadingPhoto}
                  onPress={() => handlePickAndUpload('camera')}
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

              <AppText variant="caption" color="textMuted">
                Hoặc chọn nhanh ảnh mẫu (dùng khi test Emulator không có ảnh):
              </AppText>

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
            </YStack>
          ) : null}

          {/* D04 — Name & Description */}
          {step === 4 ? (
            <YStack gap={14}>
              <AppText variant="subhead" color="text" weight="700">
                Thông tin món ăn cần giải cứu
              </AppText>

              <Controller
                control={control}
                name="title"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Tên món / Combo *"
                    value={value}
                    onChangeText={onChange}
                    placeholder="VD: Hộp 4 bánh Croissant bơ Pháp nướng sáng nay"
                  />
                )}
              />

              <Controller
                control={control}
                name="description"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Mô tả chi tiết & hạn dùng *"
                    value={value}
                    onChangeText={onChange}
                    placeholder="Nêu rõ thành phần, độ tươi, khuyến nghị dùng trong ngày..."
                    multiline
                  />
                )}
              />

              <YStack gap={8}>
                <AppText variant="caption" color="text" weight="700">
                  Nhãn tình trạng
                </AppText>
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
            </YStack>
          ) : null}

          {/* D05 — Quantity */}
          {step === 5 ? (
            <YStack gap={14}>
              <AppText variant="subhead" color="text" weight="700">
                Số lượng suất có thể chia sẻ
              </AppText>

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
                    suất / túi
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

              <View style={styles.impactNotice}>
                <Ionicons name="leaf" size={20} color={colors.primary} />
                <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                  {`Ước tính giảm ${(values.quantity * 1.3).toFixed(1)} kg CO₂e khi toàn bộ suất được giải cứu!`}
                </AppText>
              </View>
            </YStack>
          ) : null}

          {/* D06 — Pricing */}
          {step === 6 ? (
            <YStack gap={14}>
              <AppText variant="subhead" color="text" weight="700">
                Thiết lập giá giải cứu
              </AppText>

              {values.shareType === 'free' ? (
                <View style={styles.freeConfirmCard}>
                  <Ionicons name="gift" size={32} color={colors.info} />
                  <AppText variant="subhead" color="info" weight="700">
                    Chia sẻ hoàn toàn miễn phí (0đ)
                  </AppText>
                  <AppText variant="caption" color="textMuted" align="center">
                    Bạn sẽ nhận ngay +50 EcoPoints và huy hiệu cộng đồng sau khi bàn giao thành công.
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
                        label="Giá giải cứu cuối ngày (VNĐ)"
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
                        ? `Mức giảm hấp dẫn: -${discountPct}% (${formatVnd(rescueNum)} so với ${formatVnd(origNum)})`
                        : 'Nhập giá giải cứu nhỏ hơn giá gốc (khuyến nghị giảm 50%–70%).'}
                    </AppText>
                  </View>
                </YStack>
              )}
            </YStack>
          ) : null}

          {/* D07 — Pickup Time Window */}
          {step === 7 ? (
            <YStack gap={14}>
              <AppText variant="subhead" color="text" weight="700">
                Chọn khung giờ nhận đồ hôm nay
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
            </YStack>
          ) : null}

          {/* D08 — Pickup Address & Notes */}
          {step === 8 ? (
            <YStack gap={14}>
              <AppText variant="subhead" color="text" weight="700">
                Địa điểm nhận & hướng dẫn lấy hàng
              </AppText>

              <Controller
                control={control}
                name="pickupAddress"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Địa chỉ điểm nhận *"
                    value={value}
                    onChangeText={onChange}
                    placeholder="Số nhà, đường, phường/quận..."
                  />
                )}
              />

              <Controller
                control={control}
                name="pickupNotes"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Lưu ý cho người nhận"
                    value={value}
                    onChangeText={onChange}
                    placeholder="VD: Nhận tại quầy lễ tân, mang theo túi vải..."
                    multiline
                  />
                )}
              />
            </YStack>
          ) : null}

          {/* D09 — Preview Listing */}
          {step === 9 ? (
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

                  <AppText variant="subhead" color="text" weight="700">
                    {values.title || 'Thực phẩm cứu trợ EcoSave'}
                  </AppText>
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
                    {`Khung giờ: ${values.pickupSlot} • ${values.pickupAddress}`}
                  </AppText>
                </YStack>
              </View>
            </YStack>
          ) : null}

          {/* D10 — Publish Success */}
          {step === 10 ? (
            <YStack gap={16} style={styles.successWrap}>
              <View style={styles.successIconCircle}>
                <Ionicons name="checkmark-circle" size={64} color={colors.primary} />
              </View>
              <AppText variant="h2" color="text" align="center" style={styles.successTitle}>
                Đăng bài thành công!
              </AppText>
              <AppText variant="body" color="textMuted" align="center">
                Tin chia sẻ của bạn đã hiển thị trên bản đồ cứu trợ EcoSave. Sẵn sàng đón người nhận qua mã QR!
              </AppText>

              <YStack gap={10} style={styles.fullWidth}>
                <Button
                  label="Quản lý Tin đăng của tôi (D11)"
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

        {/* Bottom Wizard Navigation Bar */}
        {step < 10 ? (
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
              label={
                step === 1
                  ? 'Bắt đầu đăng tin'
                  : step === 9
                    ? 'Đăng bài ngay'
                    : 'Tiếp tục'
              }
              loading={submitting}
              onPress={step === 9 ? handlePublish : syncAndGoNext}
              style={styles.nextBtn}
            />
          </View>
        ) : null}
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
  heroCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: 20,
    gap: 8,
  },
  heroPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  heroNumber: {
    fontSize: 30,
    lineHeight: 36,
  },
  heroDesc: {
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.92,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 12,
  },
  ruleRow: {
    alignItems: 'flex-start',
  },
  choiceCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
  },
  choiceCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  choiceIconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceIconBoxActive: {
    backgroundColor: colors.primary,
  },
  spaceBetween: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flex1: {
    flex: 1,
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
    height: 200,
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
    padding: 20,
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
    padding: 12,
  },
  freeConfirmCard: {
    backgroundColor: colors.infoSoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 20,
    alignItems: 'center',
    gap: 8,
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
