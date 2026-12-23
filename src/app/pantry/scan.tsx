import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import * as Device from 'expo-device';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, XStack, YStack } from 'tamagui';

import {
  mapStorageZoneFromAi,
  resolveFoodIcon,
} from '@/constants/foodIcons';
import {
  ecosaveApi,
  type AiScannedFoodItem,
  type ImageUploadInput,
} from '@/services/api/ecosaveApi';
import { AppText, Button, Card, Input } from '@/shared/components';
import { usePantryStore, type ScannedPantryDraft } from '@/stores/usePantryStore';

type ScanMode = 'ai' | 'barcode' | 'ocr';

const MODE_CONFIG: Record<
  ScanMode,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    hint: string;
    action: string;
  }
> = {
  ai: {
    label: 'Camera AI',
    icon: 'camera-outline',
    hint: 'Đặt thực phẩm vào khung ngắm để AI nhận diện',
    action: 'Chụp ảnh nhận diện AI',
  },
  barcode: {
    label: 'Mã vạch',
    icon: 'barcode-outline',
    hint: 'Đưa mã vạch sản phẩm vào giữa khung camera',
    action: 'Tra cứu mã vạch',
  },
  ocr: {
    label: 'Hóa đơn OCR',
    icon: 'receipt-outline',
    hint: 'Chụp hóa đơn siêu thị để nhập hàng loạt',
    action: 'Chụp hóa đơn OCR',
  },
};

function toDraftItems(
  items: AiScannedFoodItem[],
  sourceLabel: string
): ScannedPantryDraft[] {
  const stamp = Date.now();
  return items.map((item, idx) => {
    const resolvedIcon = resolveFoodIcon(item.icon, undefined, item.name);
    return {
      tempId: `scan-${stamp}-${idx}`,
      name: item.name,
      category: item.category || resolvedIcon.defaultCategory,
      icon: resolvedIcon.key,
      iconName: resolvedIcon.ionicon,
      zone: mapStorageZoneFromAi(item.storageZone),
      quantity: item.quantity > 0 ? item.quantity : 1,
      unit: item.unit || 'phần',
      expiryDays: item.estimatedDaysLeft >= 0 ? item.estimatedDaysLeft : 5,
      freshnessPercent: 100,
      selected: true,
      sourceLabel,
    };
  });
}

