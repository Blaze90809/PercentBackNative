import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Card, LabeledInput, PrimaryButton, usePalette } from '@/components/ui/form-primitives';
import { SkiBackground } from '@/components/ui/ski-background';
import { useAuth } from '@/context/auth-context';
import { ApiError, deleteAccountApi, PRIVACY_POLICY_URL } from '@/lib/api';

export default function AccountScreen() {
  const palette = usePalette();
  const { token, signOut } = useAuth();

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleOpenPrivacyPolicy = async () => {
    await WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL);
  };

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

  const executeDeleteAccount = async () => {
    if (!token) return;
    setDeleting(true);
    setError('');
    try {
      await deleteAccountApi(token, password);
      Alert.alert(
        'Account Deleted',
        'Your account and all associated race data have been permanently deleted.',
        [
          {
            text: 'OK',
            onPress: () => {
              void signOut();
            },
          },
        ]
      );
    } catch (err) {
      if (err instanceof ApiError && err.message) {
        setError(err.message);
      } else {
        setError('Failed to delete account. Please check your password and try again.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleDeletePress = () => {
    setError('');
    if (!password) {
      setError('Please enter your password to confirm account deletion.');
      return;
    }

    Alert.alert(
      'Permanently Delete Account?',
      'This will immediately delete your account and all saved races. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Account',
          style: 'destructive',
          onPress: () => {
            void executeDeleteAccount();
          },
        },
      ]
    );
  };

  return (
    <SkiBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <Card style={styles.sectionCard}>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>Account &amp; Privacy</Text>
            <View style={styles.actionStack}>
              <PrimaryButton
                title="Privacy Policy"
                variant="outline"
                onPress={() => void handleOpenPrivacyPolicy()}
              />
              <PrimaryButton title="Logout" variant="outline" onPress={handleLogoutPress} />
            </View>
          </Card>

          <Card style={[styles.sectionCard, { borderColor: palette.danger }]}>
            <Text style={[styles.sectionTitle, { color: palette.danger }]}>Delete Account</Text>
            <Text style={[styles.warningText, { color: palette.mutedText }]}>
              Permanently deletes your Percent Back account and all stored race records. This
              action cannot be undone.
            </Text>

            <LabeledInput
              label="Confirm Password"
              value={password}
              onChangeText={(val) => {
                setPassword(val);
                if (error) setError('');
              }}
              placeholder="Enter your current password"
              secureTextEntry
              textContentType="password"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleDeletePress}
            />

            {error ? (
              <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
            ) : null}

            <PrimaryButton
              title="Permanently Delete Account"
              variant="danger"
              onPress={handleDeletePress}
              loading={deleting}
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SkiBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  sectionCard: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  actionStack: {
    gap: 10,
    marginTop: 4,
  },
  warningText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 14,
    marginBottom: 6,
  },
});
