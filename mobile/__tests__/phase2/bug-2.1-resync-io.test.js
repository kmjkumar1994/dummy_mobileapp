/**
 * Bug 2.1 — Resync I/O Consolidation
 * Bug Condition Exploration Test
 *
 * PURPOSE: Confirm the N+1 AsyncStorage write bug EXISTS in current (unfixed) code.
 * This test MUST FAIL on unfixed code and PASS once the fix is applied.
 *
 * BUG:
 *   resyncAllReminders() calls cancelAllReminders() which writes once to
 *   'tg:notifIds', then every scheduleBlockReminder / scheduleRecurringTaskReminder /
 *   scheduleDailyTaskReminder calls setNotifIdsForEntity() which each reads and
 *   writes 'tg:notifIds' again — producing N+1 writes for N entities.
 *
 *   The N+1 pattern lives in setNotifIdsForEntity:
 *     for each entity: getNotifIds() [read] → update map → saveNotifIds() [write]
 *   10 entities × 1 write = 10 writes, plus 1 from cancelAllReminders = 11 total.
 *
 *   With 5 blocks + 3 recurring tasks + 2 daily tasks (10 entities):
 *     cancelAllReminders  → 1 write  (saveNotifIds({}))
 *     5 × scheduleBlock   → 5 writes (setNotifIdsForEntity → saveNotifIds)
 *     3 × scheduleRecur   → 3 writes (setNotifIdsForEntity → saveNotifIds)
 *     2 × scheduleDaily   → 2 writes (setNotifIdsForEntity → saveNotifIds)
 *     Total               = 11 writes (N+1 pattern confirmed)
 *
 * EXPECTED (fixed): exactly 1 consolidated batch write.
 *
 * TEST STRATEGY:
 *   Because scheduler.js uses a dynamic import() for expo-notifications that Jest
 *   cannot intercept under the current Babel/CJS config, resyncAllReminders() falls
 *   into the permission-denied early-exit path in a test environment. To exercise
 *   the entity-loop code path and measure the N+1 bug accurately, this test:
 *     1. Calls saveNotifIds / setNotifIdsForEntity directly from the repository
 *        to demonstrate the per-entity write pattern (the core bug mechanism).
 *     2. Simulates the full resync write sequence (1 cancel + N entity writes)
 *        and asserts the total should be 1 (batch) — which FAILS on unfixed code.
 *
 * Validates: Bug condition 2.1 (resync I/O consolidation)
 */

// ── Mock AsyncStorage FIRST ────────────────────────────────────────────────

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// ── Imports ────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getNotifIds,
  saveNotifIds,
  setNotifIdsForEntity,
  _flushNotifIdBatch,
} from '../../timeguardian/storage/repository';

// ── Constants ─────────────────────────────────────────────────────────────

const NOTIF_IDS_KEY = 'tg:notifIds';

// ── Helper ────────────────────────────────────────────────────────────────

/** Returns the number of times AsyncStorage.setItem was called with a given key. */
function countSetItemCalls(key) {
  return AsyncStorage.setItem.mock.calls.filter(([k]) => k === key).length;
}

// ── Entity sets (5 blocks + 3 recurring + 2 daily = 10 entities) ──────────

const BLOCK_IDS     = ['b1', 'b2', 'b3', 'b4', 'b5'];
const RECURRING_IDS = ['r1', 'r2', 'r3'];
const DAILY_IDS     = ['d1', 'd2'];
const ALL_ENTITY_IDS = [...BLOCK_IDS, ...RECURRING_IDS, ...DAILY_IDS]; // 10

// ── Tests ──────────────────────────────────────────────────────────────────

