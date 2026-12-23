import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { ecosaveApi } from '@/services/api/ecosaveApi';
import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore } from '@/stores/usePantryStore';

function toFriendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message.trim() : '';
  if (!raw || raw.startsWith('{') || raw.startsWith('[') || raw.startsWith('<')) {
    return 'Không thể kết nối gợi ý công thức lúc này. Vui lòng thử lại sau ít giây.';
  }
  if (/503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded/i.test(raw)) {
    return 'Dịch vụ AI đang tạm bận. Vui lòng bấm thử lại sau ít giây.';
  }
  return raw;
}

export default function RecipesScreen() {
  const router = useRouter();
  const aiRecipes = usePantryStore((s) => s.aiRecipes);
  const setAiRecipes = usePantryStore((s) => s.setAiRecipes);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [fallbackNote, setFallbackNote] = useState('');

  const fetchRecipes = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await ecosaveApi.generateAiRecipes();
      const list = res.recipes ?? [];
      setAiRecipes(list);
      setIsFallback(Boolean(res.isFallback));
      setFallbackNote(res.fallbackReason ?? '');
      if (list.length > 0) {
        setError(null);
      } else {
        setError('Chưa có công thức phù hợp. Hãy thử thêm nguyên liệu rồi bấm lại.');
      }
    } catch (err) {
      if (aiRecipes.length === 0) {
        setError(toFriendlyError(err));
      }
    } finally {
      setLoading(false);
    }
  }, [aiRecipes.length, setAiRecipes]);

  useEffect(() => {
    if (aiRecipes.length > 0) return;
    let active = true;
    ecosaveApi
      .generateAiRecipes()
      .then((res) => {
        if (!active) return;
        const list = res.recipes ?? [];
        setAiRecipes(list);
        setIsFallback(Boolean(res.isFallback));
        setFallbackNote(res.fallbackReason ?? '');
        if (list.length > 0) {
          setError(null);
        } else {
          setError('Chưa có công thức phù hợp. Hãy thử thêm nguyên liệu rồi bấm lại.');
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(toFriendlyError(err));
      });
    return () => {
      active = false;
    };
  }, [aiRecipes.length, setAiRecipes]);

  const showErrorCard = Boolean(error) && aiRecipes.length === 0 && !loading;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <XStack gap={12} style={{ alignItems: 'center' }}>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Ionicons name="arrow-back" size={24} color="#111c2d" />
            </Pressable>
            <AppText variant="h2" color="#111c2d">
              Gợi ý công thức AI
            </AppText>
          </XStack>
        </XStack>

        <Button
          label={loading ? 'Đang phân tích tủ lạnh...' : 'Gợi ý món từ tủ lạnh'}
          disabled={loading}
          loading={loading}
          onPress={() => {
            void fetchRecipes();
          }}
        />

        {isFallback && aiRecipes.length > 0 ? (
          <AppText variant="caption" color="#6c7a71">
            {fallbackNote ||
              'Gợi ý nhanh từ nguyên liệu sẵn có trong tủ lạnh của bạn.'}
          </AppText>
        ) : null}

        {showErrorCard ? (
          <Card style={{ backgroundColor: colors.errorSoft, borderColor: colors.error }}>
            <AppText variant="caption" color="error">
              {error}
            </AppText>
          </Card>
        ) : null}

        {loading && aiRecipes.length === 0 ? (
          <YStack flex={1} gap={12} style={{ justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#006c49" />
            <AppText variant="caption" color="#6c7a71" align="center">
              AI đang chọn món ưu tiên giải cứu thực phẩm sắp hết hạn trong tủ lạnh...
            </AppText>
          </YStack>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <YStack gap={12} style={{ paddingBottom: 24 }}>
              {aiRecipes.map((recipe) => (
                <Pressable
                  key={recipe.id}
                  onPress={() => router.push(`/pantry/cook/${recipe.id}` as Href)}
                >
                  <Card>
                    <YStack gap={8}>
                      <XStack
                        gap={8}
                        style={{ justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <AppText variant="subhead" color="#111c2d" style={{ flex: 1 }}>
                          {recipe.title}
                        </AppText>
                        {recipe.usesUrgentItems ? (
                          <View
                            style={{
                              backgroundColor: '#fef2f2',
                              borderWidth: 1,
                              borderColor: '#ef4444',
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 10,
                            }}
                          >
                            <AppText variant="caption" color="#ba1a1a" weight="700">
                              Ưu tiên giải cứu
                            </AppText>
                          </View>
                        ) : null}
                      </XStack>

                      <AppText variant="caption" color="#006c49" weight="600">
                        {`Có sẵn (${recipe.matchedIngredients.length}): ${recipe.matchedIngredients
                          .map((m) => m.name)
                          .join(', ')}`}
                      </AppText>

                      {recipe.missingIngredients.length > 0 ? (
                        <AppText variant="caption" color="#6c7a71">
                          {`Cần thêm: ${recipe.missingIngredients.join(', ')}`}
                        </AppText>
                      ) : null}

                      <XStack gap={14} style={{ alignItems: 'center' }}>
                        <XStack gap={4} style={{ alignItems: 'center' }}>
                          <Ionicons name="time-outline" size={15} color="#6c7a71" />
                          <AppText variant="caption" color="#6c7a71">
                            {`${recipe.cookTimeMinutes} phút`}
                          </AppText>
                        </XStack>
                        <AppText variant="caption" color="#6c7a71">
                          {`Độ khó: ${recipe.difficulty}`}
                        </AppText>
                        <AppText variant="caption" color="#6c7a71">
                          {`${recipe.calories} kcal`}
                        </AppText>
                      </XStack>
                    </YStack>
                  </Card>
                </Pressable>
              ))}
            </YStack>
          </ScrollView>
        )}
      </YStack>
    </SafeAreaView>
  );
}
