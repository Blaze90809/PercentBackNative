import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme() ?? 'light';
  const palette = Colors[colorScheme];
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: palette.tabIconSelected,
        tabBarInactiveTintColor: palette.tabIconDefault,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
        },
        headerShown: true,
        headerStyle: {
          backgroundColor: palette.surface,
        },
        headerTintColor: palette.text,
        headerTitle: 'Percent Back',
        headerRight: () => (
          <Pressable
            onPress={() => router.push('/account')}
            hitSlop={8}
            style={({ pressed }) => [styles.headerAction, { opacity: pressed ? 0.6 : 1 }]}>
            <IconSymbol size={20} name="person.crop.circle" color={palette.primary} />
            <Text style={[styles.headerActionText, { color: palette.primary }]}>Account</Text>
          </Pressable>
        ),
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Input',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={26} name="plus.circle.fill" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="races"
        options={{
          title: 'Races',
          tabBarIcon: ({ color }) => <IconSymbol size={26} name="list.bullet" color={color} />,
        }}
      />
      <Tabs.Screen
        name="chart"
        options={{
          title: 'Chart',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={26} name="chart.xyaxis.line" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginRight: 14,
  },
  headerActionText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
