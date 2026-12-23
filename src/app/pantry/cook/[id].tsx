import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { AppText, Button, Card } from '@/shared/components';
import { usePantryStore } from '@/stores/usePantryStore';

export default function CookScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const aiRecipes = usePantryStore((s) => s.aiRecipes);
  const deductIngredients = usePantryStore((s) => s.deductIngredients);

  const recipe = useMemo(
    () => aiRecipes.find((r) => r.id === id),
    [aiRecipes, id]
  );

  const defaultSeconds = useMemo(() => {
    const firstTimer = recipe?.steps.find((s) => s.timerSeconds > 0)?.timerSeconds;
    return firstTimer ?? 300;
  }, [recipe]);

  const [secondsLeft, setSecondsLeft] = useState(defaultSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [activeStepNum, setActiveStepNum] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  if (!recipe) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
        <YStack
          flex={1}
          p={16}
          gap={12}
          style={{ justifyContent: 'center', alignItems: 'center' }}
        >
          <AppText variant="subhead" color="#111c2d" align="center">
            Không tìm thấy công thức AI
          </AppText>
          <Button
            label="Quay lại gợi ý công thức"
            onPress={() => router.replace('/pantry/recipes' as Href)}
          />
        </YStack>
      </SafeAreaView>
    );
  }

  const handleLoadStepTimer = (stepNumber: number, timerSeconds: number) => {
    setIsRunning(false);
    setActiveStepNum(stepNumber);
    setSecondsLeft(timerSeconds);
  };

  const handleFinishAndDeduct = async () => {
    setErrorMsg('');
    setSaving(true);
    try {
      await deductIngredients(recipe.matchedIngredients);
      router.replace('/(tabs)' as Href);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? `Lỗi trừ kho MongoDB: ${error.message}`
          : 'Không thể cập nhật số lượng nguyên liệu.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <YStack flex={1} p={16} gap={12}>
        <XStack gap={12} style={{ alignItems: 'center' }}>
          <Pressable onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={24} color="#111c2d" />
          </Pressable>
          <AppText variant="h2" color="#111c2d" style={{ flex: 1 }} numberOfLines={2}>
            {recipe.title}
          </AppText>
        </XStack>

        <ScrollView showsVerticalScrollIndicator={false}>
          <YStack gap={12} style={{ paddingBottom: 24 }}>
            <Card>
              <YStack gap={10} style={{ alignItems: 'center' }}>
                <AppText variant="caption" color="#6c7a71">
                  {activeStepNum
                    ? `Bộ đếm giờ — Bước ${activeStepNum}`
                    : 'Timer rảnh tay'}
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
                      setActiveStepNum(null);
                      setSecondsLeft(defaultSeconds);
                    }}
                    style={{ flex: 1 }}
                  />
                </XStack>
              </YStack>
            </Card>

            <Card>
              <YStack gap={8}>
                <AppText variant="subhead" color="#111c2d">
                  Nguyên liệu sẽ trừ khi hoàn tất
                </AppText>
                {recipe.matchedIngredients.map((ing, idx) => (
                  <AppText key={`${ing.itemId}-${idx}`} variant="caption" color="#006c49">
                    {`• ${ing.name}: -${ing.quantityUsed}`}
                  </AppText>
                ))}
              </YStack>
            </Card>

            <Card>
              <YStack gap={12}>
                <AppText variant="subhead" color="#111c2d">
                  Các bước thực hiện
                </AppText>
                {recipe.steps.map((step) => (
                  <YStack key={step.stepNumber} gap={6}>
                    <AppText variant="body" color="#111c2d">
                      {`${step.stepNumber}. ${step.instruction}`}
                    </AppText>
                    {step.timerSeconds > 0 ? (
                      <Pressable
                        onPress={() =>
                          handleLoadStepTimer(step.stepNumber, step.timerSeconds)
                        }
                        style={{
                          alignSelf: 'flex-start',
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 12,
                          backgroundColor: '#ecfdf5',
                          borderWidth: 1,
                          borderColor: '#10b981',
                        }}
                      >
                        <Ionicons name="timer-outline" size={14} color="#006c49" />
                        <AppText variant="caption" color="#006c49" weight="700">
                          {`Đặt ${Math.floor(step.timerSeconds / 60)}:${String(
                            step.timerSeconds % 60
                          ).padStart(2, '0')}`}
                        </AppText>
                      </Pressable>
                    ) : null}
                  </YStack>
                ))}
              </YStack>
            </Card>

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
              label="Hoàn tất nấu & Trừ kho"
              loading={saving}
              onPress={() => {
                void handleFinishAndDeduct();
              }}
            />
          </YStack>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}
