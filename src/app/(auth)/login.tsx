import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';
import { authRepository } from '@/services/repositories/authRepository';
import { AppText, Button, Card, Icon, Input } from '@/shared/components';
import { useAppStore } from '@/stores/useAppStore';

const loginSchema = z.object({
  email: z.string().trim().email('Email chưa đúng định dạng.'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  'use no memo';
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setAuthSession = useAppStore((s) => s.setAuthSession);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFormError('');
    try {
      const session = await authRepository.login(values);
      setAuthSession(session.token, session.user);
      router.replace('/(tabs)' as Parameters<typeof router.replace>[0]);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể kết nối máy chủ để đăng nhập.';
      console.error('[Login] submit failed:', error);
      setFormError(message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.wrapper, { paddingTop: insets.top + spacing.md }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + spacing.xl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card elevated style={styles.card}>
          <View style={styles.headerSection}>
            <View style={styles.logoWrap}>
              <Icon name="leaf" family="material-community" size={28} color={colors.white} />
            </View>
            <AppText variant="h2" color="text" style={styles.title}>
              Chào mừng quay lại
            </AppText>
            <AppText variant="body" color="textMuted" style={styles.subtitle}>
              Đăng nhập để tiếp tục theo dõi thói quen tiêu dùng bền vững.
            </AppText>
          </View>

          <View style={styles.formSection}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="example@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon={<Icon name="email-outline" family="material-community" size={18} color={colors.primary} />}
                  error={errors.email?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Mật khẩu"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder="••••••••"
                  secureTextEntry={!showPassword}
                  leftIcon={<Icon name="lock-outline" family="material-community" size={18} color={colors.primary} />}
                  rightIcon={
                    <Pressable onPress={() => setShowPassword((current) => !current)}>
                      <Icon
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        family="material-community"
                        size={18}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  }
                  error={errors.password?.message}
                />
              )}
            />
          </View>

          <Pressable
            onPress={() =>
              router.replace('/(auth)/forgot-password' as Parameters<typeof router.replace>[0])
            }
          >
            <AppText variant="caption" color="primary" style={styles.forgotText}>
              Quên mật khẩu?
            </AppText>
          </Pressable>

          {formError ? (
            <View style={styles.errorBanner}>
              <Icon name="alert-circle-outline" family="material-community" size={18} color={colors.error} />
              <AppText variant="caption" color="error" style={styles.errorBannerText}>
                {formError}
              </AppText>
            </View>
          ) : null}

          <Button
            label="Đăng nhập"
            variant="primary"
            loading={isSubmitting}
            onPress={() => {
              void handleSubmit(onSubmit)();
            }}
            style={styles.primaryButton}
          />

          <View style={styles.switchRow}>
            <AppText variant="body" color="textMuted">
              Chưa có tài khoản?
            </AppText>
            <Pressable
              onPress={() =>
                router.replace('/(auth)/register' as Parameters<typeof router.replace>[0])
              }
            >
              <AppText variant="subhead" color="primary" style={styles.linkText}>
                Đăng ký
              </AppText>
            </Pressable>
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    justifyContent: 'center',
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoWrap: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 280,
  },
  formSection: {
    gap: spacing.md,
  },
  forgotText: {
    textAlign: 'right',
    marginTop: spacing.md,
    marginBottom: spacing.md,
    fontWeight: '600',
  },
  primaryButton: {
    marginTop: spacing.sm,
    minHeight: 54,
    borderRadius: radius.lg,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.error,
  },
  errorBannerText: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  linkText: {
    fontWeight: '700',
  },
});