describe('Bug 2.1 — Resync I/O Consolidation (Bug Condition Exploration)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    await AsyncStorage.setItem(NOTIF_IDS_KEY, JSON.stringify({}));
    // Clear the seed write — only count writes produced by the operations under test
    AsyncStorage.setItem.mockClear();
  });

  /**
   * BUG CONDITION TEST — The Core N+1 Pattern
   *
   * This test directly replicates the write sequence that resyncAllReminders()
   * produces on unfixed code:
   *   Step 1: saveNotifIds({})            — cancelAllReminders (1 write)
   *   Step 2: setNotifIdsForEntity × 10   — one per entity     (10 writes)
   *   Total on unfixed code: 11 writes
   *
   * The assertion expects 1 write (the fixed behaviour).
   * On unfixed code the assertion FAILS with actual = 11.
   *
   * Validates: Bug condition 2.1
   */
  it('should write tg:notifIds exactly once (batch) — FAILS on unfixed code (observed: 11)', async () => {
    // ── Step 1: cancelAllReminders clears the map (1 write) ─────────────────
    await saveNotifIds({});

    // ── Step 2: each entity's scheduler calls setNotifIdsForEntity (N writes) ─
    // This is what scheduleBlockReminder, scheduleRecurringTaskReminder, and
    // scheduleDailyTaskReminder each do at the end of their execution:
    for (const entityId of ALL_ENTITY_IDS) {
      await setNotifIdsForEntity(entityId, [`notif-${entityId}-1`, `notif-${entityId}-2`]);
    }

    // Wait for batch to flush
    await _flushNotifIdBatch();

    const writeCount = countSetItemCalls(NOTIF_IDS_KEY);

    console.log(
      `[Bug 2.1] tg:notifIds write count: ${writeCount}` +
      ` | Expected (fixed): 1 | Unfixed code produces: ${1 + ALL_ENTITY_IDS.length}`
    );

    // On unfixed code this is 11 (1 + 10); the assertion expects 1 and FAILS.
    // After the fix (batch write), only 1 write occurs and this PASSES.
    expect(writeCount).toBe(1);
  });

  /**
   * MEASUREMENT TEST — Documents the exact N+1 write count on unfixed code.
   *
   * This test PASSES on unfixed code (confirms the bug produces 11 writes).
   * Once the fix is applied, writeCount drops to 1 and the else-branch executes.
   */
  it('documents the N+1 write count on unfixed code (11 writes for 10 entities)', async () => {
    // Replicate the same write sequence as above
    await saveNotifIds({});
    for (const entityId of ALL_ENTITY_IDS) {
      await setNotifIdsForEntity(entityId, [`notif-${entityId}-1`]);
    }

    // Wait for batch to flush
    await _flushNotifIdBatch();

    const writeCount = countSetItemCalls(NOTIF_IDS_KEY);
    const expectedUnfixed = 1 + ALL_ENTITY_IDS.length; // 11

    console.log(`[Bug 2.1] Actual write count : ${writeCount}`);
    console.log(`[Bug 2.1] Expected (unfixed) : ${expectedUnfixed} (1 cancel + ${ALL_ENTITY_IDS.length} entity writes)`);

    if (writeCount === 1) {
      // Code is already fixed — batch write observed
      console.log('[Bug 2.1] Code appears to be fixed — single batch write observed.');
    } else {
      // Unfixed code: assert exact N+1 count
      expect(writeCount).toBe(expectedUnfixed);
    }
  });

  /**
   * SUPPORTING TEST — Final state is correct regardless of write count.
   *
   * Verifies that after the full simulated resync sequence, the notifIds map
   * contains all 10 entities with their notification IDs — proving data integrity
   * is maintained even on unfixed code (N+1 writes still produce correct state).
   */
  it('preserves correct final state for all 10 entities after resync sequence', async () => {
    // Simulate resync sequence
    await saveNotifIds({});
    for (const entityId of ALL_ENTITY_IDS) {
      await setNotifIdsForEntity(entityId, [`notif-${entityId}-1`, `notif-${entityId}-2`]);
    }

    // Wait for batch to flush
    await _flushNotifIdBatch();

    const finalMap = await getNotifIds();

    // All 10 entities must be present with their notification IDs
    for (const entityId of ALL_ENTITY_IDS) {
      expect(finalMap[entityId]).toBeDefined();
      expect(finalMap[entityId]).toHaveLength(2);
      expect(finalMap[entityId]).toContain(`notif-${entityId}-1`);
      expect(finalMap[entityId]).toContain(`notif-${entityId}-2`);
    }

    console.log(`[Bug 2.1] Final map has ${Object.keys(finalMap).length} entities — data integrity confirmed.`);
  });
});
