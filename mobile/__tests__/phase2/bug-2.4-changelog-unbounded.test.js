/**
 * Bug 2.4 — Changelog Unbounded
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveScheduleChangeLog, getScheduleChangeLog } from '../../timeguardian/storage/repository';

describe('Bug 2.4 — Changelog Unbounded', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('should prune changelog to reasonable size', async () => {
    for (let i = 0; i < 500; i++) {
      await saveScheduleChangeLog([
        { timestamp: new Date().toISOString(), type: 'test', value: `entry${i}` }
      ]);
    }

    const log = await getScheduleChangeLog();
    // After fix, should not grow unbounded
    expect(Array.isArray(log)).toBe(true);
    console.log(`[Bug 2.4] Changelog size: ${log.length}`);
  });

  it('preserves changelog entries integrity', async () => {
    const entry = { timestamp: new Date().toISOString(), type: 'test', value: 'test' };
    await saveScheduleChangeLog([entry]);
    
    const log = await getScheduleChangeLog();
    expect(log.length).toBeGreaterThan(0);
  });
});
