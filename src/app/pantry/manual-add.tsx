import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import {
  resolveFoodIcon,
  suggestFoodIconKey,
  type FoodIconKey,
} from '@/constants/foodIcons';
import { colors } from '@/core/theme/colors';
import { API_BASE_URL } from '@/services/api/client';
import { AppText, Button, FoodIconPicker, Input } from '@/shared/components';
import { usePantryStore, type PantryZone } from '@/stores/usePantryStore';

const ZONES: { key: PantryZone; label: string }[] = [
  { key: 'fridge', label: 'Ngăn mát' },
  { key: 'freezer', label: 'Ngăn đông' },
  { key: 'pantry', label: 'Tủ đồ khô' },
];

export default function ManualAddScreen() {
  const router = useRouter();
  const addItem = usePantryStore((state) => state.addItem);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<FoodIconKey>('other');
  const [manualIconPicked, setManualIconPicked] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [zone, setZone] = useState<PantryZone>('fridge');
  const [expiryDays, setExpiryDays] = useState('5');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    if (!manualIconPicked) {
      setIcon(suggestFoodIconKey(nextName));
    }
  };

  const handleSave = async () => {
    setErrorMsg('');
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Vui lòng nhập tên thực phẩm.');
      return;
    }

    const iconOption = resolveFoodIcon(icon, undefined, trimmedName);
    setSaving(true);
    try {
      await addItem({
        name: trimmedName,
        category: iconOption.defaultCategory,
        icon: iconOption.key,
        zone,
        quantity: Number(quantity) > 0 ? Number(quantity) : 1,
        unit: unit.trim() || 'phần',
        expiryDays: Math.max(0, Math.round(Number(expiryDays) || 0)),
        freshnessPercent: 100,
        iconName: iconOption.ionicon,
      });
      router.back();
    } catch (error) {
      console.error('[ManualAdd] save failed:', error);
      const detail =
        error instanceof Error ? error.message : 'Lỗi không xác định';
      setErrorMsg(`Không thể lưu lên máy chủ (${API_BASE_URL}): ${detail}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <YStack flex={1} p={16} gap={12}>
          <XStack gap={12} style={{ alignItems: 'center' }}>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="arrow-back" size={24} color="#111c2d" />
            </Pressable>
            <AppText variant="h2" color="#111c2d">
              Thêm thực phẩm thủ công
            </AppText>
          </XStack>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <YStack gap={12} style={{ paddingBottom: 24 }}>
              <Input
                label="Tên thực phẩm"
                value={name}
                onChangeText={handleNameChange}
                placeholder="VD: Cá hồi, Ức gà, Trứng gà, Cà rốt..."
              />

              <FoodIconPicker
                label="Biểu tượng thực phẩm (tự gợi ý theo tên)"
                value={icon}
                onChange={(nextKey) => {
                  setManualIconPicked(true);
                  setIcon(nextKey);
                }}
              />

              <XStack gap={12}>
                <YStack flex={1}>
                  <Input
                    label="Số lượng"
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="numeric"
                    placeholder="1"
                  />
                </YStack>
                <YStack flex={1}>
                  <Input
                    label="Đơn vị"
                    value={unit}
                    onChangeText={setUnit}
                    placeholder="kg, g, hộp..."
                  />
                </YStack>
              </XStack>

              <AppText variant="caption" color="#111c2d">
                Ngăn lưu trữ
              </AppText>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 44 }}
              >
                <XStack gap={8} style={{ alignItems: 'center' }}>
                  {ZONES.map((z) => {
                    const active = zone === z.key;
                    return (
                      <Pressable
                        key={z.key}
                        onPress={() => setZone(z.key)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 8,
                          borderRadius: 20,
                          backgroundColor: active ? '#006c49' : '#ffffff',
                          borderWidth: 1,
                          borderColor: active ? '#006c49' : '#bbcabf',
                        }}
                      >
                        <AppText
                          variant="caption"
                          color={active ? '#ffffff' : '#111c2d'}
                          weight="600"
                        >
                          {z.label}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </XStack>
              </ScrollView>

              <Input
                label="Số ngày hết hạn (từ hôm nay)"
                value={expiryDays}
                onChangeText={setExpiryDays}
                keyboardType="numeric"
                placeholder="5"
              />

              {errorMsg ? (
                <View
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    backgroundColor: colors.errorSoft,
                    borderWidth: 1,
                    borderColor: colors.error,
                  }}
                >
                  <AppText variant="caption" color="error">
                    {errorMsg}
                  </AppText>
                </View>
              ) : null}

              <Button
                label="Lưu vào tủ lạnh"
                loading={saving}
                onPress={() => {
                  void handleSave();
                }}
              />
            </YStack>
          </ScrollView>
        </YStack>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
