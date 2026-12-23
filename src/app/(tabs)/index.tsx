import React, { useEffect, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { resolveFoodIcon } from '@/constants/foodIcons';
import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore, type PantryZone } from '@/stores/usePantryStore';

const ZONES: { key: 'all' | PantryZone; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'fridge', label: 'Ngăn mát' },
  { key: 'freezer', label: 'Ngăn đông' },
  { key: 'pantry', label: 'Tủ đồ khô' },
];

export default function PantryDashboardScreen() {
  const router = useRouter();
  const { items, selectedZone, setSelectedZone, hydratePantry } = usePantryStore();

  useEffect(() => {
    void hydratePantry();
  }, [hydratePantry]);

  const filteredItems = useMemo(
    () =>
      selectedZone === 'all'
        ? items
        : items.filter((item) => item.zone === selectedZone),
    [items, selectedZone]
  );

  const sosCount = useMemo(
    () => items.filter((item) => item.expiryDays <= 2).length,
    [items]
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <YStack gap={16}>
          <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <YStack>
              <AppText variant="h2" color="#111c2d">
                Tủ lạnh thông minh
              </AppText>
              <AppText variant="caption" color="#6c7a71">
                {`${items.length} thực phẩm đang bảo quản`}
              </AppText>
            </YStack>
            <XStack gap={8}>
              <Pressable
                onPress={() => router.push('/pantry/scan' as Href)}
                style={{
                  backgroundColor: '#006c49',
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                }}
              >
                <Ionicons name="scan-outline" size={20} color="#ffffff" />
              </Pressable>
              <Pressable
                onPress={() => router.push('/pantry/manual-add' as Href)}
                style={{
                  backgroundColor: '#e7eeff',
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                }}
              >
                <Ionicons name="add" size={20} color="#006c49" />
              </Pressable>
            </XStack>
          </XStack>

          <Card>
            <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <YStack gap={4} style={{ alignItems: 'center', flex: 1 }}>
                <Ionicons name="snow-outline" size={20} color="#006c49" />
                <AppText variant="caption" color="#6c7a71">
                  Ngăn mát
                </AppText>
                <AppText variant="subhead" color="#111c2d" weight="700">
                  4°C
                </AppText>
              </YStack>
              <YStack gap={4} style={{ alignItems: 'center', flex: 1 }}>
                <Ionicons name="cube-outline" size={20} color="#005ac2" />
                <AppText variant="caption" color="#6c7a71">
                  Ngăn đông
                </AppText>
                <AppText variant="subhead" color="#111c2d" weight="700">
                  -18°C
                </AppText>
              </YStack>
              <YStack gap={4} style={{ alignItems: 'center', flex: 1 }}>
                <Ionicons name="home-outline" size={20} color="#684000" />
                <AppText variant="caption" color="#6c7a71">
                  Tủ khô
                </AppText>
                <AppText variant="subhead" color="#111c2d" weight="700">
                  24°C
                </AppText>
              </YStack>
            </XStack>
          </Card>

          <Pressable onPress={() => router.push('/pantry/expiry' as Href)}>
            <Card style={{ backgroundColor: '#fff4e5', borderColor: '#f59e0b' }}>
              <XStack gap={12} style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <XStack gap={10} style={{ alignItems: 'center', flex: 1 }}>
                  <Ionicons name="warning" size={24} color="#ba1a1a" />
                  <YStack flex={1}>
                    <AppText variant="subhead" color="#ba1a1a" weight="700">
                      {`SOS: ${sosCount} món sắp hết hạn`}
                    </AppText>
                    <AppText variant="caption" color="#684000">
                      Chạm để xem lịch HSD & giải cứu ngay
                    </AppText>
                  </YStack>
                </XStack>
                <Ionicons name="chevron-forward" size={20} color="#684000" />
              </XStack>
            </Card>
          </Pressable>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ maxHeight: 44 }}
          >
            <XStack gap={8} style={{ alignItems: 'center' }}>
              {ZONES.map((z) => {
                const active = selectedZone === z.key;
                return (
                  <Pressable
                    key={z.key}
                    onPress={() => setSelectedZone(z.key)}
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

          <YStack gap={10}>
            {filteredItems.map((item) => {
              const isUrgent = item.expiryDays <= 2;
              const foodIcon = resolveFoodIcon(item.icon, item.iconName, item.name);
              const barColor =
                item.freshnessPercent >= 70
                  ? '#10b981'
                  : item.freshnessPercent >= 40
                    ? '#f59e0b'
                    : '#ba1a1a';

              return (
                <Pressable
                  key={item.id}
                  onPress={() => router.push(`/pantry/item/${item.id}` as Href)}
                >
                  <Card>
                    <YStack gap={8}>
                      <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <XStack gap={10} style={{ alignItems: 'center', flex: 1 }}>
                          <View
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: '#ecfdf5',
                              borderWidth: 1,
                              borderColor: '#d1fae5',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Text style={{ fontSize: 22 }}>{foodIcon.emoji}</Text>
                          </View>
                          <YStack flex={1}>
                            <AppText variant="subhead" color="#111c2d">
                              {item.name}
                            </AppText>
                            <AppText variant="caption" color="#6c7a71">
                              {`${item.quantity} ${item.unit} • ${item.category}`}
                            </AppText>
                          </YStack>
                        </XStack>
                        <View
                          style={{
                            backgroundColor: isUrgent ? '#ba1a1a' : '#e7eeff',
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 10,
                          }}
                        >
                          <AppText
                            variant="caption"
                            color={isUrgent ? '#ffffff' : '#006c49'}
                            weight="700"
                          >
                            {`Còn ${item.expiryDays} ngày`}
                          </AppText>
                        </View>
                      </XStack>

                      <View
                        style={{
                          height: 6,
                          backgroundColor: '#e7eeff',
                          borderRadius: 4,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            height: '100%',
                            width: `${item.freshnessPercent}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </View>
                    </YStack>
                  </Card>
                </Pressable>
              );
            })}
          </YStack>

          <Button
            label="Gợi ý công thức AI từ tủ lạnh"
            onPress={() => router.push('/pantry/recipes' as Href)}
          />
        </YStack>
      </ScrollView>
    </SafeAreaView>
  );
}
