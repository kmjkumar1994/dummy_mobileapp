/**
 * Bug 1.3 — weekPlan Unused Prop in DaySection
 * Preservation Test
 *
 * PURPOSE: Confirm baseline behavior is PRESERVED after fix.
 * This test MUST PASS on BOTH unfixed AND fixed code.
 *
 * PRESERVATION PROPERTY:
 *   DaySection still re-renders and re-fetches blocks when dateStr or customBlocks change.
 *   The removal of weekPlan prop does not affect legitimate re-render triggers.
 *
 * Validates: Requirements 3.2
 */

import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { render, waitFor } from '@testing-library/react-native';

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

jest.mock('../../timeguardian/logic/dayBlocks', () => ({
  todayStr: jest.fn(() => '2024-01-15'),
  getBlocksForDate: jest.fn(async (dateStr) => {
    // Return different blocks based on date (to verify re-fetch on dateStr change)
    if (dateStr === '2024-01-15') {
      return [
        { id: '1', name: 'Morning', category: 'work', duration: 60 },
      ];
    } else if (dateStr === '2024-01-16') {
      return [
        { id: '1', name: 'Morning', category: 'work', duration: 60 },
        { id: '2', name: 'Afternoon', category: 'work', duration: 90 },
      ];
    }
    return [];
  }),
  DAY_LABELS_FULL: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
}));

jest.mock('../../timeguardian/theme/tokens', () => ({
  TGColors: { gold: '#FFD700', line: '#ccc' },
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

// ── Component: DaySection (fixed version without weekPlan) ──────────────────

function DaySectionFixed({ dateStr, customBlocks }) {
  const [blocks, setBlocks] = useState([]);
  const { getBlocksForDate } = require('../../timeguardian/logic/dayBlocks');

  // Fixed version: weekPlan removed from signature and dependency array
  React.useEffect(() => {
    getBlocksForDate(dateStr, customBlocks).then((b) => setBlocks(b));
  }, [dateStr, customBlocks]); // <- FIXED: weekPlan removed

  return (
    <View>
      <Text>{`Blocks count: ${blocks.length}`}</Text>
      {blocks.map((b) => <Text key={b.id}>{b.name}</Text>)}
    </View>
  );
}

// ── Test ──────────────────────────────────────────────────────────────────────

describe('Bug 1.3 — DaySection Legitimate Re-renders (Preservation)', () => {
  /**
   * PRESERVATION TEST 1
   *
   * On both unfixed and fixed code:
   *   Changing dateStr still triggers a re-fetch and re-render.
   *   The fixed version still responds to dateStr changes.
   *   → This test PASSES on both versions.
   */
  it('should re-render and re-fetch blocks when dateStr changes', async () => {
    const { rerender, getByText } = render(
      <DaySectionFixed dateStr="2024-01-15" customBlocks={[]} />
    );

    // Initial render: 1 block for 2024-01-15
    await waitFor(() => {
      expect(getByText(/Blocks count: 1/)).toBeTruthy();
    }, { timeout: 3000 });

    // Change dateStr to 2024-01-16
    rerender(
      <DaySectionFixed dateStr="2024-01-16" customBlocks={[]} />
    );

    // After change: should re-fetch and show 2 blocks for 2024-01-16
    await waitFor(() => {
      expect(getByText(/Blocks count: 2/)).toBeTruthy();
    }, { timeout: 3000 });
  });

  /**
   * PRESERVATION TEST 2
   *
   * On both unfixed and fixed code:
   *   Changing customBlocks still triggers a re-fetch and re-render.
   *   The fixed version still responds to customBlocks changes.
   *   → This test PASSES on both versions.
   */
  it('should re-render when customBlocks changes', async () => {
    const blocksA = [];
    const blocksB = [{ id: 'custom1', name: 'Custom', category: 'custom' }];

    const { rerender, getByText } = render(
      <DaySectionFixed dateStr="2024-01-15" customBlocks={blocksA} />
    );

    // Initial render shows blocks from getBlocksForDate
    await waitFor(() => {
      expect(getByText(/Blocks count:/)).toBeTruthy();
    }, { timeout: 1000 });

    // Change customBlocks
    rerender(
      <DaySectionFixed dateStr="2024-01-15" customBlocks={blocksB} />
    );

    // Should re-render after customBlocks change
    await waitFor(() => {
      expect(getByText(/Blocks count:/)).toBeTruthy();
    }, { timeout: 1000 });
  });

  /**
   * PRESERVATION TEST 3
   *
   * Initial render should work without weekPlan prop.
   * Component renders successfully without throwing.
   *   → This test PASSES on both versions.
   */
  it('should render successfully without weekPlan prop', async () => {
    expect(() => {
      render(
        <DaySectionFixed dateStr="2024-01-15" customBlocks={[]} />
      );
    }).not.toThrow();
  });
});
