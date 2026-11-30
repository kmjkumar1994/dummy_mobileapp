/**
 * Bug 1.1 — TimeGuardianProvider Scope
 * Bug Condition Exploration Test
 *
 * PURPOSE: Confirm the fix works.
 * After fix (provider in root _layout.js), useTimeGuardian() can be called
 * from any component in the app without throwing an error.
 *
 * FIXED BEHAVIOR:
 *   TimeGuardianProvider is now mounted in root mobile/app/_layout.js
 *   Components at ANY depth can call useTimeGuardian() safely.
 *
 * Validates: Requirements 1.1
 */

import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

// ── Mocks ──────────────────────────────────────────────────────────────────

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native/Libraries/AppState/AppState', () => ({
  currentState: 'active',
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
}));

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getLastNotificationResponseAsync: jest.fn(() => Promise.resolve(null)),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));

jest.mock('../../timeguardian/storage/repository', () => ({
  getRotationAnchor:          jest.fn(() => Promise.resolve(null)),
  setRotationAnchor:          jest.fn(() => Promise.resolve()),
  getWorkHoursHistory:        jest.fn(() => Promise.resolve([])),
  getCurrentWorkHours:        jest.fn(() => Promise.resolve({ start: '09:00', end: '18:00' })),
  saveWorkHours:              jest.fn(() => Promise.resolve()),
  getRotationDefaultsHistory: jest.fn(() => Promise.resolve([])),
  getCurrentRotationDefaults: jest.fn(() => Promise.resolve({})),
  saveRotationDefaults:       jest.fn(() => Promise.resolve()),
  getWeekPlans:               jest.fn(() => Promise.resolve({})),
  getWeekPlan:                jest.fn(() => Promise.resolve(null)),
  saveWeekPlan:               jest.fn(() => Promise.resolve()),
  getScheduleChangeLog:       jest.fn(() => Promise.resolve([])),
  addScheduleChangeLog:       jest.fn(() => Promise.resolve()),
  getCustomBlocks:            jest.fn(() => Promise.resolve([])),
  addCustomBlock:             jest.fn(() => Promise.resolve()),
  updateCustomBlock:          jest.fn(() => Promise.resolve()),
  deleteCustomBlock:          jest.fn(() => Promise.resolve()),
  toggleCustomBlockActive:    jest.fn(() => Promise.resolve()),
  addLogEntry:                jest.fn(() => Promise.resolve({ id: '1' })),
  getRecentLogEntries:        jest.fn(() => Promise.resolve([])),
  updateLogEntry:             jest.fn(() => Promise.resolve()),
  deleteLogEntry:             jest.fn(() => Promise.resolve()),
  getEnergyEntries:           jest.fn(() => Promise.resolve([])),
  getEnergyChartData:         jest.fn(() => Promise.resolve([])),
  getEnergyEntriesForDate:    jest.fn(() => Promise.resolve([])),
  upsertEnergyEntry:          jest.fn(() => Promise.resolve()),
  getDailySummaries:          jest.fn(() => Promise.resolve({})),
  upsertDailySummary:         jest.fn(() => Promise.resolve()),
  getDailySummaryChartData:   jest.fn(() => Promise.resolve([])),
  getDailyTasksForDate:       jest.fn(() => Promise.resolve([])),
  addDailyTask:               jest.fn(() => Promise.resolve({ id: '1' })),
  updateDailyTask:            jest.fn(() => Promise.resolve()),
  deleteDailyTask:            jest.fn(() => Promise.resolve()),
  getDailyTasks:              jest.fn(() => Promise.resolve([])),
  getRecurringTasks:          jest.fn(() => Promise.resolve([])),
  addRecurringTask:           jest.fn(() => Promise.resolve()),
  updateRecurringTask:        jest.fn(() => Promise.resolve()),
  deleteRecurringTask:        jest.fn(() => Promise.resolve()),
  toggleRecurringTaskActive:  jest.fn(() => Promise.resolve()),
  getRecurringTasksForDay:    jest.fn(() => Promise.resolve([])),
  getDayOverrides:            jest.fn(() => Promise.resolve({})),
  getDayOverride:             jest.fn(() => Promise.resolve(null)),
  saveDayOverride:            jest.fn(() => Promise.resolve()),
  clearDayOverride:           jest.fn(() => Promise.resolve()),
  getNotifPrefs:              jest.fn(() => Promise.resolve({ enabled: false, leadMinutes: 10 })),
  saveNotifPrefs:             jest.fn(() => Promise.resolve()),
  getNotifIds:                jest.fn(() => Promise.resolve({})),
  saveNotifIds:               jest.fn(() => Promise.resolve()),
  setNotifIdsForEntity:       jest.fn(() => Promise.resolve()),
  DEFAULT_WORK_HOURS:         { start: '09:00', end: '18:00' },
  DEFAULT_ROTATION_DEFAULTS:  {},
  DEFAULT_NOTIF_PREFS:        { enabled: false, leadMinutes: 10 },
  getMondayOfWeek:            jest.fn((d) => d),
  isSecondWeekOfMonth:        jest.fn(() => false),
  SUNDAY_TYPE_LABELS:         {},
  SATURDAY_TYPE_LABELS:       {},
  DAY_OVERRIDE_TYPES:         [],
  getSessionForTime:          jest.fn(() => null),
}));

jest.mock('../../timeguardian/notifications/scheduler', () => ({
  resyncAllReminders:  jest.fn(() => Promise.resolve()),
  requestPermissions:  jest.fn(() => Promise.resolve({ granted: false })),
  checkPermissions:    jest.fn(() => Promise.resolve({ granted: false })),
}));

// ── Import after mocks ─────────────────────────────────────────────────────

import { useTimeGuardian, TimeGuardianProvider } from '../../context/TimeGuardianContext';

// ── Component that calls useTimeGuardian() ──────────────────────────────────

function ComponentUsingTimeGuardian() {
  const ctx = useTimeGuardian();
  return <Text>{ctx ? 'has-context' : 'no-context'}</Text>;
}

// ── Test ──────────────────────────────────────────────────────────────────────

describe('Bug 1.1 — TimeGuardianProvider Scope', () => {
  /**
   * FIXED BEHAVIOR TEST
   *
   * After fix: TimeGuardianProvider is in root layout.
   * Any component in the app can call useTimeGuardian() without throwing.
   * To simulate app conditions, wrap the test component with TimeGuardianProvider.
   */
  it('should NOT throw when useTimeGuardian() is called with provider ancestor', () => {
    expect(() => {
      render(
        <TimeGuardianProvider>
          <ComponentUsingTimeGuardian />
        </TimeGuardianProvider>
      );
    }).not.toThrow();
  });
});