export default function ScanScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView | null>(null);
  const scanLockRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();
  const setPendingScannedItems = usePantryStore((s) => s.setPendingScannedItems);

  const [mode, setMode] = useState<ScanMode>('ai');
  const [manualBarcode, setManualBarcode] = useState('');
  const [busyLabel, setBusyLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const isSimulator = Platform.OS === 'ios' && !Device.isDevice;

  const openCameraSettingsAlert = () => {
    Alert.alert(
      'Quyền Camera đang bị tắt',
      'iOS không thể hiện lại hộp thoại xin quyền. Hãy mở Cài đặt iPhone và bật quyền Camera cho Expo Go / EcoSave.',
      [
        { text: 'Để sau', style: 'cancel' },
        {
          text: 'Mở Cài đặt',
          onPress: () => {
            void Linking.openSettings();
          },
        },
      ]
    );
  };

  const handleRequestCameraPermission = async (): Promise<boolean> => {
    setErrorMsg('');
    if (isSimulator) {
      Alert.alert(
        'Đang chạy trên iOS Simulator',
        'iOS Simulator không có camera phần cứng. Hãy dùng nút "Chọn ảnh từ thư viện" hoặc nhập mã vạch thủ công.'
      );
      setErrorMsg(
        'iOS Simulator không có camera phần cứng — hãy chọn ảnh từ thư viện hoặc nhập mã vạch.'
      );
      return false;
    }

    if (permission && !permission.granted && permission.canAskAgain === false) {
      openCameraSettingsAlert();
      setErrorMsg('Quyền Camera đang bị tắt — hãy bấm "Mở Cài đặt quyền Camera".');
      return false;
    }

    try {
      const result = await requestPermission();
      if (result.granted) return true;
      if (!result.canAskAgain) {
        openCameraSettingsAlert();
        setErrorMsg('Quyền Camera đang bị tắt — hãy bấm "Mở Cài đặt quyền Camera".');
      } else {
        setErrorMsg(
          'Bạn chưa cấp quyền Camera. Bạn có thể bấm lại hoặc chọn ảnh từ thư viện.'
        );
      }
      return false;
    } catch (error) {
      console.error('[CameraPermission] request failed:', error);
      const msg =
        error instanceof Error ? error.message : 'Không thể yêu cầu quyền Camera.';
      Alert.alert('Lỗi cấp quyền Camera', msg);
      setErrorMsg(msg);
      return false;
    }
  };

  const handleAnalyzeImage = async (
    image: ImageUploadInput,
    scanType: 'food' | 'receipt'
  ) => {
    setErrorMsg('');
    setBusyLabel(
      scanType === 'receipt'
        ? 'AI đang đọc hóa đơn siêu thị...'
        : 'AI đang nhận diện thực phẩm...'
    );
    try {
      const res = await ecosaveApi.scanFoodWithAi(image, scanType);
      if (!res.items || res.items.length === 0) {
        setErrorMsg('AI không phát hiện được thực phẩm nào trong ảnh. Thử chụp rõ hơn nhé.');
        return;
      }
      setPendingScannedItems(
        toDraftItems(res.items, scanType === 'receipt' ? 'OCR Hóa đơn' : 'Gemini AI')
      );
      router.push('/pantry/review' as Href);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Không thể phân tích ảnh bằng AI.'
      );
    } finally {
      setBusyLabel('');
    }
  };

  const handleCapture = async () => {
    if (mode === 'barcode') {
      await handleLookupBarcode(manualBarcode);
      return;
    }
    if (!permission?.granted) {
      const granted = await handleRequestCameraPermission();
      if (!granted) return;
    }
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.7,
        base64: true,
      });
      if (!photo?.uri) {
        setErrorMsg('Không thể chụp ảnh. Hãy thử chọn ảnh từ thư viện.');
        return;
      }
      await handleAnalyzeImage(
        { uri: photo.uri, base64: photo.base64, mimeType: 'image/jpeg' },
        mode === 'ocr' ? 'receipt' : 'food'
      );
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? `Lỗi camera: ${error.message}`
          : 'Không thể chụp ảnh trên thiết bị này.'
      );
    }
  };

  const handlePickLibrary = async () => {
    setErrorMsg('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setErrorMsg('Cần cấp quyền thư viện ảnh để chọn hình.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      base64: true,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset?.uri) return;
    await handleAnalyzeImage(
      { uri: asset.uri, base64: asset.base64, mimeType: asset.mimeType },
      mode === 'ocr' ? 'receipt' : 'food'
    );
  };

  const handleLookupBarcode = async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) {
      setErrorMsg('Hãy quét mã vạch bằng camera hoặc nhập dãy số mã vạch.');
      return;
    }
    setErrorMsg('');
    setBusyLabel(`Đang tra cứu mã vạch ${clean}...`);
    try {
      const res = await ecosaveApi.lookupBarcode(clean);
      setPendingScannedItems(toDraftItems([res.item], `Barcode ${res.barcode}`));
      router.push('/pantry/review' as Href);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Không tìm thấy sản phẩm cho mã vạch này.'
      );
    } finally {
      setBusyLabel('');
      setTimeout(() => {
        scanLockRef.current = false;
      }, 1200);
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (mode !== 'barcode' || scanLockRef.current || busyLabel) return;
    scanLockRef.current = true;
    const code = result.data;
    setManualBarcode(code);
    void handleLookupBarcode(code);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#111c2d' }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <YStack flex={1} p={16} gap={12}>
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
                    onPress={() => {
                      setMode(m);
                      setErrorMsg('');
                      scanLockRef.current = false;
                    }}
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

          <View style={styles.cameraContainer}>
            {permission?.granted ? (
              <CameraView
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={
                  mode === 'barcode'
                    ? { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'qr'] }
                    : undefined
                }
                onBarcodeScanned={mode === 'barcode' ? handleBarcodeScanned : undefined}
              />
            ) : (
              <YStack
                gap={12}
                style={{ alignItems: 'center', padding: 24, zIndex: 2 }}
              >
                <Ionicons name={MODE_CONFIG[mode].icon} size={64} color="#10b981" />
                <AppText variant="body" color="#ffffff" align="center">
                  {isSimulator
                    ? 'iOS Simulator không có camera phần cứng. Hãy chọn ảnh từ thư viện hoặc nhập mã vạch.'
                    : MODE_CONFIG[mode].hint}
                </AppText>
                <Button
                  label="Cấp quyền Camera"
                  onPress={() => {
                    void handleRequestCameraPermission();
                  }}
                />
                {permission && !permission.granted && permission.canAskAgain === false ? (
                  <Button
                    label="Mở Cài đặt quyền Camera"
                    variant="outline"
                    onPress={() => {
                      void Linking.openSettings();
                    }}
                  />
                ) : null}
              </YStack>
            )}

            {permission?.granted ? (
              <View pointerEvents="none" style={styles.reticle} />
            ) : null}

            {busyLabel ? (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#10b981" />
                <AppText variant="subhead" color="#ffffff" align="center">
                  {busyLabel}
                </AppText>
              </View>
            ) : null}
          </View>

          {mode === 'barcode' ? (
            <Card style={{ backgroundColor: '#ffffff' }}>
              <Input
                label="Hoặc nhập mã vạch thủ công (Simulator/iPhone)"
                value={manualBarcode}
                onChangeText={setManualBarcode}
                placeholder="VD: 8934588012228"
                keyboardType="numeric"
              />
            </Card>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBox}>
              <AppText variant="caption" color="#fecaca" style={{ flex: 1 }}>
                {errorMsg}
              </AppText>
              <Pressable onPress={() => router.push('/pantry/manual-add' as Href)}>
                <AppText variant="caption" color="#10b981" weight="700">
                  Nhập tay
                </AppText>
              </Pressable>
            </View>
          ) : null}

          <YStack gap={8}>
            <Button
              label={MODE_CONFIG[mode].action}
              disabled={Boolean(busyLabel)}
              onPress={() => {
                void handleCapture();
              }}
            />
            {mode !== 'barcode' ? (
              <Button
                label="Chọn ảnh từ thư viện"
                variant="outline"
                disabled={Boolean(busyLabel)}
                onPress={() => {
                  void handlePickLibrary();
                }}
              />
            ) : null}
          </YStack>
        </YStack>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    flex: 1,
    minHeight: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1a273b',
    borderWidth: 2,
    borderColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reticle: {
    position: 'absolute',
    width: '72%',
    height: '55%',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.7)',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 28, 45, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(186, 26, 26, 0.28)',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
});
