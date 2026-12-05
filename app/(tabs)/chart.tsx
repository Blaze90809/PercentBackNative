import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { LineChart } from 'react-native-gifted-charts';

import { Card, PrimaryButton, usePalette } from '@/components/ui/form-primitives';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { SkiBackground } from '@/components/ui/ski-background';
import { useAuth } from '@/context/auth-context';
import { getRacesApi } from '@/lib/api';
import {
  buildChartDataWithTrend,
  formatShortDate,
  getSeason,
  getUniqueSeasons,
  parseDateLocal,
  type Race,
  type RaceChartPoint,
} from '@/lib/race-utils';

type ChartMode = 'fit' | 'scroll';

interface GiftedPointItem {
  value: number;
  label?: string;
  labelTextStyle?: { color: string; fontSize: number; width?: number };
}

const SCROLL_SPACING = 60;
const SCROLL_INITIAL_SPACING = 20;
const SCROLL_END_SPACING = 26;

function buildFitTickIndices(count: number, maxTicks = 5): Set<number> {
  const indices = new Set<number>();
  if (count <= 0) return indices;
  if (count <= maxTicks) {
    for (let i = 0; i < count; i++) indices.add(i);
    return indices;
  }

  indices.add(0);
  indices.add(count - 1);
  const step = (count - 1) / (maxTicks - 1);
  for (let i = 1; i < maxTicks - 1; i++) {
    indices.add(Math.round(i * step));
  }
  return indices;
}

