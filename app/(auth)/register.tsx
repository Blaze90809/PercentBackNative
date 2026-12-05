import { Link, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Card, LabeledInput, PrimaryButton, usePalette } from '@/components/ui/form-primitives';
import { SkiBackground } from '@/components/ui/ski-background';
import { useAuth } from '@/context/auth-context';
import { ApiError, PRIVACY_POLICY_URL } from '@/lib/api';
import { validateEmail } from '@/lib/race-utils';

export default function RegisterScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await signUp(email, password);
      Alert.alert('Account Created', 'Your account is ready. Please sign in.', [
        { text: 'OK', onPress: () => router.replace('/login') },
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.message) {
        setError(err.message);
      } else {
        setError('Failed to register. Please try a different email.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SkiBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <Card>
          <Text style={[styles.heading, { color: palette.text }]}>Register</Text>

          <LabeledInput
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            returnKeyType="next"
          />

          <LabeledInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            helperText="Must be at least 8 characters."
            secureTextEntry
            textContentType="newPassword"
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />

          {error ? (
            <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
          ) : null}

          <View style={styles.buttonContainer}>
            <PrimaryButton title="Register" onPress={handleSubmit} loading={submitting} />
          </View>

          <Link href="/login" replace asChild>
            <Pressable hitSlop={8}>
              <Text style={[styles.linkText, { color: palette.primary }]}>
                Already have an account? Sign In
              </Text>
            </Pressable>
          </Link>

          <Pressable
            onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}
            hitSlop={8}
            style={styles.privacyLinkWrapper}>
            <Text style={[styles.privacyLinkText, { color: palette.mutedText }]}>
              Privacy Policy
            </Text>
          </Pressable>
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    marginBottom: 10,
  },
  buttonContainer: {
    marginTop: 6,
    marginBottom: 16,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  privacyLinkWrapper: {
    marginTop: 14,
    alignItems: 'center',
  },
  privacyLinkText: {
    fontSize: 12,
    textDecorationLine: 'underline',
  },
});
