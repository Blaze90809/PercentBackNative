import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewProps,
} from 'react-native';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function usePalette() {
  const scheme = useColorScheme() ?? 'light';
  return Colors[scheme];
}

export function Card({ style, ...props }: ViewProps) {
  const palette = usePalette();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
        },
        style,
      ]}
      {...props}
    />
  );
}

export interface LabeledInputProps extends TextInputProps {
  label: string;
  helperText?: string;
}

export function LabeledInput({ label, helperText, style, ...props }: LabeledInputProps) {
  const palette = usePalette();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <TextInput
        placeholderTextColor={palette.mutedText}
        style={[
          styles.input,
          {
            backgroundColor: palette.inputBackground,
            borderColor: palette.border,
            color: palette.text,
          },
          style,
        ]}
        {...props}
      />
      {helperText ? (
        <Text style={[styles.helperText, { color: palette.mutedText }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'danger';
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}: PrimaryButtonProps) {
  const palette = usePalette();
  const isDisabled = disabled || loading;

  const backgroundColor =
    variant === 'primary'
      ? palette.primary
      : variant === 'danger'
        ? 'transparent'
        : 'transparent';

  const borderColor =
    variant === 'primary'
      ? palette.primary
      : variant === 'danger'
        ? palette.danger
        : palette.border;

  const textColor =
    variant === 'primary'
      ? palette.primaryText
      : variant === 'danger'
        ? palette.danger
        : palette.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor,
          opacity: isDisabled ? 0.6 : pressed ? 0.82 : 1,
        },
      ]}>
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
  },
  helperText: {
    fontSize: 12,
    marginTop: 4,
  },
  button: {
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
