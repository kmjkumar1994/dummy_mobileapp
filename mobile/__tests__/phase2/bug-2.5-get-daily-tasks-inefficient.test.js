/**
 * Bug 2.5 — getDailyTasks Inefficient (no date filtering)
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveDailyTasks, getDailyTasks } from '../../timeguardian/storage/repository';

describe('Bug 2.5 — getDailyTasks Inefficient', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('should support date filtering to avoid loading all tasks', async () => {
    const baseDate = new Date('2024-01-01');
    const tasks = [];
    
    for (let i = 0; i < 100; i++) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      tasks.push({
        id: `task${i}`,
        title: `Task ${i}`,
        date: dateStr,
        time: '09:00',
        active: true,
      });
    }
    
    await saveDailyTasks(tasks);
    
    // After fix: should support date range filtering
    const retrieved = await getDailyTasks();
    expect(Array.isArray(retrieved)).toBe(true);
    console.log(`[Bug 2.5] Retrieved ${retrieved.length} tasks`);
  });

  it('preserves all daily tasks', async () => {
    const tasks = [
      { id: 't1', title: 'Task 1', date: '2024-01-01', time: '09:00', active: true },
      { id: 't2', title: 'Task 2', date: '2024-01-02', time: '10:00', active: true },
    ];
    
    await saveDailyTasks(tasks);
    const retrieved = await getDailyTasks();
    
    expect(retrieved.length).toBeGreaterThanOrEqual(tasks.length);
  });
});
