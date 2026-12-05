import { Link } from 'expo-router';
import React, { useState } from 'react';
import {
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
import { forgotPasswordApi } from '@/lib/api';
import { validateEmail } from '@/lib/race-utils';

export default function ForgotPasswordScreen() {
  const palette = usePalette();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      setMessage('');
      return;
    }

    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await forgotPasswordApi(email);
      setMessage('A password reset link has been sent to your email address.');
    } catch {
      setError('Error sending password reset email. Please try again.');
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
          <Text style={[styles.heading, { color: palette.text }]}>Forgot Password</Text>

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
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />

          {message ? (
            <Text style={[styles.feedbackText, { color: palette.success }]}>{message}</Text>
          ) : null}
          {error ? (
            <Text style={[styles.feedbackText, { color: palette.danger }]}>{error}</Text>
          ) : null}

          <View style={styles.buttonContainer}>
            <PrimaryButton title="Send Reset Link" onPress={handleSubmit} loading={submitting} />
          </View>

          <Link href="/login" replace asChild>
            <Pressable hitSlop={8}>
              <Text style={[styles.linkText, { color: palette.primary }]}>Back to Login</Text>
            </Pressable>
          </Link>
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
  feedbackText: {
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
});
