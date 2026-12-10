import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import React, { useMemo, useState } from 'react';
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
import { IconSymbol } from '@/components/ui/icon-symbol';
import { SkiBackground } from '@/components/ui/ski-background';
import { useAuth } from '@/context/auth-context';
import { ApiError, createRaceApi } from '@/lib/api';
import {
  calculatePercentBack,
  formatDateYYYYMMDD,
  formatTime,
  isUserTimeFasterThanWinner,
  parseDateLocal,
} from '@/lib/race-utils';

export default function RaceInputScreen() {
  const palette = usePalette();
  const { token } = useAuth();

  const [raceName, setRaceName] = useState('');
  const [raceDate, setRaceDate] = useState(() => formatDateYYYYMMDD(new Date()));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [raceDistance, setRaceDistance] = useState('');
  const [userRaceTime, setUserRaceTime] = useState('');
  const [firstPlaceTime, setFirstPlaceTime] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const previewPercentBack = useMemo(
    () => calculatePercentBack(userRaceTime, firstPlaceTime),
    [userRaceTime, firstPlaceTime]
  );

  const fasterThanWinner = useMemo(
    () => isUserTimeFasterThanWinner(userRaceTime, firstPlaceTime),
    [userRaceTime, firstPlaceTime]
  );

  const pickerDate = useMemo(() => parseDateLocal(raceDate) ?? new Date(), [raceDate]);

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      setRaceDate(formatDateYYYYMMDD(selectedDate));
    }
  };

  const handleSubmit = async () => {
    setError('');
    setSuccess('');

    if (!raceName.trim()) {
      setError('Please enter a race name.');
      return;
    }

    if (!raceDate.trim() || !parseDateLocal(raceDate)) {
      setError('Please enter a valid race date (YYYY-MM-DD).');
      return;
    }

    const parsedDistance = Number.parseFloat(raceDistance);
    if (Number.isNaN(parsedDistance) || parsedDistance <= 0) {
      setError('Please enter a valid race distance in km.');
      return;
    }

    if (isUserTimeFasterThanWinner(userRaceTime, firstPlaceTime)) {
      setError("Your race time cannot be faster than the first place finisher's time.");
      return;
    }

    const calculatedPercentBack = calculatePercentBack(userRaceTime, firstPlaceTime);
    if (calculatedPercentBack === null) {
      setError('Please enter valid race times (MM:SS or HH:MM:SS).');
      return;
    }

    if (!token) {
      setError('You must be signed in to add a race.');
      return;
    }

    setSubmitting(true);
    try {
      await createRaceApi(token, {
        raceName: raceName.trim(),
        raceDate: raceDate.trim(),
        raceDistance: parsedDistance,
        percentBack: calculatedPercentBack,
      });

      setSuccess('Race created successfully!');
      setRaceName('');
      setRaceDate(formatDateYYYYMMDD(new Date()));
      setRaceDistance('');
      setUserRaceTime('');
      setFirstPlaceTime('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        setError(err.message);
      } else {
        setError('Failed to create race');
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
          <Text style={[styles.heading, { color: palette.text }]}>Add New Race</Text>

          <LabeledInput
            label="Race Name"
            value={raceName}
            onChangeText={(value) => {
              setRaceName(value);
              if (success) setSuccess('');
            }}
            placeholder="e.g. Birkie Skate"
            returnKeyType="next"
          />

          {Platform.OS === 'web' ? (
            <LabeledInput
              label="Race Date"
              value={raceDate}
              onChangeText={setRaceDate}
              placeholder="YYYY-MM-DD"
            />
          ) : (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.text }]}>Race Date</Text>
              <Pressable
                onPress={() => setShowDatePicker((prev) => !prev)}
                style={[
                  styles.dateButton,
                  {
                    backgroundColor: palette.inputBackground,
                    borderColor: palette.border,
                  },
                ]}>
                <Text style={[styles.dateText, { color: palette.text }]}>{raceDate}</Text>
                <IconSymbol name="calendar" size={18} color={palette.mutedText} />
              </Pressable>

              {showDatePicker ? (
                <View style={styles.pickerContainer}>
                  <DateTimePicker
                    value={pickerDate}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={handleDateChange}
                  />
                  {Platform.OS === 'ios' ? (
                    <Pressable
                      onPress={() => setShowDatePicker(false)}
                      style={styles.doneButton}>
                      <Text style={[styles.doneButtonText, { color: palette.primary }]}>Done</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          )}

          <LabeledInput
            label="Race Distance (km)"
            value={raceDistance}
            onChangeText={setRaceDistance}
            placeholder="e.g. 50"
            keyboardType="decimal-pad"
          />

          <LabeledInput
            label="Your Race Time (MM:SS or HH:MM:SS)"
            value={userRaceTime}
            onChangeText={(value) => setUserRaceTime(formatTime(value))}
            placeholder="e.g. 2:45:12"
            keyboardType="number-pad"
          />

          <LabeledInput
            label="First Place Finisher Time (MM:SS or HH:MM:SS)"
            value={firstPlaceTime}
            onChangeText={(value) => setFirstPlaceTime(formatTime(value))}
            placeholder="e.g. 2:05:30"
            keyboardType="number-pad"
          />

          {previewPercentBack !== null ? (
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                },
              ]}>
              <Text style={[styles.previewLabel, { color: palette.mutedText }]}>
                Calculated Percent Back
              </Text>
              <Text style={[styles.previewValue, { color: palette.primary }]}>
                {previewPercentBack.toFixed(2)}%
              </Text>
            </View>
          ) : fasterThanWinner && !error ? (
            <Text style={[styles.feedbackText, { color: palette.danger }]}>
              Your race time cannot be faster than the first place finisher&apos;s time.
            </Text>
          ) : null}

          {error ? (
            <Text style={[styles.feedbackText, { color: palette.danger }]}>{error}</Text>
          ) : null}
          {success ? (
            <Text style={[styles.feedbackText, { color: palette.success }]}>{success}</Text>
          ) : null}

          <View style={styles.submitWrapper}>
            <PrimaryButton title="Add Race" onPress={handleSubmit} loading={submitting} />
          </View>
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
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 16,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  dateButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 16,
  },
  pickerContainer: {
    marginTop: 8,
  },
  doneButton: {
    alignSelf: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  previewValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  feedbackText: {
    fontSize: 14,
    marginBottom: 10,
  },
  submitWrapper: {
    marginTop: 6,
  },
});
