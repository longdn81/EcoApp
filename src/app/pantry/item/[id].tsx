import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore, type PantryZone } from '@/stores/usePantryStore';

const ZONE_LABEL: Record<PantryZone, string> = {
  fridge: 'Ngăn mát (4°C)',
  freezer: 'Ngăn đông (-18°C)',
  pantry: 'Tủ đồ khô (24°C)',
};

export default function PantryItemDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, updateUsage, markConsumed } = usePantryStore();

  const item = useMemo(
    () => items.find((it) => it.id === id) ?? items[0],
    [items, id]
  );

  if (!item) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
        <YStack flex={1} p={16} gap={12} style={{ justifyContent: 'center', alignItems: 'center' }}>
          <AppText variant="subhead" color="#111c2d">
            Không tìm thấy thực phẩm
          </AppText>
          <Button label="Quay lại" onPress={() => router.back()} />
        </YStack>
      </SafeAreaView>
    );
  }

  const gaugeColor =
    item.freshnessPercent >= 70
      ? '#10b981'
      : item.freshnessPercent >= 40
        ? '#f59e0b'
        : '#ba1a1a';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={12} style={{ alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="h2" color="#111c2d">
            Chi tiết thực phẩm
          </AppText>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={12} style={{ paddingBottom: 24 }}>
            <Card>
              <YStack gap={10}>
                <XStack gap={12} style={{ alignItems: 'center' }}>
                  <Ionicons
                    name={item.iconName as keyof typeof Ionicons.glyphMap}
                    size={32}
                    color="#006c49"
                  />
                  <YStack flex={1}>
                    <AppText variant="h2" color="#111c2d">
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color="#6c7a71">
                      {`${item.category} • ${ZONE_LABEL[item.zone]}`}
                    </AppText>
                  </YStack>
                </XStack>

                <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="body" color="#111c2d">
                    {`Còn lại: ${item.quantity} ${item.unit}`}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={item.expiryDays <= 2 ? '#ba1a1a' : '#006c49'}
                    weight="700"
                  >
                    {`HSD còn ${item.expiryDays} ngày`}
                  </AppText>
                </XStack>
              </YStack>
            </Card>

            <Card>
              <YStack gap={10}>
                <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="subhead" color="#111c2d">
                    Freshness Gauge (Độ tươi)
                  </AppText>
                  <AppText variant="subhead" color={gaugeColor} weight="700">
                    {`${item.freshnessPercent}%`}
                  </AppText>
                </XStack>
                <View
                  style={{
                    height: 12,
                    backgroundColor: '#e7eeff',
                    borderRadius: 6,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${item.freshnessPercent}%`,
                      backgroundColor: gaugeColor,
                    }}
                  />
                </View>
              </YStack>
            </Card>

            <Card>
              <YStack gap={10}>
                <AppText variant="subhead" color="#111c2d">
                  Cập nhật lượng đã dùng
                </AppText>
                <XStack gap={8}>
                  <Button
                    label="Dùng 25%"
                    variant="outline"
                    onPress={() => updateUsage(item.id, 25)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Dùng 50%"
                    variant="outline"
                    onPress={() => updateUsage(item.id, 50)}
                    style={{ flex: 1 }}
                  />
                </XStack>
                <Button
                  label="Đã dùng hết 100% (Xóa khỏi tủ)"
                  onPress={() => {
                    markConsumed(item.id);
                    router.back();
                  }}
                />
              </YStack>
            </Card>
          </YStack>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}