export default function RaceChartScreen() {
  const palette = usePalette();
  const { token } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const chartScrollRef = useRef<{
    scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void;
  } | null>(null);

  const [originalRaces, setOriginalRaces] = useState<Race[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [filterRaceName, setFilterRaceName] = useState('');
  const [chartMode, setChartMode] = useState<ChartMode>('fit');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
        const sorted = [...data].sort((a, b) => {
          const timeA = parseDateLocal(a.RaceDate)?.getTime() ?? 0;
          const timeB = parseDateLocal(b.RaceDate)?.getTime() ?? 0;
          return timeA - timeB;
        });
        setOriginalRaces(sorted);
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

  const years = useMemo(() => getUniqueSeasons(originalRaces), [originalRaces]);

  const filteredRaces = useMemo(() => {
    let current = originalRaces;
    if (selectedYear !== null) {
      current = current.filter((race) => getSeason(race.RaceDate) === selectedYear);
    }
    const query = filterRaceName.trim().toLowerCase();
    if (query) {
      current = current.filter((race) => race.RaceName.toLowerCase().includes(query));
    }
    return current;
  }, [originalRaces, selectedYear, filterRaceName]);

  const { chartData, averagePercentBack } = useMemo(
    () => buildChartDataWithTrend(filteredRaces),
    [filteredRaces]
  );

  const clampedIndex =
    chartData.length === 0
      ? -1
      : selectedIndex === null
        ? chartData.length - 1
        : Math.min(Math.max(selectedIndex, 0), chartData.length - 1);
  const selectedRace: RaceChartPoint | null =
    clampedIndex >= 0 ? chartData[clampedIndex] : null;

  const chartWidth = Math.max(220, windowWidth - 112);

  const fitSpacing = useMemo(() => {
    if (chartData.length <= 1) return 60;
    const usableWidth = Math.max(80, chartWidth - 28);
    return usableWidth / (chartData.length - 1);
  }, [chartData.length, chartWidth]);

  const fitTickIndices = useMemo(
    () => buildFitTickIndices(chartData.length, chartWidth < 260 ? 3 : 4),
    [chartData.length, chartWidth]
  );

  const primarySeries: GiftedPointItem[] = useMemo(
    () =>
      chartData.map((race, index) => ({
        value: race.PercentBack,
        label:
          chartMode === 'scroll' || fitTickIndices.has(index)
            ? formatShortDate(race.RaceDate)
            : '',
      })),
    [chartData, chartMode, fitTickIndices]
  );

  const trendSeries: GiftedPointItem[] = useMemo(
    () =>
      chartData.map((race) => ({
        value: race.Trend,
      })),
    [chartData]
  );

  const maxChartValue = useMemo(() => {
    if (chartData.length === 0) return 10;
    const maxVal = Math.max(
      ...chartData.map((item) => Math.max(item.PercentBack, item.Trend))
    );
    return Math.max(5, Math.ceil((maxVal * 1.15) / 5) * 5);
  }, [chartData]);

  const scrollToPoint = useCallback(
    (index: number) => {
      if (chartMode !== 'scroll' || !chartScrollRef.current) return;
      const targetX = Math.max(
        0,
        SCROLL_INITIAL_SPACING + index * SCROLL_SPACING - chartWidth / 2
      );
      chartScrollRef.current.scrollTo({ x: targetX, animated: true });
    },
    [chartMode, chartWidth]
  );

  const handleStep = (delta: number) => {
    if (chartData.length === 0) return;
    const nextIndex = Math.min(Math.max(clampedIndex + delta, 0), chartData.length - 1);
    setSelectedIndex(nextIndex);
    scrollToPoint(nextIndex);
  };

  const handlePointerProps = useCallback(
    ({ pointerIndex }: { pointerIndex: number }) => {
      if (pointerIndex >= 0 && pointerIndex < chartData.length) {
        setSelectedIndex(pointerIndex);
      }
    },
    [chartData.length]
  );

  const handleReset = () => {
    setSelectedYear(null);
    setFilterRaceName('');
    setSelectedIndex(null);
  };

  const hasFilters = selectedYear !== null || filterRaceName.trim().length > 0;
  const trimmedSelectedName = selectedRace?.RaceName?.trim();

  return (
    <SkiBackground>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchRaces(true)}
            tintColor={palette.primary}
          />
        }>
        <Card>
          <View style={styles.headerRow}>
            <Text style={[styles.heading, { color: palette.text }]}>Percent Back Over Time</Text>
            {hasFilters ? (
              <Pressable onPress={handleReset} hitSlop={8}>
                <Text style={[styles.resetLink, { color: palette.primary }]}>Reset</Text>
              </Pressable>
            ) : null}
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
              <PrimaryButton
                title="Retry"
                variant="outline"
                onPress={() => void fetchRaces(false)}
              />
            </View>
          ) : null}

          <View
            style={[
              styles.searchContainer,
              { backgroundColor: palette.inputBackground, borderColor: palette.border },
            ]}>
            <IconSymbol name="magnifyingglass" size={18} color={palette.mutedText} />
            <TextInput
              value={filterRaceName}
              onChangeText={(value) => {
                setFilterRaceName(value);
                setSelectedIndex(null);
              }}
              placeholder="Filter by Race Name"
              placeholderTextColor={palette.mutedText}
              style={[styles.searchInput, { color: palette.text }]}
              autoCorrect={false}
            />
            {filterRaceName.length > 0 ? (
              <Pressable
                onPress={() => {
                  setFilterRaceName('');
                  setSelectedIndex(null);
                }}
                hitSlop={8}>
                <IconSymbol name="xmark.circle.fill" size={18} color={palette.mutedText} />
              </Pressable>
            ) : null}
          </View>

          {/* 1-Tap Season Chips */}
          {years.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.seasonChipsRow}>
              <Pressable
                onPress={() => {
                  setSelectedYear(null);
                  setSelectedIndex(null);
                }}
                style={[
                  styles.seasonChip,
                  {
                    backgroundColor:
                      selectedYear === null ? palette.primary : palette.inputBackground,
                    borderColor: selectedYear === null ? palette.primary : palette.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.seasonChipText,
                    { color: selectedYear === null ? palette.primaryText : palette.text },
                  ]}>
                  All Seasons
                </Text>
              </Pressable>

              {years.map((year) => {
                const active = selectedYear === year;
                return (
                  <Pressable
                    key={year}
                    onPress={() => {
                      setSelectedYear(active ? null : year);
                      setSelectedIndex(null);
                    }}
                    style={[
                      styles.seasonChip,
                      {
                        backgroundColor: active ? palette.primary : palette.inputBackground,
                        borderColor: active ? palette.primary : palette.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.seasonChipText,
                        { color: active ? palette.primaryText : palette.text },
                      ]}>
                      {year}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {averagePercentBack !== null ? (
            <View
              style={[
                styles.averageBanner,
                { backgroundColor: palette.background, borderColor: palette.border },
              ]}>
              <View>
                <Text style={[styles.averageLabel, { color: palette.mutedText }]}>
                  Average Percent Back
                </Text>
                <Text style={[styles.raceCountText, { color: palette.mutedText }]}>
                  {chartData.length} {chartData.length === 1 ? 'race' : 'races'}
                </Text>
              </View>
              <Text style={[styles.averageValue, { color: palette.text }]}>
                {averagePercentBack}%
              </Text>
            </View>
          ) : null}

          {loading && originalRaces.length === 0 ? (
            <View style={styles.chartPlaceholder}>
              <ActivityIndicator size="large" color={palette.primary} />
            </View>
          ) : chartData.length === 0 ? (
            <View style={styles.chartPlaceholder}>
              <Text style={[styles.emptyText, { color: palette.mutedText }]}>
                {originalRaces.length === 0
                  ? 'Add races to see your progress over time.'
                  : 'No races match your current filters.'}
              </Text>
            </View>
          ) : (
            <View style={styles.chartSection}>
              {/* Mode Toggle + Legend */}
              <View style={styles.toolbarRow}>
                <View
                  style={[
                    styles.segmentedControl,
                    { backgroundColor: palette.background, borderColor: palette.border },
                  ]}>
                  <Pressable
                    onPress={() => setChartMode('fit')}
                    style={[
                      styles.segmentButton,
                      chartMode === 'fit' && { backgroundColor: palette.primary },
                    ]}>
                    <Text
                      style={[
                        styles.segmentText,
                        { color: chartMode === 'fit' ? palette.primaryText : palette.text },
                      ]}>
                      Fit All
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setChartMode('scroll')}
                    style={[
                      styles.segmentButton,
                      chartMode === 'scroll' && { backgroundColor: palette.primary },
                    ]}>
                    <Text
                      style={[
                        styles.segmentText,
                        { color: chartMode === 'scroll' ? palette.primaryText : palette.text },
                      ]}>
                      Scroll
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.legendRow}>
                  <View style={styles.legendItem}>
                    <View
                      style={[styles.legendLine, { backgroundColor: palette.chartPrimary }]}
                    />
                    <Text style={[styles.legendText, { color: palette.mutedText }]}>% Back</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View
                      style={[styles.legendLineDashed, { borderColor: palette.chartTrend }]}
                    />
                    <Text style={[styles.legendText, { color: palette.mutedText }]}>Trend</Text>
                  </View>
                </View>
              </View>

              <View style={styles.chartWrapper}>
                {chartMode === 'fit' ? (
                  <LineChart
                    key={`fit-${selectedYear ?? 'all'}-${chartData.length}`}
                    data={primarySeries}
                    data2={trendSeries}
                    width={chartWidth}
                    height={220}
                    spacing={fitSpacing}
                    initialSpacing={14}
                    endSpacing={14}
                    disableScroll
                    maxValue={maxChartValue}
                    noOfSections={5}
                    curved
                    color1={palette.chartPrimary}
                    color2={palette.chartTrend}
                    thickness1={2.5}
                    thickness2={2}
                    strokeDashArray2={[6, 4]}
                    showDataPointOnFocus={chartData.length > 18}
                    dataPointsColor1={palette.chartPrimary}
                    dataPointsRadius1={3.5}
                    hideDataPoints2
                    focusEnabled
                    unFocusOnPressOut={false}
                    focusedDataPointIndex={clampedIndex}
                    focusedDataPointColor={palette.primary}
                    focusedDataPointRadius={6}
                    showStripOnFocus
                    stripColor={palette.primary}
                    stripOpacity={0.45}
                    stripWidth={1.5}
                    onFocus={(_item: unknown, index: number) => {
                      if (typeof index === 'number' && index >= 0 && index < chartData.length) {
                        setSelectedIndex(index);
                      }
                    }}
                    rulesType="dashed"
                    rulesColor={palette.border}
                    xAxisColor={palette.border}
                    yAxisColor={palette.border}
                    yAxisTextStyle={{ color: palette.mutedText, fontSize: 11 }}
                    xAxisLabelTextStyle={{
                      color: palette.mutedText,
                      fontSize: 10,
                      width: 52,
                    }}
                    labelsExtraHeight={10}
                    getPointerProps={handlePointerProps}
                    pointerConfig={{
                      activatePointersInstantlyOnTouch: true,
                      hidePointers: true,
                      showPointerStrip: false,
                    }}
                  />
                ) : (
                  <LineChart
                    key={`scroll-${selectedYear ?? 'all'}-${chartData.length}`}
                    scrollRef={chartScrollRef}
                    data={primarySeries}
                    data2={trendSeries}
                    width={chartWidth}
                    height={220}
                    spacing={SCROLL_SPACING}
                    initialSpacing={SCROLL_INITIAL_SPACING}
                    endSpacing={SCROLL_END_SPACING}
                    nestedScrollEnabled
                    showScrollIndicator
                    scrollToEnd
                    scrollAnimation={false}
                    maxValue={maxChartValue}
                    noOfSections={5}
                    curved
                    color1={palette.chartPrimary}
                    color2={palette.chartTrend}
                    thickness1={2.5}
                    thickness2={2}
                    strokeDashArray2={[6, 4]}
                    dataPointsColor1={palette.chartPrimary}
                    dataPointsRadius1={5}
                    hideDataPoints2
                    focusEnabled
                    unFocusOnPressOut={false}
                    focusedDataPointIndex={clampedIndex}
                    focusedDataPointColor={palette.primary}
                    focusedDataPointRadius={7}
                    showStripOnFocus
                    stripColor={palette.primary}
                    stripOpacity={0.35}
                    stripWidth={1.5}
                    onFocus={(_item: unknown, index: number) => {
                      if (typeof index === 'number' && index >= 0 && index < chartData.length) {
                        setSelectedIndex(index);
                      }
                    }}
                    rulesType="dashed"
                    rulesColor={palette.border}
                    xAxisColor={palette.border}
                    yAxisColor={palette.border}
                    yAxisTextStyle={{ color: palette.mutedText, fontSize: 11 }}
                    xAxisLabelTextStyle={{
                      color: palette.mutedText,
                      fontSize: 10,
                      width: 54,
                    }}
                    labelsExtraHeight={10}
                  />
                )}
              </View>

              <Text style={[styles.hintText, { color: palette.mutedText }]}>
                {chartMode === 'fit'
                  ? 'Drag across the chart or use the arrows below to inspect races.'
                  : 'Swipe horizontally to pan and tap any point to inspect.'}
              </Text>

              {/* Pinned Selected Race Inspector Card */}
              {selectedRace ? (
                <View
                  style={[
                    styles.inspectorCard,
                    { backgroundColor: palette.background, borderColor: palette.border },
                  ]}>
                  <View style={styles.inspectorHeader}>
                    <Pressable
                      onPress={() => handleStep(-1)}
                      disabled={clampedIndex <= 0}
                      hitSlop={8}
                      style={[
                        styles.stepButton,
                        {
                          borderColor: palette.border,
                          backgroundColor: palette.surface,
                          opacity: clampedIndex <= 0 ? 0.35 : 1,
                        },
                      ]}>
                      <IconSymbol name="chevron.left" size={18} color={palette.text} />
                    </Pressable>

                    <View style={styles.inspectorTitleBlock}>
                      <Text
                        style={[styles.inspectorName, { color: palette.text }]}
                        numberOfLines={2}>
                        {trimmedSelectedName || selectedRace.RaceDate}
                      </Text>
                      <Text style={[styles.inspectorMeta, { color: palette.mutedText }]}>
                        {trimmedSelectedName ? `${selectedRace.RaceDate}  •  ` : ''}
                        {selectedRace.RaceDistance} km  •  {clampedIndex + 1}/{chartData.length}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => handleStep(1)}
                      disabled={clampedIndex >= chartData.length - 1}
                      hitSlop={8}
                      style={[
                        styles.stepButton,
                        {
                          borderColor: palette.border,
                          backgroundColor: palette.surface,
                          opacity: clampedIndex >= chartData.length - 1 ? 0.35 : 1,
                        },
                      ]}>
                      <IconSymbol name="chevron.right" size={18} color={palette.text} />
                    </Pressable>
                  </View>

                  <View style={styles.inspectorStatsRow}>
                    <View
                      style={[
                        styles.statPill,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}>
                      <View
                        style={[styles.statDot, { backgroundColor: palette.chartPrimary }]}
                      />
                      <View>
                        <Text style={[styles.statLabel, { color: palette.mutedText }]}>
                          Percent Back
                        </Text>
                        <Text style={[styles.statValue, { color: palette.chartPrimary }]}>
                          {selectedRace.PercentBack.toFixed(2)}%
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statPill,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}>
                      <View
                        style={[styles.statDot, { backgroundColor: palette.chartTrend }]}
                      />
                      <View>
                        <Text style={[styles.statLabel, { color: palette.mutedText }]}>
                          Season Trend
                        </Text>
                        <Text style={[styles.statValue, { color: palette.chartTrend }]}>
                          {selectedRace.Trend.toFixed(2)}%
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </Card>
      </ScrollView>
    </SkiBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heading: {
    fontSize: 21,
    fontWeight: '700',
  },
  resetLink: {
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    marginBottom: 12,
    gap: 8,
  },
  errorText: {
    fontSize: 14,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 15,
  },
  seasonChipsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  seasonChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 13,
  },
  seasonChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  averageBanner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  averageLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  raceCountText: {
    fontSize: 11,
    marginTop: 1,
  },
  averageValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  chartPlaceholder: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  chartSection: {
    marginTop: 2,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 8,
    padding: 2,
  },
  segmentButton: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendLine: {
    width: 14,
    height: 3,
    borderRadius: 2,
  },
  legendLineDashed: {
    width: 14,
    height: 0,
    borderTopWidth: 2,
    borderStyle: 'dashed',
  },
  legendText: {
    fontSize: 12,
    fontWeight: '500',
  },
  chartWrapper: {
    paddingTop: 8,
    paddingBottom: 4,
  },
  hintText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  inspectorCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  inspectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inspectorTitleBlock: {
    flex: 1,
    alignItems: 'center',
  },
  inspectorName: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  inspectorMeta: {
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  inspectorStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  statDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
  },
});
