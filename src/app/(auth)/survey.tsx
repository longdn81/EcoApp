import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { authRepository } from '@/services/repositories/authRepository';
import { AppText, Button, Card, Icon, Input } from '@/shared/components';
import { useAppStore } from '@/stores/useAppStore';

const profileSchema = z.object({
  nickname: z.string().trim().min(1, 'Vui lòng nhập biệt danh của bạn.'),
  location: z.string().trim().min(1, 'Vui lòng nhập vị trí hiện tại.'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

type GoalOption = {
  id: string;
  label: string;
  description: string;
  icon: string;
};

type DietOption = {
  id: string;
  label: string;
  description: string;
  icon: string;
};

const primaryGoalOptions: GoalOption[] = [
  {
    id: 'savings',
    label: 'Tiết kiệm chi phí',
    description: 'Săn món ngon giảm 50%–70% và bớt nợ mỗi ngày',
    icon: 'cash-multiple',
  },
  {
    id: 'waste',
    label: 'Giảm lãng phí thực phẩm',
    description: 'Quản lý hàng ngày để hạn chế thực phẩm hỏng',
    icon: 'food-off',
  },
  {
    id: 'healthy',
    label: 'Ăn uống lành mạnh',
    description: 'Tận dụng thực phẩm giàu dinh dưỡng và cân bằng',
    icon: 'leaf',
  },
  {
    id: 'rewards',
    label: 'Tích điểm nhận quà',
    description: 'Tích EcoPoints và đổi voucher, quà từ cộng đồng',
    icon: 'gift-outline',
  },
  {
    id: 'community',
    label: 'Chia sẻ và cộng đồng',
    description: 'Tham gia hành động giúp môi trường tốt hơn',
    icon: 'account-group',
  },
];

const dietOptions: DietOption[] = [
  { id: 'omnivore', label: 'Chế độ ăn uống', description: 'Không giới hạn', icon: 'food-steak' },
  { id: 'vegan', label: 'Thuần chay', description: '100% thức vật', icon: 'leaf' },
  { id: 'vegetarian', label: 'Ăn chay', description: 'Không dùng thịt', icon: 'food-variant' },
  { id: 'keto', label: 'Keto / Low Carb', description: 'Ít carb và giàu chất béo', icon: 'food-apple' },
  { id: 'halal', label: 'Halal Certified', description: 'Chế độ ăn theo chuẩn halal', icon: 'shield-check' },
];

const allergyOptions = ['Hải sản & Giáp xác', 'Đậu phộng & Các hạt', 'Sữa bò / Lactose', 'Gluten / Bột mì', 'Không chứa cay', 'Trứng'];

export default function SurveyScreen() {
  'use no memo';
  const router = useRouter();
  const currentUser = useAppStore((s) => s.currentUser);
  const authToken = useAppStore((s) => s.authToken);
  const setAuthSession = useAppStore((s) => s.setAuthSession);
  const [step, setStep] = useState<number>(0);
  const [profileError, setProfileError] = useState<string>('');
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['savings', 'waste']);
  const [selectedDiets, setSelectedDiets] = useState<string[]>(['omnivore']);
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(['Hải sản & Giáp xác']);
  const [familySize] = useState<number>(2);
  const [shoppingFrequency] = useState<string>('2–3 lần/tuần');
  const [selectedHousehold, setSelectedHousehold] = useState<'solo' | 'couple' | 'small' | 'large'>('couple');
  const [selectedCookingPattern, setSelectedCookingPattern] = useState<'daily' | 'occasional' | 'rare' | 'prep'>('daily');
  const [selectedPickupSlot, setSelectedPickupSlot] = useState<'lunch' | 'evening' | 'any'>('evening');

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      nickname: currentUser?.name || '',
      location: currentUser?.address || '',
    },
  });

  const progressPercent = useMemo(() => ((step + 1) / 5) * 100, [step]);

  const toggleGoal = (id: string) => {
    setSelectedGoals((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const toggleDiet = (id: string) => {
    setSelectedDiets((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const toggleAllergy = (item: string) => {
    setSelectedAllergies((current) =>
      current.includes(item) ? current.filter((option) => option !== item) : [...current, item],
    );
  };

  const goNext = () => {
    if (step < 4) {
      setStep((current) => current + 1);
      return;
    }

    router.replace('/(tabs)' as Parameters<typeof router.replace>[0]);
  };

  const goBack = () => {
    if (step === 0) {
      router.back();
      return;
    }

    setStep((current) => Math.max(current - 1, 0));
  };

  const handleProfileSubmit = async (values: ProfileFormValues) => {
    setProfileError('');
    if (authToken) {
      try {
        const res = await authRepository.updateProfile({
          name: values.nickname,
          address: values.location,
        });
        setAuthSession(authToken, res.user);
      } catch (error) {
        console.error('[Survey] updateProfile failed:', error);
        setProfileError(
          error instanceof Error
            ? error.message
            : 'Không thể lưu hồ sơ lên máy chủ.'
        );
        return;
      }
    }
    setStep(4);
  };

  const finalSummary = useMemo(() => {
    const goalLabels = selectedGoals
      .map((goalId) => primaryGoalOptions.find((goal) => goal.id === goalId)?.label)
      .filter(Boolean)
      .slice(0, 3);

    return {
      goals: goalLabels.length > 0 ? goalLabels : ['Tiết kiệm chi phí'],
      diet: selectedDiets.length > 0 ? selectedDiets.map((diet) => dietOptions.find((option) => option.id === diet)?.label).filter(Boolean) : ['Chế độ ăn uống'],
      family: `${familySize} người`,
      shopping: shoppingFrequency,
    };
  }, [familySize, selectedDiets, selectedGoals, shoppingFrequency]);

  const renderHeader = () => {
    const isHouseholdStep = step === 2;
    const showSkip = step === 0 || step === 1 || step === 2 || step === 3;

    return (
      <View style={styles.headerRow}>
        <Pressable style={styles.headerAction} onPress={goBack}>
          <Icon name="arrow-left" family="material-community" size={20} color={colors.text} />
        </Pressable>

        <View style={styles.progressWrap}>
          <View style={styles.headerTextRow}>
            <AppText variant="caption" color="textMuted" style={styles.progressLabel}>
              {isHouseholdStep ? 'Bước 3/4' : step === 4 ? 'Hoàn tất' : `Bước ${step + 1}/5`}
            </AppText>
            {isHouseholdStep ? (
              <AppText variant="caption" color="textMuted" style={styles.progressMetaText}>
                Khung Giờ Nhận Hàng
              </AppText>
            ) : null}
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${isHouseholdStep ? 75 : progressPercent}%`,
                },
              ]}
            />
          </View>
        </View>

        {showSkip ? (
          <Pressable onPress={() => router.replace('/(tabs)' as Parameters<typeof router.replace>[0])}>
            <AppText variant="body" color="textMuted" style={styles.skipText}>
              Bỏ qua
            </AppText>
          </Pressable>
        ) : (
          <View style={{ width: 56 }} />
        )}
      </View>
    );
  };

  const renderStepZero = () => (
    <View style={styles.stepContent}>
      <AppText variant="h2" color="text" style={styles.stepTitle}>
        Mục tiêu chính của bạn khi dùng EcoSave là gì?
      </AppText>
      <AppText variant="body" color="textMuted" style={styles.stepDescription}>
        Chọn các mục tiêu bạn quan tâm nhất để EcoSave tối ưu hóa trải nghiệm.
      </AppText>

      <View style={styles.optionList}>
        {primaryGoalOptions.map((option) => {
          const selected = selectedGoals.includes(option.id);

          return (
            <Pressable
              key={option.id}
              onPress={() => toggleGoal(option.id)}
              style={[styles.goalCard, selected && styles.goalCardSelected]}
            >
              <View style={styles.goalIconWrap}>
                <Icon
                  name={option.icon as any}
                  family="material-community"
                  size={20}
                  color={selected ? colors.white : colors.text}
                />
              </View>

              <View style={styles.goalTextWrap}>
                <AppText variant="subhead" color="text" style={styles.goalTitle}>
                  {option.label}
                </AppText>
                <AppText variant="caption" color="textMuted" style={styles.goalDesc}>
                  {option.description}
                </AppText>
              </View>

              <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
                {selected ? <Icon name="check" family="material-community" size={14} color={colors.white} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderStepOne = () => (
    <View style={styles.stepContent}>
      <AppText variant="h2" color="text" style={styles.stepTitle}>
        Bạn có chế độ ăn đặc biệt hoặc dị ứng nào không?
      </AppText>
      <AppText variant="body" color="textMuted" style={styles.stepDescription}>
        Chọn các nhu cầu dinh dưỡng phù hợp để EcoSave đề xuất thực phẩm tốt cho bạn.
      </AppText>

      <View style={styles.chipGrid}>
        {dietOptions.map((option) => {
          const selected = selectedDiets.includes(option.id);

          return (
            <Pressable
              key={option.id}
              onPress={() => toggleDiet(option.id)}
              style={[styles.dietChoice, selected && styles.dietChoiceSelected]}
            >
              <View style={styles.foodIcon}>
                <Icon name={option.icon as any} family="material-community" size={18} color={selected ? colors.primary : colors.textMuted} />
              </View>
              <View style={styles.dietTextWrap}>
                <AppText variant="subhead" color="text" style={styles.dietTitle}>
                  {option.label}
                </AppText>
                <AppText variant="caption" color="textMuted" style={styles.dietDescription}>
                  {option.description}
                </AppText>
              </View>
              {selected ? <View style={styles.checkDot} /> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.allergyWrap}>
        <AppText variant="body" color="textMuted" style={styles.sectionLabel}>
          Bạn đang mắc các vấn đề nào?
        </AppText>
        <View style={styles.pillWrap}>
          {allergyOptions.map((item) => {
            const active = selectedAllergies.includes(item);
            return (
              <Pressable
                key={item}
                onPress={() => toggleAllergy(item)}
                style={[styles.pill, active && styles.pillSelected]}
              >
                <AppText variant="body" color={active ? 'primary' : 'textMuted'} style={styles.pillText}>
                  {item}
                </AppText>
                {active ? <Icon name="check" family="material-community" size={14} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );

  const householdOptions = [
    {
      id: 'solo',
      label: 'Độc thân',
      subLabel: '1 người',
      icon: 'account',
      iconFamily: 'material-community' as const,
    },
    {
      id: 'couple',
      label: 'Cặp đôi',
      subLabel: '2 người',
      icon: 'account-multiple',
      iconFamily: 'material-community' as const,
      badge: 'Phù hợp túi mù mini',
      active: true,
    },
    {
      id: 'small',
      label: 'Gia đình nhỏ',
      subLabel: '3 - 4 người',
      icon: 'home-outline',
      iconFamily: 'material-community' as const,
    },
    {
      id: 'large',
      label: 'Đại gia đình',
      subLabel: '5+ người',
      icon: 'account-group-outline',
      iconFamily: 'material-community' as const,
    },
  ];

  const cookingOptions = [
    {
      id: 'daily',
      title: 'Nấu hầu như mỗi ngày',
      subtitle: '5 - 7 ngày / tuần',
      icon: 'silverware-fork-knife',
      accent: '#D9F6E9',
      iconColor: colors.primary,
    },
    {
      id: 'occasional',
      title: 'Thỉnh thoảng',
      subtitle: '2 - 4 ngày / tuần',
      icon: 'bowl-mix',
      accent: '#F3F6F5',
      iconColor: '#4B5563',
    },
    {
      id: 'rare',
      title: 'Hiếm khi nấu',
      subtitle: 'Chủ yếu ăn ngoài & đặt món tiện lợi',
      icon: 'package-variant',
      accent: '#F3F6F5',
      iconColor: '#4B5563',
    },
    {
      id: 'prep',
      title: 'Meal Prep cuối tuần',
      subtitle: 'Chuẩn bị sẵn khẩu phần cho cả tuần',
      icon: 'food',
      accent: '#F3F6F5',
      iconColor: '#4B5563',
    },
  ];

  const pickupWindowOptions = [
    { id: 'lunch', label: 'Trưa (11:30 – 13:30)', icon: 'sun', iconFamily: 'material-community' as const },
    { id: 'evening', label: 'Chiều tối (17:30 – 20:30)', icon: 'moon-waning-crescent', iconFamily: 'material-community' as const },
    { id: 'any', label: 'Bất kỳ lúc nào rảnh', icon: 'star', iconFamily: 'material-community' as const },
  ];

  const GridOptionCard = ({
    item,
    active,
    onPress,
  }: {
    item: (typeof householdOptions)[number];
    active: boolean;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.gridCard,
        active && styles.gridCardActive,
      ]}
    >
      {item.badge ? <View style={styles.gridBadge}>{item.badge}</View> : null}

      <View style={[styles.iconTile, active && styles.iconTileActive]}>
        <Icon
          name={item.icon as any}
          family={item.iconFamily}
          size={28}
          color={active ? colors.primary : '#5B6475'}
        />
      </View>

      <AppText variant="subhead" color="text" style={styles.gridTitle}>
        {item.label}
      </AppText>
      <AppText variant="caption" color="textMuted" style={styles.gridSubtitle}>
        {item.subLabel}
      </AppText>
    </Pressable>
  );

  const RadioOptionCard = ({
    item,
    active,
    onPress,
  }: {
    item: (typeof cookingOptions)[number];
    active: boolean;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.radioCard,
        active && styles.radioCardActive,
      ]}
    >
      <View style={[styles.radioIconWrap, { backgroundColor: active ? '#D9F6E9' : '#F3F6F5' }]}>
        <Icon
          name={item.icon as any}
          family="material-community"
          size={22}
          color={active ? colors.primary : '#4B5563'}
        />
      </View>

      <View style={styles.radioTextWrap}>
        <AppText variant="subhead" color="text" style={styles.radioTitle}>
          {item.title}
        </AppText>
        <AppText variant="caption" color="textMuted" style={styles.radioSubtitle}>
          {item.subtitle}
        </AppText>
      </View>

      <View style={[styles.radioCheck, active && styles.radioCheckActive]}>
        {active ? <Icon name="check" family="material-community" size={14} color={colors.white} /> : null}
      </View>
    </Pressable>
  );

  const TimePill = ({
    item,
    active,
    onPress,
  }: {
    item: (typeof pickupWindowOptions)[number];
    active: boolean;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.timePill,
        active && styles.timePillActive,
      ]}
    >
      <View style={styles.timePillIconWrap}>
        <Icon name={item.icon as any} family={item.iconFamily} size={14} color={active ? colors.primary : '#4B5563'} />
      </View>
      <AppText variant="body" color={active ? 'primary' : 'text'} style={styles.timePillText}>
        {item.label}
      </AppText>
      {active ? <Icon name="check" family="material-community" size={14} color={colors.primary} /> : null}
    </Pressable>
  );

  const renderStepTwo = () => (
    <View style={styles.stepContent}>
      <View style={styles.introCard}>
        <View style={styles.introIconWrap}>
          <Icon name="fridge" family="material-community" size={26} color={colors.primary} />
        </View>
        <AppText variant="body" color="textMuted" style={styles.introText}>
          EcoSave sẽ tối ưu hoá khẩu phần và kho đồ theo thói quen của bạn.
        </AppText>
      </View>

      <View style={styles.sectionBlock}>
        <AppText variant="h2" color="text" style={styles.stepTitle}>
          Gia đình & Thói quen ăn uống
        </AppText>
        <AppText variant="body" color="textMuted" style={styles.stepDescription}>
          Dữ liệu này giúp AI dự đoán khung giờ nhận hàng phù hợp với lối sống của bạn.
        </AppText>
      </View>

      <View style={styles.sectionHeaderRow}>
        <AppText variant="subhead" color="text" style={styles.sectionTitle}>
          Quy mô số người trong nhà
        </AppText>
        <AppText variant="caption" color="textMuted" style={styles.sectionBadge}>
          Đặc tính
        </AppText>
      </View>

      <View style={styles.gridWrap}>
        {householdOptions.map((item) => (
          <GridOptionCard
            key={item.id}
            item={item}
            active={selectedHousehold === item.id}
            onPress={() => setSelectedHousehold(item.id as typeof selectedHousehold)}
          />
        ))}
      </View>

      <View style={styles.sectionDivider} />

      <View style={styles.sectionBlockSimple}>
        <AppText variant="subhead" color="text" style={styles.sectionTitle}>
          Tần suất bạn tự nấu ăn tại nhà
        </AppText>

        <View style={styles.radioList}>
          {cookingOptions.map((item) => (
            <RadioOptionCard
              key={item.id}
              item={item}
              active={selectedCookingPattern === item.id}
              onPress={() => setSelectedCookingPattern(item.id as typeof selectedCookingPattern)}
            />
          ))}
        </View>
      </View>

      <View style={styles.sectionBlockSimple}>
        <AppText variant="subhead" color="text" style={styles.sectionTitle}>
          Thời gian lấy đồ ăn giải cứu
        </AppText>

        <View style={styles.timePillRow}>
          {pickupWindowOptions.map((item) => (
            <TimePill
              key={item.id}
              item={item}
              active={selectedPickupSlot === item.id}
              onPress={() => setSelectedPickupSlot(item.id as typeof selectedPickupSlot)}
            />
          ))}
        </View>
      </View>

      <View style={styles.alertBanner}>
        <View style={styles.alertIconWrap}>
          <Icon name="lightbulb-on-outline" family="material-community" size={16} color={colors.primary} />
        </View>
        <AppText variant="caption" color="text" style={styles.alertText}>
          Tự động kích hoạt AI Pantry Alert - Ước tính tiết kiệm khoảng 420.000đ/tháng.
        </AppText>
      </View>
    </View>
  );

  const renderStepThree = () => (
    <View style={styles.stepContent}>
      <AppText variant="h2" color="text" style={styles.stepTitle}>
        Hoàn tất hồ sơ cá nhân
      </AppText>
      <AppText variant="body" color="textMuted" style={styles.stepDescription}>
        Tạo hồ sơ của bạn và giúp EcoSave gợi ý chính xác hơn.
      </AppText>

      <View style={styles.avatarSection}>
        <View style={styles.avatarCircle}>
          <Icon name="account" family="material-community" size={54} color={colors.primary} />
        </View>
        <Pressable style={styles.cameraButton}>
          <Icon name="camera" family="material-community" size={18} color={colors.white} />
        </Pressable>
      </View>

      <Controller
        control={control}
        name="nickname"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Biệt danh / Nickname"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder="Nhập tên của bạn"
            leftIcon={<Icon name="account-edit" family="material-community" size={18} color={colors.primary} />}
            error={errors.nickname?.message}
            containerStyle={styles.inputStyle}
          />
        )}
      />

      <Controller
        control={control}
        name="location"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Vị trí hiện tại"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder="Nhập vị trí của bạn"
            leftIcon={<Icon name="map-marker-radius" family="material-community" size={18} color={colors.primary} />}
            rightIcon={<Icon name="crosshairs-gps" family="material-community" size={18} color={colors.textMuted} />}
            error={errors.location?.message}
            containerStyle={styles.inputStyle}
          />
        )}
      />
      {profileError ? (
        <AppText variant="caption" color="error">
          {profileError}
        </AppText>
      ) : null}
    </View>
  );

  const renderStepFour = () => (
    <View style={styles.stepContent}>
      <View style={styles.successBadgeWrap}>
        <View style={styles.successBadgeCircle}>
          <Icon name="sprout" family="material-community" size={32} color={colors.white} />
        </View>
      </View>

      <AppText variant="h2" color="text" style={styles.successTitle}>
        Chúc mừng! Bạn đã nhận được 50 EcoPoints khởi nguồn
      </AppText>

      <Card style={styles.summaryCard} elevated={false}>
        <View style={styles.summaryHeaderRow}>
          <Icon name="trophy" family="material-community" size={18} color={colors.primary} />
          <AppText variant="subhead" color="text">
            Quà tặng công dân xanh
          </AppText>
        </View>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryBox}>
            <AppText variant="caption" color="textMuted">
              EcoPoints
            </AppText>
            <AppText variant="subhead" color="text" style={styles.summaryValue}>
              +50 Xu
            </AppText>
          </View>
          <View style={styles.summaryBox}>
            <AppText variant="caption" color="textMuted">
              Voucher
            </AppText>
            <AppText variant="subhead" color="text" style={styles.summaryValue}>
              20.000đ
            </AppText>
          </View>
        </View>

        <View style={styles.finalSummaryList}>
          <AppText variant="body" color="text" style={styles.summaryLine}>
            Mục tiêu: {finalSummary.goals.join(', ')}
          </AppText>
          <AppText variant="body" color="text" style={styles.summaryLine}>
            Dinh dưỡng: {finalSummary.diet.join(', ')}
          </AppText>
          <AppText variant="body" color="text" style={styles.summaryLine}>
            Gia đình: {finalSummary.family}
          </AppText>
          <AppText variant="body" color="text" style={styles.summaryLine}>
            Mua sắm: {finalSummary.shopping}
          </AppText>
        </View>
      </Card>
    </View>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 0:
        return renderStepZero();
      case 1:
        return renderStepOne();
      case 2:
        return renderStepTwo();
      case 3:
        return renderStepThree();
      case 4:
        return renderStepFour();
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.wrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderHeader()}
          {renderCurrentStep()}

          {step < 4 ? (
            <Button
              label={step === 3 ? 'Hoàn tất' : 'Tiếp tục'}
              variant="primary"
              onPress={() => {
                if (step === 3) {
                  void handleSubmit(handleProfileSubmit)();
                  return;
                }

                goNext();
              }}
              style={styles.primaryButton}
              rightIcon={<Icon name="arrow-right" family="material-community" size={18} color={colors.white} />}
            />
          ) : (
            <Button
              label="Bắt đầu khám phá ngay"
              variant="primary"
              onPress={() => router.replace('/(tabs)' as Parameters<typeof router.replace>[0])}
              style={styles.primaryButton}
              rightIcon={<Icon name="rocket-launch-outline" family="material-community" size={18} color={colors.white} />}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F9F6',
  },
  wrapper: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  headerAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  progressWrap: {
    flex: 1,
    gap: 6,
  },
  headerTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  progressLabel: {
    textAlign: 'center',
  },
  progressMetaText: {
    textAlign: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#DDEAE3',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  skipText: {
    fontWeight: '600',
  },
  stepContent: {
    flex: 1,
    gap: 16,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DBF7E7',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  introIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#DFF7EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introText: {
    flex: 1,
    lineHeight: 20,
  },
  sectionBlock: {
    gap: 4,
  },
  sectionBlockSimple: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  sectionTitle: {
    fontWeight: '700',
  },
  sectionBadge: {
    backgroundColor: '#E8F8ED',
    color: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  stepTitle: {
    textAlign: 'left',
    lineHeight: 34,
  },
  stepDescription: {
    textAlign: 'left',
  },
  optionList: {
    gap: spacing.sm,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridCard: {
    width: '48%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    minHeight: 146,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  gridCardActive: {
    backgroundColor: '#E6F4EA',
    borderColor: '#10B981',
  },
  gridBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FDE68A',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#EEF2F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  iconTileActive: {
    backgroundColor: '#DFF7EA',
  },
  gridTitle: {
    textAlign: 'center',
    marginBottom: 4,
  },
  gridSubtitle: {
    textAlign: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  radioList: {
    gap: 12,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  radioCardActive: {
    backgroundColor: '#F0FDF4',
    borderColor: '#C7F0D4',
  },
  radioIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioTextWrap: {
    flex: 1,
    gap: 4,
  },
  radioTitle: {
    fontWeight: '700',
  },
  radioSubtitle: {
    lineHeight: 17,
  },
  radioCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioCheckActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  timePillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#F3F6F5',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  timePillActive: {
    backgroundColor: '#E6F4EA',
    borderColor: '#6ED3A1',
  },
  timePillIconWrap: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePillText: {
    fontWeight: '600',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#DCFAE8',
  },
  alertIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#DFF7EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertText: {
    flex: 1,
    lineHeight: 18,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F9FBFA',
  },
  goalCardSelected: {
    backgroundColor: '#E7F6F0',
    borderColor: '#8FD5BA',
  },
  goalIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#D9F1E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTextWrap: {
    flex: 1,
    gap: 4,
  },
  goalTitle: {
    fontWeight: '700',
  },
  goalDesc: {
    lineHeight: 16,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipGrid: {
    gap: spacing.sm,
  },
  dietChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: '#F5F7F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dietChoiceSelected: {
    backgroundColor: '#E7F6F0',
    borderColor: '#8FD5BA',
  },
  foodIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF3EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietTextWrap: {
    flex: 1,
    gap: 3,
  },
  dietTitle: {
    fontWeight: '700',
  },
  dietDescription: {
    lineHeight: 16,
  },
  checkDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  allergyWrap: {
    gap: spacing.sm,
  },
  sectionLabel: {
    marginBottom: spacing.xs,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: '#F3F7F5',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pillSelected: {
    backgroundColor: '#E8F6EF',
    borderColor: '#9BD3B5',
  },
  pillText: {
    fontWeight: '600',
  },
  familyCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: '#F5FAF8',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
    gap: spacing.lg,
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E5F3EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  familyNumber: {
    minWidth: 40,
    textAlign: 'center',
  },
  familyPickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  familyPick: {
    width: '31%',
    minHeight: 64,
    borderRadius: radius.md,
    backgroundColor: '#EEF4F1',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  familyPickSelected: {
    backgroundColor: '#EAF8F3',
    borderColor: '#8FD5BA',
  },
  frequencyWrap: {
    gap: spacing.sm,
  },
  frequencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: '#F7F9F8',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  frequencyOptionSelected: {
    backgroundColor: '#EAF8F3',
    borderColor: '#9BD3B5',
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#BFCDC5',
  },
  radioSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  frequencyText: {
    flex: 1,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  avatarCircle: {
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: '#E7F5F0',
    borderWidth: 3,
    borderColor: '#87D4B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraButton: {
    position: 'absolute',
    right: '32%',
    bottom: -4,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.white,
  },
  inputStyle: {
    marginBottom: spacing.xs,
  },
  successBadgeWrap: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  successBadgeCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#14B75E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 8,
    borderColor: '#EAF8F3',
  },
  successTitle: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  summaryCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: '#F9FCF9',
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: '#EAF8F3',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  summaryValue: {
    fontWeight: '700',
  },
  finalSummaryList: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  summaryLine: {
    lineHeight: 22,
  },
  primaryButton: {
    width: '100%',
    minHeight: 56,
    marginTop: spacing.lg,
    borderRadius: radius.lg,
  },
});
