import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Card, PrimaryButton, usePalette } from '@/components/ui/form-primitives';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { SkiBackground } from '@/components/ui/ski-background';
import { useAuth } from '@/context/auth-context';
import { deleteRaceApi, getRacesApi } from '@/lib/api';
import { parseDateLocal, type Race } from '@/lib/race-utils';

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

          <Pressable
            onPress={() => handleDeleteConfirm(item)}
            disabled={isDeleting}
            hitSlop={8}
            style={({ pressed }) => [
              styles.deleteButton,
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
                <Text style={[styles.deleteText, { color: palette.danger }]}>Delete</Text>
              </>
            )}
          </Pressable>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaText: {
    fontSize: 14,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  deleteText: {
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
});
