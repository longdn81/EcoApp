import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Button, Card } from '@/shared/components';

type ScanMode = 'ai' | 'barcode' | 'ocr';

const MODE_CONFIG: Record<
  ScanMode,
  { label: string; icon: keyof typeof Ionicons.glyphMap; hint: string; action: string }
> = {
  ai: {
    label: 'Camera AI',
    icon: 'camera-outline',
    hint: 'Đặt thực phẩm vào khung ngắm để AI nhận diện',
    action: 'Chụp ảnh nhận diện',
  },
  barcode: {
    label: 'Mã vạch',
    icon: 'barcode-outline',
    hint: 'Đưa mã vạch sản phẩm vào giữa khung',
    action: 'Quét mã vạch',
  },
  ocr: {
    label: 'Hóa đơn OCR',
    icon: 'receipt-outline',
    hint: 'Chụp hóa đơn siêu thị để nhập hàng loạt',
    action: 'Quét hóa đơn',
  },
};

export default function ScanScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<ScanMode>('ai');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#111c2d' }} edges={['top']}>
      <YStack flex={1} p={16} gap={16}>
        <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>
          <AppText variant="subhead" color="#ffffff">
            Quét thông minh AI
          </AppText>
          <Pressable onPress={() => router.push('/pantry/manual-add' as Href)} hitSlop={8}>
            <AppText variant="caption" color="#10b981" weight="700">
              Nhập tay
            </AppText>
          </Pressable>
        </XStack>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 44 }}
        >
          <XStack gap={8} style={{ alignItems: 'center' }}>
            {(['ai', 'barcode', 'ocr'] as ScanMode[]).map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMode(m)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: active ? '#006c49' : '#263143',
                    borderWidth: 1,
                    borderColor: active ? '#10b981' : '#6c7a71',
                  }}
                >
                  <AppText variant="caption" color="#ffffff" weight="600">
                    {MODE_CONFIG[m].label}
                  </AppText>
                </Pressable>
              );
            })}
          </XStack>
        </ScrollView>

        <Card
          style={{
            flex: 1,
            backgroundColor: '#1a273b',
            borderColor: '#10b981',
            borderWidth: 2,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <YStack gap={12} style={{ alignItems: 'center', padding: 24 }}>
            <Ionicons name={MODE_CONFIG[mode].icon} size={72} color="#10b981" />
            <AppText variant="body" color="#ffffff" align="center">
              {MODE_CONFIG[mode].hint}
            </AppText>
          </YStack>
        </Card>

        <Button
          label={MODE_CONFIG[mode].action}
          onPress={() => router.push('/pantry/review' as Href)}
        />
      </YStack>
    </SafeAreaView>
  );
}
