import { Link, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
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
import { useAuth } from '@/context/auth-context';
import { ApiError, PRIVACY_POLICY_URL } from '@/lib/api';

export default function LoginScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await signIn(email, password);
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
      } else {
        setError('Invalid email or password');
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
          <Text style={styles.appTitle}>Percent Back</Text>
          <Card>
          <Text style={[styles.heading, { color: palette.text }]}>Login</Text>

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
            placeholder="Enter your password"
            secureTextEntry
            textContentType="password"
            autoComplete="password"
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />

          {error ? (
            <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
          ) : null}

          <View style={styles.buttonContainer}>
            <PrimaryButton title="Sign In" onPress={handleSubmit} loading={submitting} />
          </View>

          <View style={styles.linksRow}>
            <Link href="/forgot-password" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.linkText, { color: palette.primary }]}>Forgot password?</Text>
              </Pressable>
            </Link>
            <Link href="/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.linkText, { color: palette.primary }]}>Sign Up</Text>
              </Pressable>
            </Link>
          </View>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: palette.border }]} />
            <Text style={[styles.dividerText, { color: palette.mutedText }]}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: palette.border }]} />
          </View>

          <PrimaryButton
            title="Calculate a Race"
            variant="outline"
            onPress={() => router.push('/calculator')}
          />
          <Text style={[styles.calculatorHint, { color: palette.mutedText }]}>
            No account required
          </Text>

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
  appTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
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
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '500',
  },
  calculatorHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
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
