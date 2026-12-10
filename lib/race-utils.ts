export interface Race {
  ID: string;
  RaceName: string;
  RaceDate: string;
  RaceDistance: number;
  PercentBack: number;
}

export interface CreateRacePayload {
  raceName: string;
  raceDate: string;
  raceDistance: number;
  percentBack: number;
}

export interface UpdateRacePayload {
  raceName: string;
  raceDate: string;
  raceDistance: number;
  percentBack: number;
}

export interface RaceChartPoint extends Race {
  Trend: number;
}

export function validateEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim().toLowerCase());
}

/**
 * Formats raw numeric input into MM:SS or HH:MM:SS as the user types,
 * matching the web RaceInput behavior.
 */
export function formatTime(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 6);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, digits.length - 2)}:${digits.slice(digits.length - 2)}`;
  }
  return `${digits.slice(0, digits.length - 4)}:${digits.slice(
    digits.length - 4,
    digits.length - 2
  )}:${digits.slice(digits.length - 2)}`;
}

/**
 * Parses MM:SS or HH:MM:SS into total seconds. Returns 0 for invalid input.
 */
export function parseTimeToSeconds(timeString: string): number {
  const parts = timeString.trim().split(':');
  if (parts.length !== 2 && parts.length !== 3) {
    return 0;
  }

  const nums = parts.map((p) => (p === '' ? Number.NaN : Number.parseInt(p, 10)));
  if (nums.some((n) => Number.isNaN(n) || n < 0)) {
    return 0;
  }

  if (nums.length === 2) {
    return nums[0] * 60 + nums[1];
  }
  return nums[0] * 3600 + nums[1] * 60 + nums[2];
}

/**
 * Returns true when both times are valid positive durations and the user's time
 * is strictly faster than the first-place finisher's time (which is impossible).
 */
export function isUserTimeFasterThanWinner(
  userRaceTime: string,
  firstPlaceTime: string
): boolean {
  const userTimeSeconds = parseTimeToSeconds(userRaceTime);
  const firstPlaceTimeSeconds = parseTimeToSeconds(firstPlaceTime);
  return (
    userTimeSeconds > 0 &&
    firstPlaceTimeSeconds > 0 &&
    userTimeSeconds < firstPlaceTimeSeconds
  );
}

/**
 * Formats a non-negative duration in seconds as M:SS or H:MM:SS.
 */
export function formatDurationSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${ss}`;
  }
  return `${minutes}:${ss}`;
}

/**
 * Computes percent back relative to the first-place finisher time.
 * Returns null if either time is missing, invalid, or if the user's time
 * is faster than the first-place finisher's time.
 */
export function calculatePercentBack(
  userRaceTime: string,
  firstPlaceTime: string
): number | null {
  const userTimeSeconds = parseTimeToSeconds(userRaceTime);
  const firstPlaceTimeSeconds = parseTimeToSeconds(firstPlaceTime);

  if (
    userTimeSeconds > 0 &&
    firstPlaceTimeSeconds > 0 &&
    userTimeSeconds >= firstPlaceTimeSeconds
  ) {
    return ((userTimeSeconds - firstPlaceTimeSeconds) / firstPlaceTimeSeconds) * 100;
  }
  return null;
}

/**
 * Parses YYYY-MM-DD in local time to avoid UTC midnight date shifts.
 */
export function parseDateLocal(dateStr: string): Date | null {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10) - 1;
    const day = Number.parseInt(isoMatch[3], 10);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) {
      return d;
    }
  }
  const fallback = new Date(dateStr);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Formats a Date into YYYY-MM-DD in local time.
 */
export function formatDateYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a race date string into a compact chart label like "Feb 21".
 */
export function formatShortDate(dateStr: string): string {
  const date = parseDateLocal(dateStr);
  if (!date) return dateStr;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Nordic ski season helper: July (month index 6) or later belongs to the next year's season.
 */
export function getSeason(dateStr: string): number {
  const date = parseDateLocal(dateStr);
  if (!date) return 0;
  return date.getMonth() >= 6 ? date.getFullYear() + 1 : date.getFullYear();
}

export function getUniqueSeasons(races: Race[]): number[] {
  const seasons = new Set<number>();
  for (const race of races) {
    const season = getSeason(race.RaceDate);
    if (season > 0) {
      seasons.add(season);
    }
  }
  return Array.from(seasons).sort((a, b) => b - a);
}

/**
 * Computes per-season average Trend values and overall Average Percent Back,
 * matching the web RaceChart logic.
 */
export function buildChartDataWithTrend(races: Race[]): {
  chartData: RaceChartPoint[];
  averagePercentBack: string | null;
} {
  if (races.length === 0) {
    return { chartData: [], averagePercentBack: null };
  }

  const seasonStats: Record<number, { sum: number; count: number }> = {};
  for (const race of races) {
    const season = getSeason(race.RaceDate);
    if (!seasonStats[season]) {
      seasonStats[season] = { sum: 0, count: 0 };
    }
    seasonStats[season].sum += race.PercentBack;
    seasonStats[season].count += 1;
  }

  const chartData: RaceChartPoint[] = races.map((race) => {
    const season = getSeason(race.RaceDate);
    const stats = seasonStats[season];
    const seasonAvg = stats.sum / stats.count;

    return {
      ...race,
      PercentBack: Number.parseFloat(Number(race.PercentBack).toFixed(2)),
      Trend: Number.parseFloat(seasonAvg.toFixed(2)),
    };
  });

  const total = races.reduce((acc, race) => acc + race.PercentBack, 0);
  const averagePercentBack = (total / races.length).toFixed(2);

  return { chartData, averagePercentBack };
}
