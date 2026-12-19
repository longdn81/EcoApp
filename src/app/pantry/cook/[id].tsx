import React, { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore } from '@/stores/usePantryStore';

const STEPS = [
  '1. Rửa sạch cải bó xôi và ướp ức gà với tiêu, tỏi trong 5 phút.',
  '2. Làm nóng chảo, áp chảo ức gà mỗi mặt 4 phút đến khi vàng đều.',
  '3. Xào nhanh cải bó xôi với chút dầu ô liu và dọn ra đĩa.',
];

export default function CookScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, markConsumed } = usePantryStore();

  const [secondsLeft, setSecondsLeft] = useState(600);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const handleFinishAndDeduct = () => {
    if (items[0]) {
      markConsumed(items[0].id);
    }
    router.replace('/(tabs)' as Href);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={12} style={{ alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="h2" color="#111c2d">
            {`Nấu ăn (${id ?? 'rec-1'})`}
          </AppText>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={12} style={{ paddingBottom: 24 }}>
            <Card>
              <YStack gap={12} style={{ alignItems: 'center' }}>
                <AppText variant="caption" color="#6c7a71">
                  Timer rảnh tay
                </AppText>
                <AppText variant="h1" color="#006c49">
                  {formattedTime}
                </AppText>
                <XStack gap={8} style={{ width: '100%' }}>
                  <Button
                    label={isRunning ? 'Tạm dừng' : 'Bắt đầu'}
                    onPress={() => setIsRunning((prev) => !prev)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Đặt lại"
                    variant="outline"
                    onPress={() => {
                      setIsRunning(false);
                      setSecondsLeft(600);
                    }}
                    style={{ flex: 1 }}
                  />
                </XStack>
              </YStack>
            </Card>

            <Card>
              <YStack gap={10}>
                <AppText variant="subhead" color="#111c2d">
                  Các bước thực hiện
                </AppText>
                {STEPS.map((step, idx) => (
                  <AppText key={idx} variant="body" color="#111c2d">
                    {step}
                  </AppText>
                ))}
              </YStack>
            </Card>

            <Button
              label="Hoàn tất & Trừ kho"
              onPress={handleFinishAndDeduct}
            />
          </YStack>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}
