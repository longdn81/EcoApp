import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import {
  resolveFoodIcon,
  suggestFoodIconKey,
  type FoodIconKey,
} from '@/constants/foodIcons';
import { colors } from '@/core/theme/colors';
import { AppText, Button, Card, FoodIconPicker, Input } from '@/shared/components';
import { usePantryStore, type ScannedPantryDraft } from '@/stores/usePantryStore';

const ZONE_TEXT = {
  fridge: 'Ngăn mát',
  freezer: 'Ngăn đông',
  pantry: 'Tủ khô',
} as const;

export default function ReviewScreen() {
  const router = useRouter();
  const pendingScannedItems = usePantryStore((s) => s.pendingScannedItems);
  const clearPendingScannedItems = usePantryStore((s) => s.clearPendingScannedItems);
  const addBatchItems = usePantryStore((s) => s.addBatchItems);

  const [items, setItems] = useState<ScannedPantryDraft[]>(pendingScannedItems);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCount = items.filter((i) => i.selected).length;

  const updateDraft = (tempId: string, patch: Partial<ScannedPantryDraft>) => {
    setItems((prev) =>
      prev.map((it) => (it.tempId === tempId ? { ...it, ...patch } : it))
    );
  };

  const handleSaveAll = async () => {
    setErrorMsg('');
    const chosen = items.filter((it) => it.selected && it.name.trim().length > 0);
    if (chosen.length === 0) {
      setErrorMsg('Hãy chọn ít nhất 1 món thực phẩm có tên hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      await addBatchItems(
        chosen.map((it) => {
          const iconOpt = resolveFoodIcon(it.icon, it.iconName, it.name);
          return {
            name: it.name.trim(),
            category: it.category || iconOpt.defaultCategory,
            icon: iconOpt.key,
            iconName: iconOpt.ionicon,
            zone: it.zone,
            quantity: Number(it.quantity) > 0 ? Number(it.quantity) : 1,
            unit: it.unit.trim() || 'phần',
            expiryDays: Math.max(0, Math.round(Number(it.expiryDays) || 0)),
            freshnessPercent: 100,
          };
        })
      );
      clearPendingScannedItems();
      router.replace('/(tabs)' as Href);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? `Không thể lưu lên MongoDB: ${error.message}`
          : 'Không thể lưu danh sách vào máy chủ.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
        <YStack
          flex={1}
          p={16}
          gap={14}
          style={{ justifyContent: 'center', alignItems: 'center' }}
        >
          <Ionicons name="scan-outline" size={56} color="#006c49" />
          <AppText variant="subhead" color="#111c2d" align="center">
            Chưa có dữ liệu quét mới
          </AppText>
          <AppText variant="caption" color="#6c7a71" align="center">
            Hãy chụp ảnh AI, quét hóa đơn hoặc tra cứu mã vạch để xem kết quả tại đây.
          </AppText>
          <XStack gap={10}>
            <Button
              label="Quét AI"
              onPress={() => router.replace('/pantry/scan' as Href)}
            />
            <Button
              label="Nhập tay"
              variant="outline"
              onPress={() => router.replace('/pantry/manual-add' as Href)}
            />
          </XStack>
        </YStack>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <YStack flex={1} p={16} gap={12}>
          <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="arrow-back" size={24} color="#111c2d" />
            </Pressable>
            <AppText variant="subhead" color="#111c2d">
              Xác nhận kết quả quét
            </AppText>
            <AppText variant="caption" color="#006c49" weight="700">
              {`${selectedCount} món`}
            </AppText>
          </XStack>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <YStack gap={12} style={{ paddingBottom: 24 }}>
              {items.map((item) => {
                const iconOpt = resolveFoodIcon(item.icon, item.iconName, item.name);
                return (
                  <Card key={item.tempId}>
                    <YStack gap={10}>
                      <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Pressable
                          onPress={() =>
                            updateDraft(item.tempId, { selected: !item.selected })
                          }
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                        >
                          <Ionicons
                            name={item.selected ? 'checkbox' : 'square-outline'}
                            size={24}
                            color={item.selected ? '#006c49' : '#6c7a71'}
                          />
                          <Text style={{ fontSize: 22 }}>{iconOpt.emoji}</Text>
                          <AppText variant="caption" color="#006c49" weight="700">
                            {`${item.sourceLabel ?? 'AI'} • ${ZONE_TEXT[item.zone]}`}
                          </AppText>
                        </Pressable>
                      </XStack>

                      <Input
                        label="Tên thực phẩm"
                        value={item.name}
                        onChangeText={(nextName) => {
                          const suggested: FoodIconKey = suggestFoodIconKey(nextName);
                          updateDraft(item.tempId, {
                            name: nextName,
                            ...(suggested !== 'other'
                              ? {
                                  icon: suggested,
                                  iconName: resolveFoodIcon(suggested).ionicon,
                                }
                              : {}),
                          });
                        }}
                      />

                      <FoodIconPicker
                        compact
                        label="Biểu tượng"
                        value={iconOpt.key}
                        onChange={(nextKey) => {
                          const nextOpt = resolveFoodIcon(nextKey);
                          updateDraft(item.tempId, {
                            icon: nextOpt.key,
                            iconName: nextOpt.ionicon,
                            category: nextOpt.defaultCategory,
                          });
                        }}
                      />

                      <XStack gap={8}>
                        <YStack flex={1}>
                          <Input
                            label="SL"
                            value={String(item.quantity)}
                            onChangeText={(val) =>
                              updateDraft(item.tempId, {
                                quantity: Number(val.replace(',', '.')) || 0,
                              })
                            }
                            keyboardType="numeric"
                          />
                        </YStack>
                        <YStack flex={1}>
                          <Input
                            label="Đơn vị"
                            value={item.unit}
                            onChangeText={(val) =>
                              updateDraft(item.tempId, { unit: val })
                            }
                          />
                        </YStack>
                        <YStack flex={1}>
                          <Input
                            label="HSD (ngày)"
                            value={String(item.expiryDays)}
                            onChangeText={(val) =>
                              updateDraft(item.tempId, {
                                expiryDays: Number(val) || 0,
                              })
                            }
                            keyboardType="numeric"
                          />
                        </YStack>
                      </XStack>
                    </YStack>
                  </Card>
                );
              })}
            </YStack>
          </ScrollView>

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
            label={`Lưu ${selectedCount} món vào tủ lạnh`}
            loading={saving}
            onPress={() => {
              void handleSaveAll();
            }}
          />
        </YStack>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
