import { Ionicons } from '@expo/vector-icons';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import * as Device from 'expo-device';
import { useRouter, type Href } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import type { RescueOrder } from '@/models/ordersAndImpact';
import { AppText, Button, Input } from '@/shared/components';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

export default function ScanQrOrderScreen() {
  const router = useRouter();
  const orders = useEcoSaveStore((s) => s.orders);
  const verifyQrOrder = useEcoSaveStore((s) => s.verifyQrOrder);

  const [permission, requestPermission] = useCameraPermissions();
  const scanLockRef = useRef(false);

  const [flashOn, setFlashOn] = useState<boolean>(false);
  const [scanned, setScanned] = useState<boolean>(false);
  const [tokenInput, setTokenInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [verifiedOrder, setVerifiedOrder] = useState<RescueOrder | null>(null);
  const [verifying, setVerifying] = useState<boolean>(false);

  const isSimulator = Platform.OS === 'ios' && !Device.isDevice;

  const pendingOrders = useMemo(
    () =>
      orders.filter((o) => o.status === 'CONFIRMED' || o.status === 'PENDING'),
    [orders]
  );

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

  const handleRequestCameraPermission = async () => {
    setErrorMsg('');
    if (isSimulator) {
      Alert.alert(
        'Đang chạy trên iOS Simulator',
        'iOS Simulator không có camera phần cứng. Hãy nhập mã QR thủ công hoặc dùng mô phỏng quét nhanh bên dưới.'
      );
      setErrorMsg('iOS Simulator không có camera phần cứng — hãy nhập mã thủ công.');
      return;
    }

    if (permission && !permission.granted && permission.canAskAgain === false) {
      openCameraSettingsAlert();
      return;
    }

    try {
      const result = await requestPermission();
      if (!result.granted && !result.canAskAgain) {
        openCameraSettingsAlert();
      } else if (!result.granted) {
        setErrorMsg('Bạn chưa cấp quyền Camera để quét mã QR.');
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Không thể yêu cầu quyền Camera.';
      Alert.alert('Lỗi cấp quyền Camera', msg);
      setErrorMsg(msg);
    }
  };

  const resetScanner = () => {
    scanLockRef.current = false;
    setScanned(false);
    setErrorMsg('');
  };

  const handleVerify = async (tokenToUse?: string) => {
    const code = (tokenToUse ?? tokenInput).trim();
    if (!code) {
      setErrorMsg('Vui lòng nhập hoặc chọn mã QR cần đối soát.');
      resetScanner();
      return;
    }
    setErrorMsg('');
    setVerifying(true);
    try {
      const result = await verifyQrOrder(code);
      if (!result) {
        setErrorMsg(`Không tìm thấy đơn hàng khớp với mã "${code}".`);
        return;
      }
      setVerifiedOrder(result);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : 'Không thể đối soát mã QR lúc này.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanLockRef.current || scanned || verifying) return;
    scanLockRef.current = true;
    setScanned(true);
    const code = result.data.trim();
    setTokenInput(code);
    void handleVerify(code);
  };

  const handleScanAnother = () => {
    setVerifiedOrder(null);
    setTokenInput('');
    resetScanner();
  };

  if (verifiedOrder) {
    return (
      <SafeAreaView style={styles.successSafe} edges={['top']}>
        <YStack flex={1} p={20} gap={16} style={styles.successCenter}>
          <View style={styles.successIconBox}>
            <Ionicons name="checkmark-circle" size={76} color={colors.primary} />
          </View>

          <View style={styles.matchBadge}>
            <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
              Khớp mã QR 100%
            </AppText>
          </View>

          <AppText variant="h2" color="text" align="center" style={styles.successTitle}>
            Xác nhận nhận đồ thành công!
          </AppText>

          <View style={styles.successCard}>
            <AppText variant="subhead" color="text" weight="700">
              {verifiedOrder.title}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {`${verifiedOrder.orderCode} • Mã QR: ${verifiedOrder.qrCodeToken}`}
            </AppText>
            <View style={styles.rewardBanner}>
              <Ionicons name="sparkles" size={18} color={colors.primary} />
              <AppText variant="caption" color="primaryDark" weight="700" style={styles.flex1}>
                {`Đã cộng +${verifiedOrder.ecoPointsEarned} EcoPoints & ghi nhận -${verifiedOrder.co2SavedKg} kg CO₂e vào Tác động xanh!`}
              </AppText>
            </View>
          </View>

          <YStack gap={10} style={styles.fullWidth}>
            <Button
              label="Quét mã khác"
              onPress={handleScanAnother}
            />
            <Button
              label="Đánh giá trải nghiệm 1–5 sao"
              variant="outline"
              onPress={() =>
                router.replace(`/orders/${verifiedOrder.id}` as Href)
              }
            />
            <Button
              label="Về lịch sử đơn hàng"
              variant="outline"
              onPress={() => router.replace('/(tabs)/orders' as Href)}
            />
          </YStack>
        </YStack>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.darkSafe} edges={['top']}>
      <YStack flex={1} p={16} gap={14}>
        <XStack style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.darkIconBtn}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={20} color={colors.white} />
          </Pressable>

          <YStack flex={1}>
            <AppText variant="subhead" color="white" weight="700" numberOfLines={1}>
              Quét mã QR giao món
            </AppText>
            <AppText variant="caption" color="#9ca3af" numberOfLines={1}>
              {permission?.granted
                ? 'Camera đang hoạt động • Đối soát trực tiếp'
                : 'Cấp quyền camera để quét mã QR nhận món'}
            </AppText>
          </YStack>

          <Pressable
            onPress={() => setFlashOn((prev) => !prev)}
            style={[styles.flashBtn, flashOn && styles.flashBtnOn]}
            accessibilityRole="button"
          >
            <Ionicons
              name={flashOn ? 'flash' : 'flash-outline'}
              size={16}
              color={flashOn ? colors.text : colors.white}
            />
            <AppText
              variant="caption"
              color={flashOn ? 'text' : 'white'}
              weight="700"
              numberOfLines={1}
            >
              {flashOn ? 'Đèn: Bật' : 'Đèn: Tắt'}
            </AppText>
          </Pressable>
        </XStack>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Real Camera QR Scanner Viewfinder */}
          <View style={styles.scannerBox}>
            {permission?.granted ? (
              <>
                <CameraView
                  style={styles.cameraFill}
                  facing="back"
                  enableTorch={flashOn}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                />
                <View pointerEvents="none" style={styles.viewfinderFrame} />
                {verifying ? (
                  <View style={styles.verifyingOverlay}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <AppText variant="caption" color="white" weight="700">
                      Đang đối soát mã QR...
                    </AppText>
                  </View>
                ) : null}
                <View pointerEvents="none" style={styles.scannerHintWrap}>
                  <AppText variant="caption" color="white" weight="600" align="center">
                    Đưa mã QR của người nhận vào khung xanh để đối soát tức thì
                  </AppText>
                </View>
              </>
            ) : (
              <YStack gap={12} style={styles.permissionBox}>
                <Ionicons name="qr-code-outline" size={64} color={colors.primary} />
                <AppText variant="caption" color="white" weight="600" align="center">
                  {isSimulator
                    ? 'iOS Simulator không có camera phần cứng. Hãy nhập mã hoặc dùng mô phỏng bên dưới.'
                    : 'Đưa mã QR của người nhận vào khung xanh để đối soát tức thì'}
                </AppText>
                <Button
                  label="Cấp quyền camera"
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
          </View>

          {scanned && !verifying && !verifiedOrder ? (
            <Button
              label="Quét lại mã QR"
              variant="outline"
              onPress={resetScanner}
            />
          ) : null}

          {/* Manual Token Entry */}
          <View style={styles.simCard}>
            <Input
              label="Hoặc nhập mã thủ công"
              value={tokenInput}
              onChangeText={setTokenInput}
              placeholder="VD: ECO-8892-9472"
            />
            {errorMsg ? (
              <AppText variant="caption" color="error" weight="600">
                {errorMsg}
              </AppText>
            ) : null}
            <Button
              label="Xác thực mã QR"
              loading={verifying}
              onPress={() => {
                void handleVerify();
              }}
            />
          </View>

          {/* Compact Simulator Quick-Pick */}
          <View style={styles.simCard}>
            <AppText variant="body" color="text" weight="700">
              Mô phỏng quét nhanh (dành cho Simulator)
            </AppText>
            {pendingOrders.length === 0 ? (
              <AppText variant="caption" color="textMuted">
                Hiện không có đơn chờ đối soát nào.
              </AppText>
            ) : (
              pendingOrders.map((ord) => (
                <Pressable
                  key={ord.id}
                  onPress={() => {
                    void handleVerify(ord.qrCodeToken);
                  }}
                  style={styles.simOrderBtn}
                  accessibilityRole="button"
                >
                  <YStack flex={1}>
                    <AppText variant="body" color="text" weight="700" numberOfLines={1}>
                      {ord.title}
                    </AppText>
                    <AppText variant="caption" color="primaryDark" weight="700" numberOfLines={1}>
                      {`Mã QR: ${ord.qrCodeToken} • ${ord.orderCode}`}
                    </AppText>
                  </YStack>
                  <Ionicons name="scan-circle" size={26} color={colors.primary} />
                </Pressable>
              ))
            )}
          </View>
        </ScrollView>
      </YStack>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  darkSafe: {
    flex: 1,
    backgroundColor: '#111827',
  },
  successSafe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topRow: {
    alignItems: 'center',
    gap: 10,
  },
  darkIconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: '#1f2937',
  },
  flashBtnOn: {
    backgroundColor: '#fde68a',
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 28,
  },
  scannerBox: {
    height: 290,
    backgroundColor: '#1f2937',
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
    position: 'relative',
  },
  cameraFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  viewfinderFrame: {
    width: 185,
    height: 185,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: 'transparent',
  },
  scannerHintWrap: {
    position: 'absolute',
    bottom: 12,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(17, 24, 39, 0.7)',
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  verifyingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  permissionBox: {
    alignItems: 'center',
    padding: 20,
    zIndex: 2,
  },
  simCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 10,
  },
  simOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    backgroundColor: colors.primarySoft,
  },
  successCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  successIconBox: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  successTitle: {
    fontSize: 24,
    lineHeight: 30,
  },
  successCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  rewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 10,
  },
  flex1: {
    flex: 1,
  },
  fullWidth: {
    width: '100%',
  },
});
