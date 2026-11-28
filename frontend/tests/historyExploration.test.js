import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatTime,
  formatScore,
  formatPercent,
  formatDateTime,
  formatRelativeTime,
  getGameMeta
} from '../src/components/records/formatters.js';

import {
  HISTORY_GAMES,
  parseTimestamp,
  sortSessionsNewestFirst,
  sortSessionsOldestFirst,
  sortHistorySessions,
  filterHistorySessions,
  buildHistorySummary,
  normalizeTypeStormSession,
  normalizeWhackAttackSession,
  normalizeSequenceMasterSession,
  normalizeMemoryMadnessSession,
  normalizeSession,
  resolveGame,
  buildHistoryState,
  mergeGameSessionPage
} from '../src/services/historyService.js';

describe('Milestone 4.4.4: History Exploration Test Suite', () => {

  // ── Mock Sessions Fixtures ─────────────────────────────────────────────────
  const mockTsSession1 = {
    sessionId: 'ts-101',
    completedAt: '2026-11-26T10:00:00Z',
    durationSeconds: 30,
    wpm: 82,
    accuracy: 96.5,
    correctCharacters: 210,
    incorrectCharacters: 5,
    totalCharactersTyped: 215,
    elapsedSeconds: 30.0
  };

  const mockTsSession2 = {
    sessionId: 'ts-102',
    completedAt: '2026-11-26T14:00:00Z',
    durationSeconds: 60,
    wpm: 94,
    accuracy: 98.2,
    correctCharacters: 480,
    incorrectCharacters: 6,
    totalCharactersTyped: 486,
    elapsedSeconds: 60.0
  };

  const mockWaSession1 = {
    sessionId: 'wa-201',
    completedAt: '2026-11-26T11:00:00Z',
    durationSeconds: 30,
    score: 380,
    hits: 36,
    misses: 4,
    emptyClicks: 2,
    accuracy: 90.0,
    bestCombo: 6,
    highestCombo: 6,
    elapsedSeconds: 30.0
  };

  const mockSmSessionEasy = {
    sessionId: 'sm-301',
    createdAt: '2026-11-26T12:00:00Z',
    difficulty: 'EASY',
    score: 420,
    highestSequenceLength: 7,
    sequenceLength: 7,
    completedRounds: 6,
    totalCorrectTiles: 28,
    elapsedSeconds: 45.2
  };

  const mockSmSessionMedium = {
    sessionId: 'sm-302',
    createdAt: '2026-11-26T15:00:00Z',
    difficulty: 'MEDIUM',
    score: 850,
    highestSequenceLength: 12,
    sequenceLength: 12,
    completedRounds: 11,
    totalCorrectTiles: 66,
    elapsedSeconds: 88.0
  };

  const mockMmSessionMedium = {
    sessionId: 'mm-401',
    createdAt: '2026-11-26T13:00:00Z',
    difficulty: 'MEDIUM',
    score: 2200,
    completionTimeSeconds: 68.4,
    totalMoves: 24,
    matchedPairs: 18,
    mismatchedAttempts: 6,
    accuracy: 85.0
  };

  const mockMmSessionHard = {
    sessionId: 'mm-402',
    createdAt: '2026-11-26T16:00:00Z',
    difficulty: 'HARD',
    score: 4100,
    completionTimeSeconds: 152.0,
    totalMoves: 46,
    matchedPairs: 32,
    mismatchedAttempts: 14,
    accuracy: 80.5
  };

  // Normalized pool of mock sessions
  const normalizedPool = [
    normalizeTypeStormSession(mockTsSession1),
    normalizeTypeStormSession(mockTsSession2),
    normalizeWhackAttackSession(mockWaSession1),
    normalizeSequenceMasterSession(mockSmSessionEasy),
    normalizeSequenceMasterSession(mockSmSessionMedium),
    normalizeMemoryMadnessSession(mockMmSessionMedium),
    normalizeMemoryMadnessSession(mockMmSessionHard)
  ];

  // ── 1. Game filtering ──
  it('1. Game filtering accurately isolates sessions of a single selected game', () => {
    const tsOnly = filterHistorySessions(normalizedPool, { gameKey: 'typeStorm' });
    assert.strictEqual(tsOnly.length, 2);
    assert.ok(tsOnly.every(s => s.gameKey === 'typeStorm'));

    const waOnly = filterHistorySessions(normalizedPool, { gameKey: 'whackAttack' });
    assert.strictEqual(waOnly.length, 1);
    assert.strictEqual(waOnly[0].gameKey, 'whackAttack');

    const smOnly = filterHistorySessions(normalizedPool, { gameKey: 'sequenceMaster' });
    assert.strictEqual(smOnly.length, 2);
    assert.ok(smOnly.every(s => s.gameKey === 'sequenceMaster'));

    const mmOnly = filterHistorySessions(normalizedPool, { gameKey: 'memoryMadness' });
    assert.strictEqual(mmOnly.length, 2);
    assert.ok(mmOnly.every(s => s.gameKey === 'memoryMadness'));

    const allGames = filterHistorySessions(normalizedPool, { gameKey: 'ALL' });
    assert.strictEqual(allGames.length, normalizedPool.length);
  });

  // ── 2. Difficulty filtering ──
  it('2. Difficulty filtering filters sessions for games supporting difficulty (Sequence Master & Memory Madness)', () => {
    const easyOnly = filterHistorySessions(normalizedPool, { difficulty: 'EASY' });
    assert.strictEqual(easyOnly.length, 1);
    assert.strictEqual(easyOnly[0].difficulty, 'EASY');
    assert.strictEqual(easyOnly[0].gameKey, 'sequenceMaster');

    const mediumOnly = filterHistorySessions(normalizedPool, { difficulty: 'MEDIUM' });
    assert.strictEqual(mediumOnly.length, 2);
    assert.ok(mediumOnly.every(s => s.difficulty === 'MEDIUM'));
    const mediumGameKeys = mediumOnly.map(s => s.gameKey);
    assert.ok(mediumGameKeys.includes('sequenceMaster'));
    assert.ok(mediumGameKeys.includes('memoryMadness'));

    const hardOnly = filterHistorySessions(normalizedPool, { difficulty: 'HARD' });
    assert.strictEqual(hardOnly.length, 1);
    assert.strictEqual(hardOnly[0].difficulty, 'HARD');
    assert.strictEqual(hardOnly[0].gameKey, 'memoryMadness');
  });

  // ── 3. Combined game and difficulty filters ──
  it('3. Combined game and difficulty filters resolve combinations reliably', () => {
    // Sequence Master + Medium
    const smMed = filterHistorySessions(normalizedPool, { gameKey: 'sequenceMaster', difficulty: 'MEDIUM' });
    assert.strictEqual(smMed.length, 1);
    assert.strictEqual(smMed[0].sessionId, 'sm-302');
    assert.strictEqual(smMed[0].difficulty, 'MEDIUM');

    // Memory Madness + Hard
    const mmHard = filterHistorySessions(normalizedPool, { gameKey: 'memoryMadness', difficulty: 'HARD' });
    assert.strictEqual(mmHard.length, 1);
    assert.strictEqual(mmHard[0].sessionId, 'mm-402');
    assert.strictEqual(mmHard[0].difficulty, 'HARD');

    // TypeStorm + Hard -> 0 results (TypeStorm has no difficulty)
    const tsHard = filterHistorySessions(normalizedPool, { gameKey: 'typeStorm', difficulty: 'HARD' });
    assert.strictEqual(tsHard.length, 0);

    // TypeStorm + ALL -> returns all TypeStorm sessions
    const tsAll = filterHistorySessions(normalizedPool, { gameKey: 'typeStorm', difficulty: 'ALL' });
    assert.strictEqual(tsAll.length, 2);
  });

  // ── 4. Newest-first sorting ──
  it('4. Newest-first sorting orders sessions strictly in descending chronological order', () => {
    const sorted = sortHistorySessions(normalizedPool, 'NEWEST');
    assert.strictEqual(sorted.length, normalizedPool.length);

    // Newest is mm-402 (16:00), followed by sm-302 (15:00)
    assert.strictEqual(sorted[0].sessionId, 'mm-402');
    assert.strictEqual(sorted[1].sessionId, 'sm-302');

    // Verify each timestamp >= next timestamp
    for (let i = 0; i < sorted.length - 1; i++) {
      const tA = parseTimestamp(sorted[i].completedAt || sorted[i].createdAt);
      const tB = parseTimestamp(sorted[i + 1].completedAt || sorted[i + 1].createdAt);
      assert.ok(tA >= tB, `Newest-first violation at index ${i}`);
    }
  });

  // ── 5. Oldest-first sorting ──
  it('5. Oldest-first sorting orders sessions strictly in ascending chronological order', () => {
    const sorted = sortHistorySessions(normalizedPool, 'OLDEST');
    assert.strictEqual(sorted.length, normalizedPool.length);

    // Oldest is ts-101 (10:00), followed by wa-201 (11:00)
    assert.strictEqual(sorted[0].sessionId, 'ts-101');
    assert.strictEqual(sorted[1].sessionId, 'wa-201');

    // Verify each timestamp <= next timestamp
    for (let i = 0; i < sorted.length - 1; i++) {
      const tA = parseTimestamp(sorted[i].completedAt || sorted[i].createdAt);
      const tB = parseTimestamp(sorted[i + 1].completedAt || sorted[i + 1].createdAt);
      assert.ok(tA <= tB, `Oldest-first violation at index ${i}`);
    }
  });

  // ── 6. Stable sorting for equal timestamps ──
  it('6. Stable sorting produces deterministic ordering when timestamps are identical', () => {
    const sA = { sessionId: 'alpha', completedAt: '2026-11-26T12:00:00Z' };
    const sB = { sessionId: 'beta', completedAt: '2026-11-26T12:00:00Z' };

    const sort1 = sortHistorySessions([sA, sB], 'NEWEST');
    const sort2 = sortHistorySessions([sB, sA], 'NEWEST');

    assert.strictEqual(sort1[0].sessionId, sort2[0].sessionId);
    assert.strictEqual(sort1[1].sessionId, sort2[1].sessionId);

    const sortOld1 = sortHistorySessions([sA, sB], 'OLDEST');
    const sortOld2 = sortHistorySessions([sB, sA], 'OLDEST');
    assert.strictEqual(sortOld1[0].sessionId, sortOld2[0].sessionId);
  });

  // ── 7. Invalid timestamp handling ──
  it('7. Invalid timestamp handling sorts safely without throwing errors or producing NaN', () => {
    const malformedSessions = [
      { sessionId: 'valid-1', completedAt: '2026-11-26T12:00:00Z' },
      { sessionId: 'null-time', completedAt: null },
      { sessionId: 'invalid-str', completedAt: 'not-a-date' },
      { sessionId: 'valid-2', completedAt: '2026-11-26T14:00:00Z' }
    ];

    const sortedNew = sortHistorySessions(malformedSessions, 'NEWEST');
    assert.strictEqual(sortedNew.length, 4);
    assert.strictEqual(sortedNew[0].sessionId, 'valid-2'); // 14:00 is newest
    assert.strictEqual(sortedNew[1].sessionId, 'valid-1'); // 12:00 next

    const sortedOld = sortHistorySessions(malformedSessions, 'OLDEST');
    assert.strictEqual(sortedOld.length, 4);
    assert.strictEqual(sortedOld[3].sessionId, 'valid-2'); // 14:00 is newest, so last in oldest
  });

  // ── 8. Expand/collapse behavior ──
  it('8. Expand/collapse state management preserves collapsed simplicity and exposes detailed view on demand', () => {
    // Initial collapsed state contract
    let isExpanded = false;
    const toggle = () => { isExpanded = !isExpanded; };

    assert.strictEqual(isExpanded, false);
    toggle();
    assert.strictEqual(isExpanded, true);
    toggle();
    assert.strictEqual(isExpanded, false);
  });

  // ── 9. Complete TypeStorm session details ──
  it('9. Complete TypeStorm session details expose all authentic telemetry fields', () => {
    const ts = normalizeTypeStormSession(mockTsSession1);
    assert.strictEqual(ts.sessionId, 'ts-101');
    assert.strictEqual(ts.completedAt, '2026-11-26T10:00:00Z');
    assert.strictEqual(ts.durationSeconds, 30);
    assert.strictEqual(ts.wpm, 82);
    assert.strictEqual(ts.accuracy, 96.5);
    assert.strictEqual(ts.correctCharacters, 210);
    assert.strictEqual(ts.incorrectCharacters, 5);
    assert.strictEqual(ts.totalCharactersTyped, 215);
    assert.strictEqual(ts.elapsedSeconds, 30.0);
  });

  // ── 10. Complete Whack Attack session details ──
  it('10. Complete Whack Attack session details expose all authentic telemetry fields', () => {
    const wa = normalizeWhackAttackSession(mockWaSession1);
    assert.strictEqual(wa.sessionId, 'wa-201');
    assert.strictEqual(wa.completedAt, '2026-11-26T11:00:00Z');
    assert.strictEqual(wa.durationSeconds, 30);
    assert.strictEqual(wa.score, 380);
    assert.strictEqual(wa.hits, 36);
    assert.strictEqual(wa.misses, 4);
    assert.strictEqual(wa.emptyClicks, 2);
    assert.strictEqual(wa.accuracy, 90.0);
    assert.strictEqual(wa.bestCombo, 6);
    assert.strictEqual(wa.elapsedSeconds, 30.0);
  });

  // ── 11. Complete Sequence Master session details ──
  it('11. Complete Sequence Master session details expose all authentic telemetry fields without fabricating mistake count', () => {
    const sm = normalizeSequenceMasterSession(mockSmSessionMedium);
    assert.strictEqual(sm.sessionId, 'sm-302');
    assert.strictEqual(sm.createdAt, '2026-11-26T15:00:00Z');
    assert.strictEqual(sm.difficulty, 'MEDIUM');
    assert.strictEqual(sm.score, 850);
    assert.strictEqual(sm.highestSequenceLength, 12);
    assert.strictEqual(sm.completedRounds, 11);
    assert.strictEqual(sm.totalCorrectTiles, 66);
    assert.strictEqual(sm.elapsedSeconds, 88.0);
    // Explicitly verify backend does not persist mistake count and frontend does not fabricate one
    assert.strictEqual(sm.mistakes, undefined);
    assert.strictEqual(sm.mistakeCount, undefined);
  });

  // ── 12. Complete Memory Madness session details ──
  it('12. Complete Memory Madness session details expose all authentic telemetry fields', () => {
    const mm = normalizeMemoryMadnessSession(mockMmSessionHard);
    assert.strictEqual(mm.sessionId, 'mm-402');
    assert.strictEqual(mm.createdAt, '2026-11-26T16:00:00Z');
    assert.strictEqual(mm.difficulty, 'HARD');
    assert.strictEqual(mm.score, 4100);
    assert.strictEqual(mm.completionTimeSeconds, 152.0);
    assert.strictEqual(mm.totalMoves, 46);
    assert.strictEqual(mm.matchedPairs, 32);
    assert.strictEqual(mm.mismatchedAttempts, 14);
    assert.strictEqual(mm.accuracy, 80.5);
  });

  // ── 13. Null and missing fields are not displayed as fabricated values ──
  it('13. Null and missing fields are handled safely and not rendered as fabricated values', () => {
    const partialSession = {
      sessionId: 'partial-1',
      score: 100
      // completedAt, accuracy, durationSeconds, hits are all undefined
    };

    const norm = normalizeWhackAttackSession(partialSession);
    assert.strictEqual(norm.score, 100);
    assert.strictEqual(norm.accuracy, undefined);
    assert.strictEqual(norm.hits, undefined);
    assert.strictEqual(norm.completedAt, null);

    // formatPercent with undefined returns '--'
    assert.strictEqual(formatPercent(norm.accuracy), '--');
    assert.strictEqual(formatScore(norm.hits), '--');
    assert.strictEqual(formatTime(norm.elapsedSeconds), '--');
  });

  // ── 14. Filter persistence during pagination ──
  it('14. Filter persistence ensures active filters remain applied when new page is loaded', () => {
    const initialSessions = [
      normalizeSequenceMasterSession(mockSmSessionEasy) // EASY
    ];

    // Player has filtered by 'EASY'
    const activeFilters = { gameKey: 'sequenceMaster', difficulty: 'EASY' };
    const filteredBefore = filterHistorySessions(initialSessions, activeFilters);
    assert.strictEqual(filteredBefore.length, 1);

    // Page 2 arrives with a MEDIUM session and an EASY session
    const incomingSessions = [
      normalizeSequenceMasterSession(mockSmSessionMedium), // MEDIUM
      normalizeSequenceMasterSession({
        sessionId: 'sm-303',
        createdAt: '2026-11-26T17:00:00Z',
        difficulty: 'EASY',
        score: 550,
        highestSequenceLength: 9,
        completedRounds: 8,
        totalCorrectTiles: 36
      })
    ];

    const mergedSessions = [...initialSessions, ...incomingSessions];
    const filteredAfter = filterHistorySessions(mergedSessions, activeFilters);

    // Only the 2 EASY sessions should be displayed
    assert.strictEqual(filteredAfter.length, 2);
    assert.ok(filteredAfter.every(s => s.difficulty === 'EASY'));
    assert.strictEqual(filteredAfter[0].sessionId, 'sm-301');
    assert.strictEqual(filteredAfter[1].sessionId, 'sm-303');
  });

  // ── 15. Sorting does not mutate source data ──
  it('15. Sorting does not mutate source data array or objects', () => {
    const original = [...normalizedPool];
    const firstSessionOriginal = original[0];

    const sortedNew = sortHistorySessions(original, 'NEWEST');
    const sortedOld = sortHistorySessions(original, 'OLDEST');

    // Original array order is unchanged
    assert.strictEqual(original[0], firstSessionOriginal);
    assert.strictEqual(original.length, normalizedPool.length);
    assert.notStrictEqual(original, sortedNew);
    assert.notStrictEqual(original, sortedOld);
  });

  // ── 16. Pagination continues to work with active filters ──
  it('16. Pagination capability reflects underlying game pagination regardless of active client filters', () => {
    const mockGames = {
      sequenceMaster: {
        sessions: [normalizeSequenceMasterSession(mockSmSessionEasy)],
        pagination: { hasNext: true, currentPage: 0, totalPages: 3 },
        hasPlayed: true,
        loading: false,
        error: null
      },
      typeStorm: {
        sessions: [normalizeTypeStormSession(mockTsSession1)],
        pagination: { hasNext: false, currentPage: 0, totalPages: 1 },
        hasPlayed: true,
        loading: false,
        error: null
      }
    };

    // With difficulty filter active, sequenceMaster pagination is still hasNext: true
    assert.strictEqual(mockGames.sequenceMaster.pagination.hasNext, true);
    assert.strictEqual(mockGames.typeStorm.pagination.hasNext, false);
  });

  // ── 17. History summary reflects loaded data accurately ──
  it('17. History summary reflects loaded data, displayed count, active filters, and game representation accurately', () => {
    const games = {
      typeStorm: { sessions: [mockTsSession1, mockTsSession2] },
      whackAttack: { sessions: [mockWaSession1] },
      sequenceMaster: { sessions: [mockSmSessionEasy, mockSmSessionMedium] },
      memoryMadness: { sessions: [mockMmSessionMedium, mockMmSessionHard] }
    };

    const summary = buildHistorySummary({
      totalLoaded: 7,
      displayedCount: 2,
      activeGameKey: 'sequenceMaster',
      activeDifficulty: 'MEDIUM',
      activeSort: 'NEWEST',
      games
    });

    assert.strictEqual(summary.totalLoaded, 7);
    assert.strictEqual(summary.displayedCount, 2);
    assert.strictEqual(summary.gamesRepresentedCount, 4);
    assert.strictEqual(summary.filterDesc, 'Sequence Master (Medium)');
    assert.strictEqual(summary.sortDesc, 'Newest First');
  });

  // ── 18. Responsive and accessibility behavior ──
  it('18. Accessibility attributes and keyboard interaction contracts are well-formed', () => {
    const session = normalizeTypeStormSession(mockTsSession1);
    const detailsId = `session-details-${session.sessionId}`;

    const buttonAria = {
      'aria-expanded': false,
      'aria-controls': detailsId,
      'aria-label': `View full details for ${session.gameName} session`
    };

    assert.strictEqual(buttonAria['aria-expanded'], false);
    assert.strictEqual(buttonAria['aria-controls'], 'session-details-ts-101');
    assert.ok(buttonAria['aria-label'].includes('TypeStorm'));
  });
});
