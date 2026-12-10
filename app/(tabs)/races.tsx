import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card, LabeledInput, PrimaryButton, usePalette } from '@/components/ui/form-primitives';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { SkiBackground } from '@/components/ui/ski-background';
import { useAuth } from '@/context/auth-context';
import { ApiError, deleteRaceApi, getRacesApi, updateRaceApi } from '@/lib/api';
import {
  calculatePercentBack,
  formatDateYYYYMMDD,
  formatTime,
  isUserTimeFasterThanWinner,
  parseDateLocal,
  type Race,
} from '@/lib/race-utils';

type SortKey = 'RaceDate' | 'RaceName' | 'RaceDistance' | 'PercentBack';
type SortDirection = 'asc' | 'desc';

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'RaceDate', label: 'Date' },
  { key: 'RaceName', label: 'Name' },
  { key: 'RaceDistance', label: 'Distance' },
  { key: 'PercentBack', label: '% Back' },
];

export default function RacesScreen() {
  const palette = usePalette();
  const { token } = useAuth();

  const [races, setRaces] = useState<Race[]>([]);
  const [filterText, setFilterText] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({
    key: 'RaceDate',
    direction: 'desc',
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Edit modal state
  const [editingRace, setEditingRace] = useState<Race | null>(null);
  const [editRaceName, setEditRaceName] = useState('');
  const [editRaceDate, setEditRaceDate] = useState('');
  const [showEditDatePicker, setShowEditDatePicker] = useState(false);
  const [editRaceDistance, setEditRaceDistance] = useState('');
  const [editUserRaceTime, setEditUserRaceTime] = useState('');
  const [editFirstPlaceTime, setEditFirstPlaceTime] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchRaces = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const data = await getRacesApi(token);
        setRaces(data);
      } catch {
        setError('Failed to fetch races');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useFocusEffect(
    useCallback(() => {
      void fetchRaces(false);
    }, [fetchRaces])
  );

  const handleSort = (key: SortKey) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key, direction: key === 'RaceDate' ? 'desc' : 'asc' };
    });
  };

  const handleOpenEdit = (race: Race) => {
    setEditingRace(race);
    setEditRaceName(race.RaceName);
    setEditRaceDate(race.RaceDate);
    setShowEditDatePicker(false);
    setEditRaceDistance(String(race.RaceDistance));
    setEditUserRaceTime('');
    setEditFirstPlaceTime('');
    setEditError('');
  };

  const handleCloseEdit = () => {
    if (savingEdit) return;
    setEditingRace(null);
    setShowEditDatePicker(false);
    setEditError('');
  };

  const editPickerDate = useMemo(
    () => parseDateLocal(editRaceDate) ?? new Date(),
    [editRaceDate]
  );

  const recalculatedPercentBack = useMemo(
    () => calculatePercentBack(editUserRaceTime, editFirstPlaceTime),
    [editUserRaceTime, editFirstPlaceTime]
  );

  const editFasterThanWinner = useMemo(
    () => isUserTimeFasterThanWinner(editUserRaceTime, editFirstPlaceTime),
    [editUserRaceTime, editFirstPlaceTime]
  );

  const handleEditDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowEditDatePicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      setEditRaceDate(formatDateYYYYMMDD(selectedDate));
    }
  };

  const handleSaveEdit = async () => {
    if (!editingRace || !token) return;
    setEditError('');

    const trimmedName = editRaceName.trim();
    if (!trimmedName) {
      setEditError('Please enter a race name.');
      return;
    }

    const trimmedDate = editRaceDate.trim();
    if (!trimmedDate || !parseDateLocal(trimmedDate)) {
      setEditError('Please enter a valid race date (YYYY-MM-DD).');
      return;
    }

    const parsedDistance = Number.parseFloat(editRaceDistance);
    if (Number.isNaN(parsedDistance) || parsedDistance <= 0) {
      setEditError('Please enter a valid race distance in km.');
      return;
    }

    const hasUserTime = editUserRaceTime.trim() !== '';
    const hasFirstPlaceTime = editFirstPlaceTime.trim() !== '';
    let nextPercentBack = Number(editingRace.PercentBack);

    if (hasUserTime || hasFirstPlaceTime) {
      if (isUserTimeFasterThanWinner(editUserRaceTime, editFirstPlaceTime)) {
        setEditError("Your race time cannot be faster than the first place finisher's time.");
        return;
      }
      if (recalculatedPercentBack === null) {
        setEditError(
          'Please enter both valid race times (MM:SS or HH:MM:SS) to recalculate percent back.'
        );
        return;
      }
      nextPercentBack = recalculatedPercentBack;
    }

    setSavingEdit(true);
    try {
      const payload = {
        raceName: trimmedName,
        raceDate: trimmedDate,
        raceDistance: parsedDistance,
        percentBack: nextPercentBack,
      };

      const updated = await updateRaceApi(token, editingRace.ID, payload);
      const nextRace: Race =
        updated && updated.ID
          ? updated
          : {
              ...editingRace,
              RaceName: payload.raceName,
              RaceDate: payload.raceDate,
              RaceDistance: payload.raceDistance,
              PercentBack: payload.percentBack,
            };

      setRaces((prev) => prev.map((r) => (r.ID === editingRace.ID ? nextRace : r)));
      setEditingRace(null);
      setShowEditDatePicker(false);
    } catch (err) {
      if (err instanceof ApiError && err.message) {
        setEditError(err.message);
      } else {
        setEditError('Failed to update race');
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteConfirm = (race: Race) => {
    Alert.alert(
      'Delete Race',
      `Are you sure you want to delete "${race.RaceName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void executeDelete(race.ID);
          },
        },
      ]
    );
  };

  const executeDelete = async (id: string) => {
    if (!token) return;
    setDeletingId(id);
    setError('');
    try {
      await deleteRaceApi(token, id);
      setRaces((prev) => prev.filter((r) => r.ID !== id));
    } catch {
      setError('Failed to delete race');
    } finally {
      setDeletingId(null);
    }
  };

  const displayedRaces = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    const filtered = query
      ? races.filter((race) => race.RaceName.toLowerCase().includes(query))
      : [...races];

    filtered.sort((a, b) => {
      const { key, direction } = sortConfig;
      let comparison = 0;

      if (key === 'RaceDate') {
        const timeA = parseDateLocal(a.RaceDate)?.getTime() ?? 0;
        const timeB = parseDateLocal(b.RaceDate)?.getTime() ?? 0;
        comparison = timeA - timeB;
      } else if (key === 'RaceName') {
        comparison = a.RaceName.localeCompare(b.RaceName);
      } else {
        comparison = Number(a[key]) - Number(b[key]);
      }

      return direction === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [races, filterText, sortConfig]);

  const renderItem = ({ item }: { item: Race }) => {
    const isDeleting = deletingId === item.ID;
    return (
      <Card style={styles.raceCard}>
        <View style={styles.raceHeader}>
          <Text style={[styles.raceName, { color: palette.text }]} numberOfLines={2}>
            {item.RaceName}
          </Text>
          <View
            style={[
              styles.percentBadge,
              { backgroundColor: palette.background, borderColor: palette.border },
            ]}>
            <Text style={[styles.percentText, { color: palette.primary }]}>
              {Number(item.PercentBack).toFixed(2)}%
            </Text>
          </View>
        </View>

        <View style={styles.raceMetaRow}>
          <Text style={[styles.metaText, { color: palette.mutedText }]}>
            {item.RaceDate}  •  {item.RaceDistance} km
          </Text>

          <View style={styles.actionButtons}>
            <Pressable
              onPress={() => handleOpenEdit(item)}
              disabled={isDeleting}
              hitSlop={8}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  borderColor: palette.primary,
                  opacity: isDeleting ? 0.5 : pressed ? 0.7 : 1,
                },
              ]}>
              <IconSymbol name="pencil" size={16} color={palette.primary} />
              <Text style={[styles.actionText, { color: palette.primary }]}>Edit</Text>
            </Pressable>

            <Pressable
              onPress={() => handleDeleteConfirm(item)}
              disabled={isDeleting}
              hitSlop={8}
              style={({ pressed }) => [
                styles.actionButton,
                {
                  borderColor: palette.danger,
                  opacity: isDeleting ? 0.5 : pressed ? 0.7 : 1,
                },
              ]}>
              {isDeleting ? (
                <ActivityIndicator size="small" color={palette.danger} />
              ) : (
                <>
                  <IconSymbol name="trash" size={16} color={palette.danger} />
                  <Text style={[styles.actionText, { color: palette.danger }]}>Delete</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <SkiBackground>
      <View style={styles.controls}>
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}>
          <IconSymbol name="magnifyingglass" size={18} color={palette.mutedText} />
          <TextInput
            value={filterText}
            onChangeText={setFilterText}
            placeholder="Filter by Race Name"
            placeholderTextColor={palette.mutedText}
            style={[styles.searchInput, { color: palette.text }]}
            autoCorrect={false}
          />
          {filterText.length > 0 ? (
            <Pressable onPress={() => setFilterText('')} hitSlop={8}>
              <IconSymbol name="xmark.circle.fill" size={18} color={palette.mutedText} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.sortRow}>
          {SORT_OPTIONS.map((option) => {
            const active = sortConfig.key === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => handleSort(option.key)}
                style={[
                  styles.sortChip,
                  {
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.sortChipText,
                    { color: active ? palette.primaryText : palette.text },
                  ]}>
                  {option.label}
                </Text>
                {active ? (
                  <IconSymbol
                    name={sortConfig.direction === 'asc' ? 'arrow.up' : 'arrow.down'}
                    size={13}
                    color={palette.primaryText}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <Card style={styles.errorRow}>
            <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
            <PrimaryButton title="Retry" variant="outline" onPress={() => void fetchRaces(false)} />
          </Card>
        ) : null}
      </View>

      {loading && races.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={palette.primary} />
        </View>
      ) : (
        <FlatList
          data={displayedRaces}
          keyExtractor={(item) => item.ID}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void fetchRaces(true)}
              tintColor={palette.primary}
            />
          }
          ListEmptyComponent={
            <Card style={styles.emptyState}>
              <Text style={[styles.emptyTitle, { color: palette.text }]}>
                {races.length === 0 ? 'No races yet' : 'No matching races'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: palette.mutedText }]}>
                {races.length === 0
                  ? 'Add your first race on the Input tab.'
                  : 'Try clearing your search filter.'}
              </Text>
            </Card>
          }
        />
      )}

      <Modal
        visible={editingRace !== null}
        animationType="slide"
        transparent
        onRequestClose={handleCloseEdit}>
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrapper}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <Card style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: palette.text }]}>Edit Race</Text>
                <Pressable onPress={handleCloseEdit} disabled={savingEdit} hitSlop={8}>
                  <IconSymbol name="xmark.circle.fill" size={24} color={palette.mutedText} />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                keyboardShouldPersistTaps="handled">
                <LabeledInput
                  label="Race Name"
                  value={editRaceName}
                  onChangeText={setEditRaceName}
                  placeholder="e.g. Birkie Skate"
                />

                {Platform.OS === 'web' ? (
                  <LabeledInput
                    label="Race Date"
                    value={editRaceDate}
                    onChangeText={setEditRaceDate}
                    placeholder="YYYY-MM-DD"
                  />
                ) : (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.label, { color: palette.text }]}>Race Date</Text>
                    <Pressable
                      onPress={() => setShowEditDatePicker((prev) => !prev)}
                      style={[
                        styles.dateButton,
                        {
                          backgroundColor: palette.inputBackground,
                          borderColor: palette.border,
                        },
                      ]}>
                      <Text style={[styles.dateText, { color: palette.text }]}>{editRaceDate}</Text>
                      <IconSymbol name="calendar" size={18} color={palette.mutedText} />
                    </Pressable>

                    {showEditDatePicker ? (
                      <View style={styles.pickerContainer}>
                        <DateTimePicker
                          value={editPickerDate}
                          mode="date"
                          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                          onChange={handleEditDateChange}
                        />
                        {Platform.OS === 'ios' ? (
                          <Pressable
                            onPress={() => setShowEditDatePicker(false)}
                            style={styles.doneButton}>
                            <Text style={[styles.doneButtonText, { color: palette.primary }]}>
                              Done
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                )}

                <LabeledInput
                  label="Race Distance (km)"
                  value={editRaceDistance}
                  onChangeText={setEditRaceDistance}
                  placeholder="e.g. 50"
                  keyboardType="decimal-pad"
                />

                <View style={[styles.divider, { backgroundColor: palette.border }]} />

                <Text style={[styles.sectionTitle, { color: palette.text }]}>
                  Recalculate Percent Back (Optional)
                </Text>
                <Text style={[styles.sectionHint, { color: palette.mutedText }]}>
                  Leave times blank to keep the current value, or enter both times to recalculate.
                </Text>

                <View
                  style={[
                    styles.previewBox,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                  ]}>
                  <Text style={[styles.previewLabel, { color: palette.mutedText }]}>
                    {recalculatedPercentBack !== null
                      ? 'New Percent Back'
                      : 'Current Percent Back'}
                  </Text>
                  <Text style={[styles.previewValue, { color: palette.primary }]}>
                    {recalculatedPercentBack !== null
                      ? `${recalculatedPercentBack.toFixed(2)}%`
                      : editingRace
                        ? `${Number(editingRace.PercentBack).toFixed(2)}%`
                        : ''}
                  </Text>
                </View>

                <LabeledInput
                  label="Your Race Time (MM:SS or HH:MM:SS)"
                  value={editUserRaceTime}
                  onChangeText={(value) => setEditUserRaceTime(formatTime(value))}
                  placeholder="e.g. 2:45:12"
                  keyboardType="number-pad"
                />

                <LabeledInput
                  label="First Place Finisher Time (MM:SS or HH:MM:SS)"
                  value={editFirstPlaceTime}
                  onChangeText={(value) => setEditFirstPlaceTime(formatTime(value))}
                  placeholder="e.g. 2:05:30"
                  keyboardType="number-pad"
                />

                {editError ? (
                  <Text style={[styles.editErrorText, { color: palette.danger }]}>{editError}</Text>
                ) : editFasterThanWinner ? (
                  <Text style={[styles.editErrorText, { color: palette.danger }]}>
                    Your race time cannot be faster than the first place finisher&apos;s time.
                  </Text>
                ) : null}
              </ScrollView>

              <View style={styles.modalActions}>
                <View style={styles.modalActionItem}>
                  <PrimaryButton
                    title="Cancel"
                    variant="outline"
                    onPress={handleCloseEdit}
                    disabled={savingEdit}
                  />
                </View>
                <View style={styles.modalActionItem}>
                  <PrimaryButton
                    title="Save"
                    onPress={() => void handleSaveEdit()}
                    loading={savingEdit}
                  />
                </View>
              </View>
            </Card>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SkiBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controls: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
  },
  sortRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  sortChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorRow: {
    gap: 8,
  },
  errorText: {
    fontSize: 14,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
    paddingTop: 6,
    gap: 12,
    paddingBottom: 28,
  },
  raceCard: {
    padding: 14,
  },
  raceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  raceName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  percentBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  percentText: {
    fontSize: 15,
    fontWeight: '700',
  },
  raceMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaText: {
    fontSize: 14,
    flexShrink: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  modalKeyboardWrapper: {
    width: '100%',
    maxHeight: '90%',
  },
  modalCard: {
    maxHeight: '100%',
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalScrollContent: {
    paddingBottom: 6,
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
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionHint: {
    fontSize: 13,
    marginBottom: 10,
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
  editErrorText: {
    fontSize: 14,
    marginBottom: 6,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalActionItem: {
    flex: 1,
  },
});
