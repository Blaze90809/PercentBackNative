import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

const SKI_BACKGROUND = require('@/assets/images/ski-background.jpg');

export function SkiBackground({ children, style, ...props }: ViewProps) {
  const scheme = useColorScheme() ?? 'light';

  return (
    <View style={[styles.container, style]} {...props}>
      <Image
        source={SKI_BACKGROUND}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          scheme === 'dark' ? styles.darkOverlay : styles.lightOverlay,
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  lightOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  darkOverlay: {
    backgroundColor: 'rgba(10, 15, 22, 0.55)',
  },
});
