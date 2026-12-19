import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Button, Input } from '@/shared/components';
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
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [zone, setZone] = useState<PantryZone>('fridge');
  const [expiryDays, setExpiryDays] = useState('5');

  const handleSave = () => {
    addItem({
      name: name.trim() || 'Thực phẩm mới',
      category: 'Nhập thủ công',
      zone,
      quantity: Number(quantity) || 1,
      unit: unit.trim() || 'phần',
      expiryDays: Number(expiryDays) || 5,
      freshnessPercent: 100,
      iconName: 'nutrition-outline',
    });
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={12} style={{ alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="h2" color="#111c2d">
            Thêm thực phẩm thủ công
          </AppText>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={12} style={{ paddingBottom: 24 }}>
            <Input
              label="Tên thực phẩm"
              value={name}
              onChangeText={setName}
              placeholder="VD: Thịt bò, Cà rốt, Sữa chua..."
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

            <Button label="Lưu vào tủ lạnh" onPress={handleSave} />
          </YStack>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}
