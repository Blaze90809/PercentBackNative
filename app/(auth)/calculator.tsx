import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Keyboard,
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
import {
  calculatePercentBack,
  formatDurationSeconds,
  formatTime,
  isUserTimeFasterThanWinner,
  parseTimeToSeconds,
} from '@/lib/race-utils';

const EXAMPLE_USER_TIME = '2:45:12';
const EXAMPLE_WINNER_TIME = '2:05:30';

interface CalculationResult {
  percentBack: number;
  diffSeconds: number;
}

export default function CalculatorScreen() {
  const palette = usePalette();
  const router = useRouter();

  const [userRaceTime, setUserRaceTime] = useState('');
  const [firstPlaceTime, setFirstPlaceTime] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<CalculationResult | null>(null);

  const handleUserTimeChange = (value: string) => {
    setUserRaceTime(formatTime(value));
    if (error) setError('');
    if (result !== null) setResult(null);
  };

  const handleWinnerTimeChange = (value: string) => {
    setFirstPlaceTime(formatTime(value));
    if (error) setError('');
    if (result !== null) setResult(null);
  };

  const handleTryExample = () => {
    setUserRaceTime(EXAMPLE_USER_TIME);
    setFirstPlaceTime(EXAMPLE_WINNER_TIME);
    setError('');
    setResult(null);
  };

  const handleCalculate = () => {
    Keyboard.dismiss();
    setError('');

    if (isUserTimeFasterThanWinner(userRaceTime, firstPlaceTime)) {
      setResult(null);
      setError("Your race time cannot be faster than the first place finisher's time.");
      return;
    }

    const percentBack = calculatePercentBack(userRaceTime, firstPlaceTime);
    if (percentBack === null) {
      setResult(null);
      setError('Please enter valid race times (MM:SS or HH:MM:SS).');
      return;
    }

    const diffSeconds =
      parseTimeToSeconds(userRaceTime) - parseTimeToSeconds(firstPlaceTime);
    setResult({ percentBack, diffSeconds });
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
            <View style={styles.headerRow}>
              <Text style={[styles.heading, { color: palette.text }]}>Race Calculator</Text>
              <Pressable onPress={handleTryExample} hitSlop={8}>
                <Text style={[styles.exampleLink, { color: palette.primary }]}>Try example</Text>
              </Pressable>
            </View>

            <Text style={[styles.subtitle, { color: palette.mutedText }]}>
              Enter your finish time and the winner&apos;s time to calculate your percent back.
            </Text>

            <LabeledInput
              label="Your Race Time (MM:SS or HH:MM:SS)"
              value={userRaceTime}
              onChangeText={handleUserTimeChange}
              placeholder="e.g. 2:45:12"
              keyboardType="number-pad"
              returnKeyType="next"
            />

            <LabeledInput
              label="First Place Finisher Time (MM:SS or HH:MM:SS)"
              value={firstPlaceTime}
              onChangeText={handleWinnerTimeChange}
              placeholder="e.g. 2:05:30"
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={handleCalculate}
            />

            {error ? (
              <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
            ) : null}

            <View style={styles.buttonContainer}>
              <PrimaryButton title="Calculate" onPress={handleCalculate} />
            </View>

            {result !== null ? (
              <View
                style={[
                  styles.resultBox,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.primary,
                  },
                ]}>
                <Text style={[styles.resultLabel, { color: palette.mutedText }]}>
                  PERCENT BACK
                </Text>
                <Text style={[styles.resultValue, { color: palette.primary }]}>
                  {result.percentBack.toFixed(2)}%
                </Text>
                <Text style={[styles.resultMeta, { color: palette.mutedText }]}>
                  {result.diffSeconds === 0
                    ? 'First place — same time as the winner!'
                    : `+${formatDurationSeconds(result.diffSeconds)} behind first place`}
                </Text>
              </View>
            ) : null}
          </Card>

          <Card style={styles.ctaCard}>
            <Text style={[styles.ctaTitle, { color: palette.text }]}>
              Create a free account to track multiple races over time.
            </Text>
            <Text style={[styles.ctaSubtitle, { color: palette.mutedText }]}>
              Save your race history, filter by season, and chart your percent back trend.
            </Text>
            <View style={styles.ctaButtonContainer}>
              <PrimaryButton
                title="Create Free Account"
                variant={result !== null ? 'primary' : 'outline'}
                onPress={() => router.push('/register')}
              />
            </View>
            <Link href="/login" replace asChild>
              <Pressable hitSlop={8}>
                <Text style={[styles.signInLink, { color: palette.primary }]}>
                  Already have an account? Sign In
                </Text>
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
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
  },
  exampleLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    marginBottom: 10,
  },
  buttonContainer: {
    marginTop: 4,
  },
  resultBox: {
    marginTop: 16,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 4,
  },
  resultMeta: {
    fontSize: 13,
    textAlign: 'center',
  },
  ctaCard: {
    alignItems: 'stretch',
  },
  ctaTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  ctaSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 14,
  },
  ctaButtonContainer: {
    marginBottom: 12,
  },
  signInLink: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
});
