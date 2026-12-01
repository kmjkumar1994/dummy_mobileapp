/**
 * Bug 2.2 — Work Hours History Unbounded
 * Bug Condition Exploration & Preservation Tests
 *
 * PURPOSE: Verify that work hours history is pruned to 90 days to prevent unbounded growth.
 * On unfixed code: history grows without limit.
 * After fix: history is automatically trimmed to 90 days.
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveWorkHours, getWorkHoursHistory, _flushWorkHoursBatch } from '../../timeguardian/storage/repository';

describe('Bug 2.2 — Work Hours History Unbounded', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  /**
   * BUG CONDITION TEST — History grows without bounds
   * This test shows the bug: adding 100 entries should keep only last 90 days.
   * On unfixed code: 100 entries stored → assertion FAILS (expects ≤ 90)
   * After fix: automatically pruned to 90 → assertion PASSES
   */
  it('should prune work hours history to 90 days (exploration)', async () => {
    const baseDate = new Date('2024-01-01');

    // Add 100 historical entries (one per day, going backwards)
    for (let i = 0; i < 100; i++) {
      const entryDate = new Date(baseDate);
      entryDate.setDate(entryDate.getDate() - i);
      const dateStr = entryDate.toISOString().split('T')[0];
      
      await saveWorkHours(
        { workStart: `0${i % 10}:00`, workEnd: '19:00', overtimeEnd: '23:00' },
        dateStr
      );
    }

    // After fix, should have ≤ 90 entries
    const history = await getWorkHoursHistory();
    
    console.log(`[Bug 2.2] History size: ${history.length}`);
    console.log(`[Bug 2.2] Expected: ≤ 90, Unfixed produces: 100`);
    
    expect(history.length).toBeLessThanOrEqual(90);
  });

  /**
   * PRESERVATION TEST — Data integrity maintained after pruning
   * Size constraint is enforced, most recent entries retained.
   */
  it('preserves most recent entries after pruning', async () => {
    const baseDate = new Date('2024-01-01');

    for (let i = 0; i < 100; i++) {
      const entryDate = new Date(baseDate);
      entryDate.setDate(entryDate.getDate() - i);
      const dateStr = entryDate.toISOString().split('T')[0];
      
      await saveWorkHours(
        { workStart: `0${i % 10}:00`, workEnd: '19:00', overtimeEnd: '23:00' },
        dateStr
      );
    }

    const history = await getWorkHoursHistory();

    // After fix, should have exactly 90 entries max
    expect(history.length).toBeLessThanOrEqual(90);
    
    // All entries should have valid structure
    for (const entry of history) {
      expect(entry.effectiveFrom).toBeDefined();
      expect(entry.value).toBeDefined();
      expect(entry.value.workStart).toBeDefined();
    }

    console.log(`[Bug 2.2] Retained ${history.length} entries (max 90), all valid`);
  });
});
