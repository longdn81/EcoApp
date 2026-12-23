import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import {
  resolveFoodIcon,
  type FoodIconKey,
} from '@/constants/foodIcons';
import { colors } from '@/core/theme/colors';
import { AppText, Button, Card, FoodIconPicker, Input } from '@/shared/components';
import { usePantryStore, type PantryZone } from '@/stores/usePantryStore';

const ZONE_LABEL: Record<PantryZone, string> = {
  fridge: 'Ngăn mát (4°C)',
  freezer: 'Ngăn đông (-18°C)',
  pantry: 'Tủ đồ khô (24°C)',
};

const ZONES: { key: PantryZone; label: string }[] = [
  { key: 'fridge', label: 'Ngăn mát' },
  { key: 'freezer', label: 'Ngăn đông' },
  { key: 'pantry', label: 'Tủ đồ khô' },
];

export default function PantryItemDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, updateItem, updateUsage, markConsumed } = usePantryStore();

  const item = useMemo(
    () => items.find((it) => it.id === id) ?? items[0],
    [items, id]
  );

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState<FoodIconKey>('other');
  const [editQty, setEditQty] = useState('1');
  const [editUnit, setEditUnit] = useState('phần');
  const [editZone, setEditZone] = useState<PantryZone>('fridge');
  const [editExpiry, setEditExpiry] = useState('5');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  const foodIcon = resolveFoodIcon(item.icon, item.iconName, item.name);
  const gaugeColor =
    item.freshnessPercent >= 70
      ? '#10b981'
      : item.freshnessPercent >= 40
        ? '#f59e0b'
        : '#ba1a1a';

  const openEdit = () => {
    setErrorMsg('');
    setEditName(item.name);
    setEditIcon(foodIcon.key);
    setEditQty(String(item.quantity));
    setEditUnit(item.unit);
    setEditZone(item.zone);
    setEditExpiry(String(item.expiryDays));
    setEditing(true);
  };

  const handleSaveEdit = async () => {
    setErrorMsg('');
    const trimmed = editName.trim();
    if (!trimmed) {
      setErrorMsg('Tên thực phẩm không được để trống.');
      return;
    }
    const nextIcon = resolveFoodIcon(editIcon, undefined, trimmed);
    setBusy(true);
    try {
      await updateItem(item.id, {
        name: trimmed,
        icon: nextIcon.key,
        iconName: nextIcon.ionicon,
        category: nextIcon.defaultCategory,
        zone: editZone,
        quantity: Math.max(0, Number(editQty) || 0),
        unit: editUnit.trim() || item.unit,
        expiryDays: Math.max(0, Math.round(Number(editExpiry) || 0)),
      });
      setEditing(false);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Không thể cập nhật món ăn.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUsage = async (percent: number) => {
    setErrorMsg('');
    setBusy(true);
    try {
      await updateUsage(item.id, percent);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Không thể cập nhật.');
    } finally {
      setBusy(false);
    }
  };

  const handleConsumeAll = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await markConsumed(item.id);
      router.back();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Không thể xóa món.');
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f0f3ff' }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <YStack flex={1} p={16} gap={12}>
          <XStack style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <XStack gap={12} style={{ alignItems: 'center' }}>
              <Pressable onPress={() => router.back()} hitSlop={8}>
                <Ionicons name="arrow-back" size={24} color="#111c2d" />
              </Pressable>
              <AppText variant="h2" color="#111c2d">
                Chi tiết thực phẩm
              </AppText>
            </XStack>
            <Pressable
              onPress={() => (editing ? setEditing(false) : openEdit())}
              hitSlop={8}
            >
              <AppText variant="caption" color="#006c49" weight="700">
                {editing ? 'Đóng' : 'Chỉnh sửa'}
              </AppText>
            </Pressable>
          </XStack>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <YStack gap={12} style={{ paddingBottom: 24 }}>
              <Card>
                <YStack gap={10}>
                  <XStack gap={12} style={{ alignItems: 'center' }}>
                    <View
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 12,
                        backgroundColor: '#ecfdf5',
                        borderWidth: 1,
                        borderColor: '#d1fae5',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 28 }}>{foodIcon.emoji}</Text>
                    </View>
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

              {editing ? (
                <Card>
                  <YStack gap={12}>
                    <AppText variant="subhead" color="#111c2d">
                      Chỉnh sửa thông tin
                    </AppText>
                    <Input
                      label="Tên thực phẩm"
                      value={editName}
                      onChangeText={setEditName}
                    />
                    <FoodIconPicker
                      label="Biểu tượng thực phẩm"
                      value={editIcon}
                      onChange={setEditIcon}
                    />
                    <XStack gap={10}>
                      <YStack flex={1}>
                        <Input
                          label="Số lượng"
                          value={editQty}
                          onChangeText={setEditQty}
                          keyboardType="numeric"
                        />
                      </YStack>
                      <YStack flex={1}>
                        <Input
                          label="Đơn vị"
                          value={editUnit}
                          onChangeText={setEditUnit}
                        />
                      </YStack>
                    </XStack>
                    <XStack gap={8}>
                      {ZONES.map((z) => {
                        const active = editZone === z.key;
                        return (
                          <Pressable
                            key={z.key}
                            onPress={() => setEditZone(z.key)}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 7,
                              borderRadius: 16,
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
                    <Input
                      label="Số ngày hết hạn"
                      value={editExpiry}
                      onChangeText={setEditExpiry}
                      keyboardType="numeric"
                    />
                    <Button
                      label="Lưu thay đổi"
                      loading={busy}
                      onPress={() => {
                        void handleSaveEdit();
                      }}
                    />
                  </YStack>
                </Card>
              ) : null}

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
                      disabled={busy}
                      onPress={() => {
                        void handleUsage(25);
                      }}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Dùng 50%"
                      variant="outline"
                      disabled={busy}
                      onPress={() => {
                        void handleUsage(50);
                      }}
                      style={{ flex: 1 }}
                    />
                  </XStack>
                  <Button
                    label="Đã dùng hết 100% (Xóa khỏi tủ)"
                    loading={busy}
                    onPress={() => {
                      void handleConsumeAll();
                    }}
                  />
                </YStack>
              </Card>
            </YStack>
          </ScrollView>
        </YStack>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
