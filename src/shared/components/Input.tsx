import React from 'react';
import type {
    StyleProp,
    TextInputProps,
    TextStyle,
    ViewStyle,
} from 'react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors } from '@/core/theme/colors';
import { radius } from '@/core/theme/radius';
import { spacing } from '@/core/theme/spacing';

import { AppText } from './AppText';

type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
};

export function Input({
  label,
  error,
  leftIcon,
  rightIcon,
  containerStyle,
  inputStyle,
  placeholderTextColor = colors.textMuted,
  style,
  editable = true,
  secureTextEntry,
  multiline,
  textContentType,
  autoComplete,
  autoCorrect,
  spellCheck,
  selectionColor = colors.primary,
  ...props
}: InputProps) {
  const hasError = Boolean(error);
  const resolvedTextContentType =
    textContentType ?? (secureTextEntry ? 'oneTimeCode' : 'none');

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <AppText variant="caption" color="text" style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          { borderRadius: radius.md },
          multiline && styles.fieldMultiline,
          hasError && styles.fieldError,
        ]}
      >
        {leftIcon ? <View style={styles.iconWrap}>{leftIcon}</View> : null}

        <TextInput
          {...props}
          editable={editable}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          textContentType={resolvedTextContentType}
          autoComplete={autoComplete ?? 'off'}
          autoCorrect={autoCorrect ?? false}
          spellCheck={spellCheck ?? false}
          selectionColor={selectionColor}
          underlineColorAndroid="transparent"
          placeholderTextColor={placeholderTextColor}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            inputStyle,
            style,
          ]}
        />

        {rightIcon ? <View style={styles.rightIconWrap}>{rightIcon}</View> : null}
      </View>

      {hasError ? (
        <AppText variant="caption" color="error" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: spacing.xs,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  fieldError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  iconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  rightIconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  errorText: {
    marginTop: spacing.xs,
  },
});
