import React from 'react';
import { Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { AppText, Card } from '@/shared/components';

const MOCK_RECIPES = [
  {
    id: 'rec-1',
    title: 'Ức gà áp chảo cải bó xôi',
    matchPercent: 95,
    durationMin: 15,
    ingredients: 'Ức gà, Cải bó xôi, Tỏi',
  },
  {
    id: 'rec-2',
    title: 'Trứng cuộn rau củ giải cứu',
    matchPercent: 90,
    durationMin: 10,
    ingredients: 'Trứng gà ta, Cải bó xôi',
  },
  {
    id: 'rec-3',
    title: 'Sinh tố sữa tươi yến mạch',
    matchPercent: 85,
    durationMin: 5,
    ingredients: 'Sữa tươi thanh trùng, Gạo lứt',
  },
];

export default function RecipesScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={12} style={{ alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="h2" color="#111c2d">
            Gợi ý công thức AI
          </AppText>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={12} style={{ paddingBottom: 24 }}>
            {MOCK_RECIPES.map((recipe) => (
              <Pressable
                key={recipe.id}
                onPress={() => router.push(`/pantry/cook/${recipe.id}` as Href)}
              >
                <Card>
                  <YStack gap={8}>
                    <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <AppText variant="subhead" color="#111c2d" style={{ flex: 1 }}>
                        {recipe.title}
                      </AppText>
                      <AppText variant="caption" color="#006c49" weight="700">
                        {`Khớp ${recipe.matchPercent}%`}
                      </AppText>
                    </XStack>
                    <AppText variant="caption" color="#6c7a71">
                      {`Nguyên liệu: ${recipe.ingredients}`}
                    </AppText>
                    <XStack gap={6} style={{ alignItems: 'center' }}>
                      <Ionicons name="time-outline" size={16} color="#6c7a71" />
                      <AppText variant="caption" color="#6c7a71">
                        {`${recipe.durationMin} phút`}
                      </AppText>
                    </XStack>
                  </YStack>
                </Card>
              </Pressable>
            ))}
          </YStack>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}
