import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatTime,
  formatScore,
  formatPercent,
  formatMs,
  formatDateTime,
  formatRelativeTime,
  getGameMeta,
  GAME_METADATA
} from '../src/components/records/formatters.js';

import {
  CANONICAL_GAMES,
  calculatePlatformStatistics,
  normalizeReactionRush,
  normalizeNumberNinja,
  normalizeTypeStorm,
  normalizeWhackAttack,
  normalizeSequenceMaster,
  normalizeMemoryMadness
} from '../src/services/recordsService.js';

import {
  HISTORY_GAMES,
  parseTimestamp,
  sortSessionsNewestFirst,
  sortSessionsOldestFirst,
  sortHistorySessions,
  filterHistorySessions,
  buildHistorySummary,
  buildHistoryState,
  mergeGameSessionPage,
  normalizeTypeStormSession,
  normalizeWhackAttackSession,
  normalizeSequenceMasterSession,
  normalizeMemoryMadnessSession,
  normalizeSession,
  resolveGame
} from '../src/services/historyService.js';

describe('Milestone 4.4.5: Final Records Regression & Integration Test Suite', () => {

  // ══════════════════════════════════════════════════════════════════════════
  // Section 2: Unified Records Dashboard Regression
  // ══════════════════════════════════════════════════════════════════════════
  describe('2. Unified Records Dashboard Regression', () => {

    it('2.1 Verifies all 6 games are represented in canonical game order', () => {
      const expectedIds = [
        'reaction-rush',
        'number-ninja',
        'type-storm',
        'whack-attack',
        'sequence-master',
        'memory-madness'
      ];
      assert.strictEqual(CANONICAL_GAMES.length, 6);
      assert.deepStrictEqual(CANONICAL_GAMES.map(g => g.id), expectedIds);
    });

    it('2.2 Accurately calculates Total Games Played and Games Explored across all 6 games', () => {
      const mockGames = {
        reactionRush: normalizeReactionRush({ status: 'fulfilled', value: { totalSessions: 12, bestReactionMs: 195 } }),
        numberNinja: normalizeNumberNinja({ status: 'fulfilled', value: { totalGamesPlayed: 8, bestGuesses: 3 } }),
        typeStorm: normalizeTypeStorm({ status: 'fulfilled', value: { totalGamesPlayed: 15, bestWpm: 88 } }),
        whackAttack: normalizeWhackAttack({ status: 'fulfilled', value: { totalGamesPlayed: 20, highestScore: 450 } }),
        sequenceMaster: normalizeSequenceMaster({
          status: 'fulfilled',
          value: {
            easy: { totalGamesPlayed: 5, highestScore: 350 },
            medium: { totalGamesPlayed: 5, highestScore: 700 },
            hard: { totalGamesPlayed: 0, highestScore: 0 }
          }
        }),
        memoryMadness: normalizeMemoryMadness({
          status: 'fulfilled',
          value: {
            easy: { totalGamesPlayed: 4, bestScore: 1800 },
            medium: null,
            hard: null
          }
        })
      };

      const summary = calculatePlatformStatistics(mockGames);

      // Total played = 12 + 8 + 15 + 20 + (5 + 5 + 0) + (4 + 0 + 0) = 69
      assert.strictEqual(summary.totalGamesPlayed, 69);
      // All 6 games have at least 1 played session
      assert.strictEqual(summary.gamesExplored.played, 6);
      assert.strictEqual(summary.gamesExplored.total, 6);
      assert.strictEqual(summary.gamesExplored.percentage, 100.0);
    });

    it('2.3 Strictly includes ONLY points-based games in Combined Arcade Points', () => {
      const mockGames = {
        reactionRush: normalizeReactionRush({ status: 'fulfilled', value: { totalSessions: 10, bestReactionMs: 180 } }),
        numberNinja: normalizeNumberNinja({ status: 'fulfilled', value: { totalGamesPlayed: 10, bestGuesses: 2 } }),
        typeStorm: normalizeTypeStorm({ status: 'fulfilled', value: { totalGamesPlayed: 10, bestWpm: 120 } }),
        whackAttack: normalizeWhackAttack({ status: 'fulfilled', value: { totalGamesPlayed: 5, highestScore: 600 } }),
        sequenceMaster: normalizeSequenceMaster({
          status: 'fulfilled',
          value: {
            easy: { totalGamesPlayed: 2, highestScore: 400 },
            medium: { totalGamesPlayed: 2, highestScore: 800 },
            hard: { totalGamesPlayed: 1, highestScore: 1200 }
          }
        }),
        memoryMadness: normalizeMemoryMadness({
          status: 'fulfilled',
          value: {
            easy: { totalGamesPlayed: 2, bestScore: 2000 },
            medium: { totalGamesPlayed: 1, bestScore: 3500 },
            hard: { totalGamesPlayed: 1, bestScore: 5000 }
          }
        })
      };

      const summary = calculatePlatformStatistics(mockGames);

      // Whack Attack: 600
      // Sequence Master: 400 + 800 + 1200 = 2400
      // Memory Madness: 2000 + 3500 + 5000 = 10500
      // Total Combined Arcade Points = 600 + 2400 + 10500 = 13500
      assert.strictEqual(summary.combinedArcadePoints, 13500);

      // Ensure reaction time (180ms), bestGuesses (2), and WPM (120) are NOT added
      assert.ok(summary.combinedArcadePoints !== 13500 + 180 + 2 + 120);
    });

    it('2.4 Most Played Game correctly resolves ties using canonical ordering', () => {
      const mockGames = {
        reactionRush: normalizeReactionRush({ status: 'fulfilled', value: { totalSessions: 10 } }),
        numberNinja: normalizeNumberNinja({ status: 'fulfilled', value: { totalGamesPlayed: 10 } }),
        typeStorm: normalizeTypeStorm({ status: 'fulfilled', value: null }),
        whackAttack: normalizeWhackAttack({ status: 'fulfilled', value: null }),
        sequenceMaster: normalizeSequenceMaster({ status: 'fulfilled', value: null }),
        memoryMadness: normalizeMemoryMadness({ status: 'fulfilled', value: null })
      };

      const summary = calculatePlatformStatistics(mockGames);
      assert.ok(summary.mostPlayedGame);
      assert.strictEqual(summary.mostPlayedGame.id, 'reaction-rush');
      assert.strictEqual(summary.mostPlayedGame.isTied, true);
      assert.deepStrictEqual(summary.mostPlayedGame.tiedGameIds, ['reaction-rush', 'number-ninja']);
    });

    it('2.5 Fresh player state displays zero metrics cleanly without errors', () => {
      const freshGames = {
        reactionRush: normalizeReactionRush({ status: 'fulfilled', value: null }),
        numberNinja: normalizeNumberNinja({ status: 'fulfilled', value: null }),
        typeStorm: normalizeTypeStorm({ status: 'fulfilled', value: null }),
        whackAttack: normalizeWhackAttack({ status: 'fulfilled', value: null }),
        sequenceMaster: normalizeSequenceMaster({ status: 'fulfilled', value: null }),
        memoryMadness: normalizeMemoryMadness({ status: 'fulfilled', value: null })
      };

      const summary = calculatePlatformStatistics(freshGames);
      assert.strictEqual(summary.status, 'COMPLETE_SUCCESS');
      assert.strictEqual(summary.hasError, false);
      assert.strictEqual(summary.totalGamesPlayed, 0);
      assert.strictEqual(summary.combinedArcadePoints, 0);
      assert.strictEqual(summary.gamesExplored.played, 0);
      assert.strictEqual(summary.mostPlayedGame, null);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // Section 3: Session History Integration Regression
  // ══════════════════════════════════════════════════════════════════════════
  describe('3. Session History Integration Regression', () => {

    it('3.1 Confirms exactly 4 games are supported for session history', () => {
      const historyKeys = HISTORY_GAMES.map(g => g.key);
      assert.strictEqual(HISTORY_GAMES.length, 4);
      assert.deepStrictEqual(historyKeys, ['typeStorm', 'whackAttack', 'sequenceMaster', 'memoryMadness']);

      // Reaction Rush and Number Ninja must NOT be in history games
      assert.strictEqual(historyKeys.includes('reactionRush'), false);
      assert.strictEqual(historyKeys.includes('numberNinja'), false);
    });

    it('3.2 Resolves games reliably by either camelCase key or kebab-case id', () => {
      assert.strictEqual(resolveGame('typeStorm')?.id, 'type-storm');
      assert.strictEqual(resolveGame('type-storm')?.key, 'typeStorm');
      assert.strictEqual(resolveGame('whackAttack')?.id, 'whack-attack');
      assert.strictEqual(resolveGame('whack-attack')?.key, 'whackAttack');
      assert.strictEqual(resolveGame('sequenceMaster')?.id, 'sequence-master');
      assert.strictEqual(resolveGame('sequence-master')?.key, 'sequenceMaster');
      assert.strictEqual(resolveGame('memoryMadness')?.id, 'memory-madness');
      assert.strictEqual(resolveGame('memory-madness')?.key, 'memoryMadness');
      assert.strictEqual(resolveGame('reactionRush'), null);
      assert.strictEqual(resolveGame('unknown-game'), null);
    });

    it('3.3 Deduplicates sessions across pagination to prevent duplicate entries', () => {
      const s1 = { sessionId: 'dup-1', completedAt: '2026-11-26T12:00:00Z', gameKey: 'typeStorm' };
      const s2 = { sessionId: 'dup-1', completedAt: '2026-11-26T12:00:00Z', gameKey: 'typeStorm' };
      const s3 = { sessionId: 'unique-2', completedAt: '2026-11-26T11:00:00Z', gameKey: 'typeStorm' };

      const games = {
        typeStorm: { sessions: [s1, s2, s3], pagination: { hasNext: false }, error: null },
        whackAttack: { sessions: [], pagination: null, error: null },
        sequenceMaster: { sessions: [], pagination: null, error: null },
        memoryMadness: { sessions: [], pagination: null, error: null }
      };

      const state = buildHistoryState(games);
      assert.strictEqual(state.totalSessionsLoaded, 2);
      assert.strictEqual(state.recentSessions.length, 2);
      assert.strictEqual(state.recentSessions[0].sessionId, 'dup-1');
      assert.strictEqual(state.recentSessions[1].sessionId, 'unique-2');
    });

    it('3.4 Preserves chronological order after merging new page of sessions', () => {
      const existingSessions = [
        normalizeTypeStormSession({ sessionId: 'ts-p1-1', completedAt: '2026-11-26T16:00:00Z', durationSeconds: 30, wpm: 90 }),
        normalizeTypeStormSession({ sessionId: 'ts-p1-2', completedAt: '2026-11-26T14:00:00Z', durationSeconds: 30, wpm: 80 })
      ];

      const prevState = buildHistoryState({
        typeStorm: { sessions: existingSessions, pagination: { currentPage: 0, hasNext: true }, error: null },
        whackAttack: { sessions: [], pagination: null, error: null },
        sequenceMaster: { sessions: [], pagination: null, error: null },
        memoryMadness: { sessions: [], pagination: null, error: null }
      });

      // Page 2 arrives with an older session (10:00) and an intermediate session (15:00)
      const pagedResult = {
        sessions: [
          normalizeTypeStormSession({ sessionId: 'ts-p2-1', completedAt: '2026-11-26T15:00:00Z', durationSeconds: 30, wpm: 85 }),
          normalizeTypeStormSession({ sessionId: 'ts-p2-2', completedAt: '2026-11-26T10:00:00Z', durationSeconds: 30, wpm: 75 })
        ],
        pagination: { currentPage: 1, hasNext: false }
      };

      const mergedState = mergeGameSessionPage(prevState, 'typeStorm', pagedResult);
      const mergedSessions = mergedState.games.typeStorm.sessions;

      assert.strictEqual(mergedSessions.length, 4);
      // Expected chronological order: 16:00 (ts-p1-1) -> 15:00 (ts-p2-1) -> 14:00 (ts-p1-2) -> 10:00 (ts-p2-2)
      assert.strictEqual(mergedSessions[0].sessionId, 'ts-p1-1');
      assert.strictEqual(mergedSessions[1].sessionId, 'ts-p2-1');
      assert.strictEqual(mergedSessions[2].sessionId, 'ts-p1-2');
      assert.strictEqual(mergedSessions[3].sessionId, 'ts-p2-2');
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // Section 4: History Exploration & Filter Switching Regression
  // ══════════════════════════════════════════════════════════════════════════
  describe('4. History Exploration & Filter Switching Regression', () => {

    const testSessions = [
      normalizeTypeStormSession({ sessionId: 'ts-1', completedAt: '2026-11-26T10:00:00Z', durationSeconds: 30, wpm: 75 }),
      normalizeWhackAttackSession({ sessionId: 'wa-1', completedAt: '2026-11-26T11:00:00Z', score: 300 }),
      normalizeSequenceMasterSession({ sessionId: 'sm-e', createdAt: '2026-11-26T12:00:00Z', difficulty: 'EASY', score: 200 }),
      normalizeSequenceMasterSession({ sessionId: 'sm-h', createdAt: '2026-11-26T13:00:00Z', difficulty: 'HARD', score: 600 }),
      normalizeMemoryMadnessSession({ sessionId: 'mm-h', createdAt: '2026-11-26T14:00:00Z', difficulty: 'HARD', score: 3000 })
    ];

    it('4.1 Combined filters: All Games + Hard returns only Hard sessions from Sequence Master & Memory Madness', () => {
      const filtered = filterHistorySessions(testSessions, { gameKey: 'ALL', difficulty: 'HARD' });
      assert.strictEqual(filtered.length, 2);
      assert.ok(filtered.every(s => s.difficulty === 'HARD'));
      const sessionIds = filtered.map(s => s.sessionId);
      assert.ok(sessionIds.includes('sm-h'));
      assert.ok(sessionIds.includes('mm-h'));
    });

    it('4.2 Switching to games without difficulty filter: TypeStorm + ALL returns TypeStorm sessions safely', () => {
      const filtered = filterHistorySessions(testSessions, { gameKey: 'typeStorm', difficulty: 'ALL' });
      assert.strictEqual(filtered.length, 1);
      assert.strictEqual(filtered[0].sessionId, 'ts-1');
    });

    it('4.3 Reset filters restores all sessions across platform', () => {
      const filtered = filterHistorySessions(testSessions, { gameKey: 'ALL', difficulty: 'ALL' });
      assert.strictEqual(filtered.length, testSessions.length);
    });

    it('4.4 Sorting does not mutate the source array', () => {
      const copy = [...testSessions];
      const sortedOldest = sortHistorySessions(copy, 'OLDEST');
      const sortedNewest = sortHistorySessions(copy, 'NEWEST');

      assert.strictEqual(copy[0].sessionId, testSessions[0].sessionId);
      assert.notStrictEqual(copy, sortedOldest);
      assert.notStrictEqual(copy, sortedNewest);
      assert.strictEqual(sortedOldest[0].sessionId, 'ts-1'); // 10:00
      assert.strictEqual(sortedNewest[0].sessionId, 'mm-h'); // 14:00
    });

    it('4.5 BuildHistorySummary accurately reports displayed count, total loaded, and active games', () => {
      const games = {
        typeStorm: { sessions: [testSessions[0]] },
        whackAttack: { sessions: [testSessions[1]] },
        sequenceMaster: { sessions: [testSessions[2], testSessions[3]] },
        memoryMadness: { sessions: [testSessions[4]] }
      };

      const summary = buildHistorySummary({
        totalLoaded: 5,
        displayedCount: 2,
        activeGameKey: 'sequenceMaster',
        activeDifficulty: 'HARD',
        activeSort: 'NEWEST',
        games
      });

      assert.strictEqual(summary.totalLoaded, 5);
      assert.strictEqual(summary.displayedCount, 2);
      assert.strictEqual(summary.gamesRepresentedCount, 4);
      assert.strictEqual(summary.filterDesc, 'Sequence Master (Hard)');
      assert.strictEqual(summary.sortDesc, 'Newest First');
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // Section 5: Partial Failure and Recovery Testing
  // ══════════════════════════════════════════════════════════════════════════
  describe('5. Partial Failure and Recovery Testing', () => {

    it('5.1 Records aggregator isolates single service failure while reporting partial success', () => {
      const mockGames = {
        reactionRush: normalizeReactionRush({ status: 'fulfilled', value: { totalSessions: 5, bestReactionMs: 200 } }),
        numberNinja: normalizeNumberNinja({ status: 'rejected', reason: new Error('PostgreSQL 503') }),
        typeStorm: normalizeTypeStorm({ status: 'fulfilled', value: { totalGamesPlayed: 5 } }),
        whackAttack: normalizeWhackAttack({ status: 'fulfilled', value: { totalGamesPlayed: 5 } }),
        sequenceMaster: normalizeSequenceMaster({ status: 'fulfilled', value: null }),
        memoryMadness: normalizeMemoryMadness({ status: 'fulfilled', value: null })
      };

      const summary = calculatePlatformStatistics(mockGames);
      assert.strictEqual(summary.status, 'PARTIAL_SUCCESS');
      assert.strictEqual(summary.hasError, true);
      assert.deepStrictEqual(summary.failedGames, ['numberNinja']);
      // Still sums available games: 5 + 5 + 5 = 15
      assert.strictEqual(summary.totalGamesPlayed, 15);
    });

    it('5.2 History aggregator isolates service failures and marks partial status with error tracking', () => {
      const games = {
        typeStorm: { sessions: [], pagination: null, error: 'Connection reset' },
        whackAttack: { sessions: [normalizeWhackAttackSession({ sessionId: 'wa-ok', score: 250 })], pagination: null, error: null },
        sequenceMaster: { sessions: [], pagination: null, error: null },
        memoryMadness: { sessions: [], pagination: null, error: null }
      };

      const state = buildHistoryState(games);
      assert.strictEqual(state.status, 'PARTIAL_SUCCESS');
      assert.strictEqual(state.isPartiallyLoaded, true);
      assert.strictEqual(state.errors.length, 1);
      assert.strictEqual(state.errors[0].game, 'typeStorm');
      assert.strictEqual(state.totalSessionsLoaded, 1);
    });

    it('5.3 Complete service failure across all 4 history APIs produces COMPLETE_FAILURE cleanly', () => {
      const games = {
        typeStorm: { sessions: [], pagination: null, error: 'Offline' },
        whackAttack: { sessions: [], pagination: null, error: 'Offline' },
        sequenceMaster: { sessions: [], pagination: null, error: 'Offline' },
        memoryMadness: { sessions: [], pagination: null, error: 'Offline' }
      };

      const state = buildHistoryState(games);
      assert.strictEqual(state.status, 'COMPLETE_FAILURE');
      assert.strictEqual(state.hasError, true);
      assert.strictEqual(state.totalSessionsLoaded, 0);
      assert.strictEqual(state.errors.length, 4);
    });

    it('5.4 Failed load-more keeps previously loaded sessions intact and attaches error message', () => {
      const initialSession = normalizeTypeStormSession({ sessionId: 'ts-keep-1', durationSeconds: 30, wpm: 80 });
      const prevState = buildHistoryState({
        typeStorm: { sessions: [initialSession], pagination: { currentPage: 0, hasNext: true }, error: null },
        whackAttack: { sessions: [], pagination: null, error: null },
        sequenceMaster: { sessions: [], pagination: null, error: null },
        memoryMadness: { sessions: [], pagination: null, error: null }
      });

      const failedPageResult = { error: '504 Gateway Timeout' };
      const merged = mergeGameSessionPage(prevState, 'typeStorm', failedPageResult);

      assert.strictEqual(merged.games.typeStorm.sessions.length, 1);
      assert.strictEqual(merged.games.typeStorm.sessions[0].sessionId, 'ts-keep-1');
      assert.strictEqual(merged.games.typeStorm.error, '504 Gateway Timeout');
    });
  });
});
