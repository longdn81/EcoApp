import React, { useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore } from '@/stores/usePantryStore';

type ExpiryTab = 'soon' | 'expired' | 'zerowaste';

const TABS: { key: ExpiryTab; label: string }[] = [
  { key: 'soon', label: 'Sắp hết hạn' },
  { key: 'expired', label: 'Đã hết hạn' },
  { key: 'zerowaste', label: 'Lịch sử Zero-Waste' },
];

export default function ExpiryScreen() {
  const router = useRouter();
  const { items, markConsumed } = usePantryStore();
  const [tab, setTab] = useState<ExpiryTab>('soon');

  const filtered = useMemo(() => {
    if (tab === 'soon') return items.filter((i) => i.expiryDays > 0 && i.expiryDays <= 3);
    if (tab === 'expired') return items.filter((i) => i.expiryDays <= 0);
    return items.filter((i) => i.expiryDays > 3);
  }, [items, tab]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={12} style={{ alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="h2" color="#111c2d">
            Lịch hạn dùng & SOS
          </AppText>
        </XStack>

        <Card style={{ backgroundColor: '#ba1a1a', borderColor: '#ba1a1a' }}>
          <XStack gap={10} style={{ alignItems: 'center' }}>
            <Ionicons name="alert-circle" size={24} color="#ffffff" />
            <YStack flex={1}>
              <AppText variant="subhead" color="#ffffff" weight="700">
                Cảnh báo SOS Lãng phí
              </AppText>
              <AppText variant="caption" color="#ffffff">
                Ưu tiên chế biến các món còn dưới 3 ngày sử dụng.
              </AppText>
            </YStack>
          </XStack>
        </Card>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 44 }}
        >
          <XStack gap={8} style={{ alignItems: 'center' }}>
            {TABS.map((t) => {
              const active = tab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setTab(t.key)}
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
                    {t.label}
                  </AppText>
                </Pressable>
              );
            })}
          </XStack>
        </ScrollView>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={10} style={{ paddingBottom: 24 }}>
            {filtered.length === 0 ? (
              <Card>
                <AppText variant="body" color="#6c7a71" align="center">
                  Không có thực phẩm nào trong mục này.
                </AppText>
              </Card>
            ) : (
              filtered.map((item) => (
                <Card key={item.id}>
                  <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <YStack flex={1} gap={4}>
                      <AppText variant="subhead" color="#111c2d">
                        {item.name}
                      </AppText>
                      <AppText variant="caption" color="#ba1a1a" weight="700">
                        {item.expiryDays <= 0
                          ? 'Đã hết hạn'
                          : `Còn ${item.expiryDays} ngày • ${item.quantity} ${item.unit}`}
                      </AppText>
                    </YStack>
                    <Button
                      label="Dùng ngay"
                      variant="primary"
                      onPress={() => markConsumed(item.id)}
                    />
                  </XStack>
                </Card>
              ))
            )}
          </YStack>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}
