import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore, type PantryZone } from '@/stores/usePantryStore';

interface DetectedItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  zone: PantryZone;
  expiryDays: number;
  confidence: number;
  iconName: string;
  selected: boolean;
}

const INITIAL_DETECTED: DetectedItem[] = [
  {
    id: 'det-1',
    name: 'Sữa tươi Vinamilk',
    quantity: 1,
    unit: 'L',
    zone: 'fridge',
    expiryDays: 5,
    confidence: 98,
    iconName: 'cafe-outline',
    selected: true,
  },
  {
    id: 'det-2',
    name: 'Cà chua bi hữu cơ',
    quantity: 500,
    unit: 'g',
    zone: 'fridge',
    expiryDays: 4,
    confidence: 95,
    iconName: 'leaf-outline',
    selected: true,
  },
  {
    id: 'det-3',
    name: 'Ức gà phi lê',
    quantity: 400,
    unit: 'g',
    zone: 'freezer',
    expiryDays: 14,
    confidence: 97,
    iconName: 'restaurant-outline',
    selected: true,
  },
];

export default function ReviewScreen() {
  const router = useRouter();
  const addBatchItems = usePantryStore((state) => state.addBatchItems);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [items, setItems] = useState<DetectedItem[]>(INITIAL_DETECTED);

  useEffect(() => {
    const timer = setTimeout(() => setIsAnalyzing(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  const toggleSelect = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, selected: !it.selected } : it))
    );
  };

  const handleSaveAll = () => {
    const chosen = items.filter((it) => it.selected);
    addBatchItems(
      chosen.map((it) => ({
        name: it.name,
        category: 'AI Scan',
        zone: it.zone,
        quantity: it.quantity,
        unit: it.unit,
        expiryDays: it.expiryDays,
        freshnessPercent: 100,
        iconName: it.iconName,
      }))
    );
    router.replace('/(tabs)' as Href);
  };

  if (isAnalyzing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
        <YStack
          flex={1}
          p={16}
          gap={16}
          style={{ justifyContent: 'center', alignItems: 'center' }}
        >
          <ActivityIndicator size="large" color="#006c49" />
          <AppText variant="subhead" color="#111c2d">
            AI đang nhận diện thực phẩm...
          </AppText>
          <AppText variant="caption" color="#6c7a71">
            Đang ước tính hạn sử dụng và ngăn bảo quản tối ưu
          </AppText>
        </YStack>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="subhead" color="#111c2d">
            Kết quả nhận diện AI
          </AppText>
          <AppText variant="caption" color="#006c49" weight="700">
            {`${items.filter((i) => i.selected).length} món`}
          </AppText>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={10} style={{ paddingBottom: 24 }}>
            {items.map((item) => (
              <Pressable key={item.id} onPress={() => toggleSelect(item.id)}>
                <Card>
                  <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <XStack gap={12} style={{ alignItems: 'center', flex: 1 }}>
                      <Ionicons
                        name={item.selected ? 'checkbox' : 'square-outline'}
                        size={24}
                        color={item.selected ? '#006c49' : '#6c7a71'}
                      />
                      <YStack flex={1}>
                        <AppText variant="subhead" color="#111c2d">
                          {item.name}
                        </AppText>
                        <AppText variant="caption" color="#6c7a71">
                          {`${item.quantity} ${item.unit} • HSD ${item.expiryDays} ngày`}
                        </AppText>
                      </YStack>
                    </XStack>
                    <AppText variant="caption" color="#10b981" weight="700">
                      {`AI ${item.confidence}%`}
                    </AppText>
                  </XStack>
                </Card>
              </Pressable>
            ))}
          </YStack>
        </ScrollView>

        <Button label="Lưu tất cả vào tủ lạnh" onPress={handleSaveAll} />
      </YStack>
    </SafeAreaView>
  );
}
