import { Tabs } from 'expo-router';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme() ?? 'light';
  const palette = Colors[colorScheme];
  const { signOut } = useAuth();

  const handleLogoutPress = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  };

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
            onPress={handleLogoutPress}
            hitSlop={8}
            style={({ pressed }) => [styles.logoutButton, { opacity: pressed ? 0.6 : 1 }]}>
            <IconSymbol
              size={18}
              name="rectangle.portrait.and.arrow.right"
              color={palette.primary}
            />
            <Text style={[styles.logoutText, { color: palette.primary }]}>Logout</Text>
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
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginRight: 14,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
