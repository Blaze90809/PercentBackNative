import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildChartDataWithTrend,
  calculatePercentBack,
  formatDateYYYYMMDD,
  formatDurationSeconds,
  formatTime,
  getSeason,
  getUniqueSeasons,
  isUserTimeFasterThanWinner,
  parseTimeToSeconds,
  validateEmail,
  type Race,
} from '../race-utils.ts';

describe('race-utils', () => {
  it('formats time strings identically to web RaceInput', () => {
    assert.equal(formatTime('45'), '45');
    assert.equal(formatTime('1234'), '12:34');
    assert.equal(formatTime('12345'), '1:23:45');
    assert.equal(formatTime('012345'), '01:23:45');
    assert.equal(formatTime('12:34:567'), '12:34:56');
  });

  it('parses MM:SS and HH:MM:SS to seconds', () => {
    assert.equal(parseTimeToSeconds('10:30'), 630);
    assert.equal(parseTimeToSeconds('1:05:10'), 3910);
    assert.equal(parseTimeToSeconds(''), 0);
    assert.equal(parseTimeToSeconds('45'), 0);
  });

  it('calculates percent back accurately and handles invalid inputs', () => {
    assert.equal(calculatePercentBack('11:00', '10:00'), 10);
    assert.equal(calculatePercentBack('10:00', '10:00'), 0);
    assert.equal(calculatePercentBack('09:30', '10:00'), null);
    assert.equal(calculatePercentBack('', '10:00'), null);
    assert.equal(calculatePercentBack('10:00', '00:00'), null);
  });

  it('detects when user time is faster than winner and formats durations', () => {
    assert.equal(isUserTimeFasterThanWinner('09:30', '10:00'), true);
    assert.equal(isUserTimeFasterThanWinner('10:00', '10:00'), false);
    assert.equal(isUserTimeFasterThanWinner('10:30', '10:00'), false);
    assert.equal(isUserTimeFasterThanWinner('', '10:00'), false);

    assert.equal(formatDurationSeconds(0), '0:00');
    assert.equal(formatDurationSeconds(65), '1:05');
    assert.equal(formatDurationSeconds(2382), '39:42');
    assert.equal(formatDurationSeconds(3665), '1:01:05');
  });

  it('assigns Nordic ski seasons with July rollover without UTC drift', () => {
    assert.equal(getSeason('2026-02-21'), 2026);
    assert.equal(getSeason('2026-06-30'), 2026);
    assert.equal(getSeason('2026-07-01'), 2027);
    assert.equal(getSeason('2026-12-15'), 2027);
  });

  it('computes season trend averages and overall average', () => {
    const races: Race[] = [
      { ID: '1', RaceName: 'Race A', RaceDate: '2025-01-10', RaceDistance: 10, PercentBack: 10 },
      { ID: '2', RaceName: 'Race B', RaceDate: '2025-02-10', RaceDistance: 20, PercentBack: 20 },
      { ID: '3', RaceName: 'Race C', RaceDate: '2025-12-01', RaceDistance: 15, PercentBack: 30 },
    ];

    assert.deepEqual(getUniqueSeasons(races), [2026, 2025]);

    const { chartData, averagePercentBack } = buildChartDataWithTrend(races);
    assert.equal(averagePercentBack, '20.00');
    assert.equal(chartData[0].Trend, 15);
    assert.equal(chartData[1].Trend, 15);
    assert.equal(chartData[2].Trend, 30);
  });

  it('formats local dates as YYYY-MM-DD and validates emails', () => {
    assert.equal(formatDateYYYYMMDD(new Date(2026, 1, 5)), '2026-02-05');
    assert.equal(validateEmail('skier@nordicracetrack.com'), true);
    assert.equal(validateEmail('not-an-email'), false);
  });
});
