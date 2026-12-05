import { PlatformPressable } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { type ComponentProps } from 'react';
import { type ColorValue } from 'react-native';

type HapticTabProps = Omit<ComponentProps<typeof PlatformPressable>, 'pressColor' | 'hoverEffect'> & {
  pressColor?: ColorValue;
  hoverEffect?: { color?: ColorValue; hoverOpacity?: number };
};

export function HapticTab({ pressColor, hoverEffect, onPressIn, ...props }: HapticTabProps) {
  return (
    <PlatformPressable
      {...props}
      pressColor={typeof pressColor === 'string' ? pressColor : undefined}
      hoverEffect={
        hoverEffect && typeof hoverEffect.color === 'string'
          ? { color: hoverEffect.color, hoverOpacity: hoverEffect.hoverOpacity }
          : undefined
      }
      onPressIn={(ev) => {
        if (process.env.EXPO_OS === 'ios') {
          // Add a soft haptic feedback when pressing down on the tabs.
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPressIn?.(ev);
      }}
    />
  );
}
