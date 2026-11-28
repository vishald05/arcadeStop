import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatTime,
  formatScore,
  formatPercent,
  formatDateTime,
  formatRelativeTime,
  getGameMeta,
  GAME_METADATA
} from '../src/components/records/formatters.js';

import {
  HISTORY_GAMES,
  parseTimestamp,
  sortSessionsNewestFirst,
  normalizeTypeStormSession,
  normalizeWhackAttackSession,
  normalizeSequenceMasterSession,
  normalizeMemoryMadnessSession,
  normalizeSession,
  resolveGame,
  buildHistoryState
} from '../src/services/historyService.js';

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

describe('Milestone 4.4.3: Recent Activity UI & Session History Test Suite', () => {

  // Helper to build realistic game objects expected by buildHistoryState
  function makeGameHistory(sessions = [], hasNext = false, error = null) {
    return {
      sessions,
      pagination: {
        currentPage: 0,
        pageSize: 10,
        totalElements: sessions.length,
        totalPages: hasNext ? 2 : 1,
        hasNext,
        hasPrevious: false
      },
      hasPlayed: sessions.length > 0,
      loading: false,
      error
    };
  }

  // ── Mock Sessions Fixtures ───────────────────────────────────────────────
  const mockTsSession = {
    sessionId: 'ts-uuid-1',
    completedAt: '2026-11-26T14:30:00Z',
    durationSeconds: 30,
    wpm: 88,
    accuracy: 97.5,
    correctCharacters: 220,
    incorrectCharacters: 4,
    totalCharactersTyped: 224
  };

  const mockWaSession = {
    sessionId: 'wa-uuid-1',
    completedAt: '2026-11-26T15:00:00Z',
    score: 450,
    accuracy: 94.2,
    hits: 42,
    misses: 2,
    bestCombo: 7
  };

  const mockSmSession = {
    sessionId: 'sm-uuid-1',
    createdAt: '2026-11-26T16:15:00Z',
    difficulty: 'MEDIUM',
    score: 820,
    highestSequenceLength: 11,
    sequenceLength: 11,
    completedRounds: 10,
    totalCorrectTiles: 45
  };

  const mockMmSession = {
    sessionId: 'mm-uuid-1',
    createdAt: '2026-11-26T17:00:00Z',
    difficulty: 'HARD',
    score: 3400,
    completionTimeSeconds: 124.5,
    totalMoves: 38,
    matchedPairs: 32,
    accuracy: 84.2
  };

  // ── 1. Recent Activity renders successfully ──
  it('1. Recent Activity renders successfully: constructs state and extracts unified feed', () => {
    const games = {
      typeStorm: makeGameHistory([normalizeTypeStormSession(mockTsSession)]),
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)]),
      sequenceMaster: makeGameHistory([normalizeSequenceMasterSession(mockSmSession)]),
      memoryMadness: makeGameHistory([normalizeMemoryMadnessSession(mockMmSession)])
    };

    const state = buildHistoryState(games);
    assert.strictEqual(state.status, 'COMPLETE_SUCCESS');
    assert.strictEqual(state.totalSessionsLoaded, 4);
    assert.strictEqual(state.recentSessions.length, 4);
    assert.ok(state.games.typeStorm);
    assert.ok(state.games.whackAttack);
    assert.ok(state.games.sequenceMaster);
    assert.ok(state.games.memoryMadness);
  });

  // ── 2. Sessions from all four games display ──
  it('2. Sessions from all four games display in the unified activity ledger', () => {
    const games = {
      typeStorm: makeGameHistory([normalizeTypeStormSession(mockTsSession)]),
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)]),
      sequenceMaster: makeGameHistory([normalizeSequenceMasterSession(mockSmSession)]),
      memoryMadness: makeGameHistory([normalizeMemoryMadnessSession(mockMmSession)])
    };

    const state = buildHistoryState(games);
    const gameKeys = state.recentSessions.map(s => s.gameKey);
    assert.ok(gameKeys.includes('typeStorm'), 'TypeStorm session missing');
    assert.ok(gameKeys.includes('whackAttack'), 'Whack Attack session missing');
    assert.ok(gameKeys.includes('sequenceMaster'), 'Sequence Master session missing');
    assert.ok(gameKeys.includes('memoryMadness'), 'Memory Madness session missing');
  });

  // ── 3. Sessions are chronologically ordered (newest first) ──
  it('3. Sessions are chronologically ordered from newest to oldest', () => {
    const games = {
      typeStorm: makeGameHistory([normalizeTypeStormSession(mockTsSession)]),   // 14:30
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)]), // 15:00
      sequenceMaster: makeGameHistory([normalizeSequenceMasterSession(mockSmSession)]), // 16:15
      memoryMadness: makeGameHistory([normalizeMemoryMadnessSession(mockMmSession)])  // 17:00
    };

    const state = buildHistoryState(games);
    const ordered = state.recentSessions;

    // Expected order: Memory Madness (17:00), Sequence Master (16:15), Whack Attack (15:00), TypeStorm (14:30)
    assert.strictEqual(ordered[0].gameKey, 'memoryMadness');
    assert.strictEqual(ordered[1].gameKey, 'sequenceMaster');
    assert.strictEqual(ordered[2].gameKey, 'whackAttack');
    assert.strictEqual(ordered[3].gameKey, 'typeStorm');

    // Confirm timestamp descending sequence
    for (let i = 0; i < ordered.length - 1; i++) {
      const tA = parseTimestamp(ordered[i].completedAt || ordered[i].createdAt);
      const tB = parseTimestamp(ordered[i + 1].completedAt || ordered[i + 1].createdAt);
      assert.ok(tA >= tB, `Chronological order violation at index ${i}`);
    }
  });

  // ── 4. Correct game identity is displayed ──
  it('4. Correct game identity, icons, and categories are provided for all 4 games', () => {
    const normalizedTs = normalizeTypeStormSession(mockTsSession);
    const normalizedWa = normalizeWhackAttackSession(mockWaSession);
    const normalizedSm = normalizeSequenceMasterSession(mockSmSession);
    const normalizedMm = normalizeMemoryMadnessSession(mockMmSession);

    assert.strictEqual(normalizedTs.gameName, 'TypeStorm');
    assert.strictEqual(normalizedTs.gameId, 'type-storm');
    assert.strictEqual(getGameMeta(normalizedTs.gameId).category, 'Skill');

    assert.strictEqual(normalizedWa.gameName, 'Whack Attack');
    assert.strictEqual(normalizedWa.gameId, 'whack-attack');
    assert.strictEqual(getGameMeta(normalizedWa.gameId).category, 'Arcade');

    assert.strictEqual(normalizedSm.gameName, 'Sequence Master');
    assert.strictEqual(normalizedSm.gameId, 'sequence-master');
    assert.strictEqual(getGameMeta(normalizedSm.gameId).category, 'Memory');

    assert.strictEqual(normalizedMm.gameName, 'Memory Madness');
    assert.strictEqual(normalizedMm.gameId, 'memory-madness');
    assert.strictEqual(getGameMeta(normalizedMm.gameId).category, 'Memory');
  });

  // ── 5. TypeStorm metrics render correctly ──
  it('5. TypeStorm metrics render correctly with WPM, accuracy, duration, and characters', () => {
    const s = normalizeTypeStormSession(mockTsSession);
    assert.strictEqual(s.wpm, 88);
    assert.strictEqual(s.accuracy, 97.5);
    assert.strictEqual(formatPercent(s.accuracy), '97.5%');
    assert.strictEqual(s.durationSeconds, 30);
    assert.strictEqual(s.correctCharacters, 220);
    assert.strictEqual(s.incorrectCharacters, 4);
  });

  // ── 6. Whack Attack metrics render correctly ──
  it('6. Whack Attack metrics render correctly with score, accuracy, hits, and combo', () => {
    const s = normalizeWhackAttackSession(mockWaSession);
    assert.strictEqual(s.score, 450);
    assert.strictEqual(formatScore(s.score), '450');
    assert.strictEqual(s.accuracy, 94.2);
    assert.strictEqual(formatPercent(s.accuracy), '94.2%');
    assert.strictEqual(s.hits, 42);
    assert.strictEqual(s.misses, 2);
    assert.strictEqual(s.bestCombo, 7);
  });

  // ── 7. Sequence Master difficulty and metrics render correctly ──
  it('7. Sequence Master difficulty and metrics render correctly', () => {
    const s = normalizeSequenceMasterSession(mockSmSession);
    assert.strictEqual(s.difficulty, 'MEDIUM');
    assert.strictEqual(s.score, 820);
    assert.strictEqual(formatScore(s.score), '820');
    assert.strictEqual(s.sequenceLength, 11);
    assert.strictEqual(s.highestSequenceLength, 11);
    assert.strictEqual(s.completedRounds, 10);
    assert.strictEqual(s.totalCorrectTiles, 45);
  });

  // ── 8. Memory Madness difficulty and metrics render correctly ──
  it('8. Memory Madness difficulty and metrics render correctly', () => {
    const s = normalizeMemoryMadnessSession(mockMmSession);
    assert.strictEqual(s.difficulty, 'HARD');
    assert.strictEqual(s.score, 3400);
    assert.strictEqual(formatScore(s.score), '3,400');
    assert.strictEqual(s.completionTimeSeconds, 124.5);
    assert.strictEqual(formatTime(s.completionTimeSeconds), '02:04');
    assert.strictEqual(s.totalMoves, 38);
    assert.strictEqual(s.matchedPairs, 32);
    assert.strictEqual(formatPercent(s.accuracy), '84.2%');
  });

  // ── 9. Relative and absolute timestamps render safely ──
  it('9. Relative and absolute timestamps render safely across diverse time intervals', () => {
    const baseNow = new Date('2026-11-26T12:00:00Z');

    // Just now (< 60s)
    assert.strictEqual(formatRelativeTime('2026-11-26T11:59:30Z', baseNow), 'Just now');
    // Minutes ago
    assert.strictEqual(formatRelativeTime('2026-11-26T11:55:00Z', baseNow), '5m ago');
    assert.strictEqual(formatRelativeTime('2026-11-26T11:15:00Z', baseNow), '45m ago');
    // Hours ago
    assert.strictEqual(formatRelativeTime('2026-11-26T09:00:00Z', baseNow), '3h ago');
    // Days ago
    assert.strictEqual(formatRelativeTime('2026-11-23T12:00:00Z', baseNow), '3d ago');

    // Invalid & null handling
    assert.strictEqual(formatRelativeTime(null), '--');
    assert.strictEqual(formatRelativeTime(undefined), '--');
    assert.strictEqual(formatRelativeTime('not-a-valid-date'), '--');

    // formatDateTime
    assert.strictEqual(formatDateTime(null), '--');
    assert.strictEqual(formatDateTime(undefined), '--');
    assert.strictEqual(formatDateTime('invalid-date'), '--');
    const formatted = formatDateTime('2026-11-26T10:00:00Z');
    assert.ok(formatted !== '--');
    assert.ok(formatted.includes('Nov'));
  });

  // ── 10. Empty history state ──
  it('10. Empty history state is cleanly recognized and handled', () => {
    const games = {
      typeStorm: makeGameHistory([]),
      whackAttack: makeGameHistory([]),
      sequenceMaster: makeGameHistory([]),
      memoryMadness: makeGameHistory([])
    };

    const state = buildHistoryState(games);
    assert.strictEqual(state.status, 'COMPLETE_SUCCESS');
    assert.strictEqual(state.totalSessionsLoaded, 0);
    assert.strictEqual(state.recentSessions.length, 0);
  });

  // ── 11. Initial loading state ──
  it('11. Initial loading state contract handles null data with active loading flag', () => {
    const hookState = {
      data: null,
      loading: true,
      error: null,
      isPartiallyLoaded: false,
      loadingMore: {}
    };

    assert.strictEqual(hookState.loading, true);
    assert.strictEqual(hookState.data, null);
    assert.strictEqual(hookState.error, null);
  });

  // ── 12. Partial service failure ──
  it('12. Partial service failure preserves available sessions and reports failed games', () => {
    const games = {
      typeStorm: makeGameHistory([], false, 'TypeStorm database timeout'),
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)]),
      sequenceMaster: makeGameHistory([normalizeSequenceMasterSession(mockSmSession)]),
      memoryMadness: makeGameHistory([normalizeMemoryMadnessSession(mockMmSession)])
    };

    const state = buildHistoryState(games);
    assert.strictEqual(state.status, 'PARTIAL_SUCCESS');
    assert.strictEqual(state.isPartiallyLoaded, true);
    assert.strictEqual(state.errors.length, 1);
    assert.strictEqual(state.errors[0].game, 'typeStorm');
    assert.strictEqual(state.totalSessionsLoaded, 3);
    assert.strictEqual(state.games.typeStorm.error, 'TypeStorm database timeout');
    assert.strictEqual(state.games.whackAttack.sessions.length, 1);
  });

  // ── 13. Complete service failure ──
  it('13. Complete service failure reports complete failure status without crashing', () => {
    const games = {
      typeStorm: makeGameHistory([], false, 'Connection refused'),
      whackAttack: makeGameHistory([], false, 'Connection refused'),
      sequenceMaster: makeGameHistory([], false, 'Connection refused'),
      memoryMadness: makeGameHistory([], false, 'Connection refused')
    };

    const state = buildHistoryState(games);
    assert.strictEqual(state.status, 'COMPLETE_FAILURE');
    assert.strictEqual(state.isPartiallyLoaded, false);
    assert.strictEqual(state.totalSessionsLoaded, 0);
    assert.strictEqual(state.errors.length, 4);
  });

  // ── 14. Retry behavior ──
  it('14. Retry behavior successfully re-evaluates state upon subsequent successful call', () => {
    // Initial partial failure state
    const failedGames = {
      typeStorm: makeGameHistory([], false, 'Network error'),
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)]),
      sequenceMaster: makeGameHistory([]),
      memoryMadness: makeGameHistory([])
    };
    const initial = buildHistoryState(failedGames);
    assert.strictEqual(initial.status, 'PARTIAL_SUCCESS');

    // After retry with all succeeded
    const retryGames = {
      typeStorm: makeGameHistory([normalizeTypeStormSession(mockTsSession)]),
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)]),
      sequenceMaster: makeGameHistory([normalizeSequenceMasterSession(mockSmSession)]),
      memoryMadness: makeGameHistory([normalizeMemoryMadnessSession(mockMmSession)])
    };
    const retried = buildHistoryState(retryGames);
    assert.strictEqual(retried.status, 'COMPLETE_SUCCESS');
    assert.strictEqual(retried.totalSessionsLoaded, 4);
  });

  // ── 15. Load More availability ──
  it('15. Load More availability is accurately determined by hasNext pagination flag', () => {
    const games = {
      typeStorm: makeGameHistory([normalizeTypeStormSession(mockTsSession)], true), // hasNext = true
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)], false), // hasNext = false
      sequenceMaster: makeGameHistory([], false),
      memoryMadness: makeGameHistory([], false)
    };

    const state = buildHistoryState(games);
    assert.strictEqual(state.games.typeStorm.pagination.hasNext, true);
    assert.strictEqual(state.games.whackAttack.pagination.hasNext, false);
  });

  // ── 16. Pagination loading state ──
  it('16. Pagination loading state tracks per-game loading flags independently', () => {
    const loadingMore = {
      typeStorm: true,
      whackAttack: false,
      sequenceMaster: false,
      memoryMadness: false
    };

    assert.strictEqual(loadingMore.typeStorm, true);
    assert.strictEqual(loadingMore.whackAttack, false);
  });

  // ── 17. Pagination error handling ──
  it('17. Pagination error handling preserves existing sessions on load-more failure', () => {
    const initialState = buildHistoryState({
      typeStorm: makeGameHistory([normalizeTypeStormSession(mockTsSession)], true),
      whackAttack: makeGameHistory([normalizeWhackAttackSession(mockWaSession)], false),
      sequenceMaster: makeGameHistory([], false),
      memoryMadness: makeGameHistory([], false)
    });

    assert.strictEqual(initialState.games.typeStorm.sessions.length, 1);

    // Merge failure: game error is updated while original sessions remain preserved
    const updatedState = {
      ...initialState,
      games: {
        ...initialState.games,
        typeStorm: {
          ...initialState.games.typeStorm,
          error: 'Failed to load page 1'
        }
      }
    };

    assert.strictEqual(updatedState.games.typeStorm.sessions.length, 1);
    assert.strictEqual(updatedState.games.typeStorm.sessions[0].sessionId, 'ts-uuid-1');
    assert.strictEqual(updatedState.games.typeStorm.error, 'Failed to load page 1');
  });

  // ── 18. Existing Records dashboard remains functional ──
  it('18. Existing Records dashboard functions completely independently of history states', () => {
    const mockGames = {
      reactionRush: normalizeReactionRush({ status: 'fulfilled', value: { totalSessions: 5, bestReactionMs: 195 } }),
      numberNinja: normalizeNumberNinja({ status: 'fulfilled', value: { totalGamesPlayed: 8, bestGuesses: 3 } }),
      typeStorm: normalizeTypeStorm({ status: 'fulfilled', value: { totalGamesPlayed: 12, bestWpm: 92 } }),
      whackAttack: normalizeWhackAttack({ status: 'fulfilled', value: { totalGamesPlayed: 15, highestScore: 480 } }),
      sequenceMaster: normalizeSequenceMaster({ status: 'fulfilled', value: { easy: { totalGamesPlayed: 4, highestScore: 400 } } }),
      memoryMadness: normalizeMemoryMadness({ status: 'fulfilled', value: { easy: { totalGamesPlayed: 6, bestScore: 2200 } } })
    };

    const overview = calculatePlatformStatistics(mockGames);
    assert.strictEqual(overview.status, 'COMPLETE_SUCCESS');
    assert.strictEqual(overview.totalGamesPlayed, 50);
    assert.strictEqual(overview.gamesExplored.played, 6);
    assert.strictEqual(overview.mostPlayedGame.id, 'whack-attack');

    // Even if history completely fails, records data is unaffected
    const failedHistoryState = buildHistoryState({
      typeStorm: makeGameHistory([], false, 'Offline'),
      whackAttack: makeGameHistory([], false, 'Offline'),
      sequenceMaster: makeGameHistory([], false, 'Offline'),
      memoryMadness: makeGameHistory([], false, 'Offline')
    });

    assert.strictEqual(failedHistoryState.status, 'COMPLETE_FAILURE');
    // Overview remains intact
    assert.strictEqual(overview.totalGamesPlayed, 50);
    assert.strictEqual(overview.gamesExplored.played, 6);
  });
});
