import React, { useState } from 'react';
import { Clock, ChevronDown, ChevronUp } from 'lucide-react';
import {
  formatTime,
  formatScore,
  formatPercent,
  formatDateTime,
  formatRelativeTime,
  getGameMeta
} from './formatters';

function isPresent(val) {
  return val !== undefined && val !== null && !Number.isNaN(val);
}

export default function ActivitySessionCard({ session }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!session) return null;

  const meta = getGameMeta(session.gameId);
  const IconComponent = meta.icon;

  const rawTimestamp = session.completedAt || session.createdAt;
  const relativeTime = formatRelativeTime(rawTimestamp);
  const fullDateTime = formatDateTime(rawTimestamp);

  const toggleExpanded = () => setIsExpanded(prev => !prev);

  const detailsId = `session-details-${session.sessionId || Math.random().toString(36).slice(2)}`;

  return (
    <article
      className={`activity-session-card ${isExpanded ? 'expanded' : ''}`}
      data-testid={`activity-session-${session.sessionId}`}
      data-game={session.gameId}
    >
      {/* Header Row */}
      <div className="activity-card-header">
        <div className="activity-game-info">
          <div className="activity-game-icon-box" aria-hidden="true">
            <IconComponent size={18} strokeWidth={2.2} />
          </div>
          <div>
            <div className="activity-title-row">
              <h4 className="activity-game-name">{session.gameName}</h4>
              {session.difficulty && (
                <span className={`activity-diff-badge diff-${session.difficulty.toLowerCase()}`}>
                  {session.difficulty}
                </span>
              )}
            </div>
            <span className="activity-game-cat">{meta.category}</span>
          </div>
        </div>

        <div className="activity-card-header-actions">
          <div className="activity-timestamp-box" title={fullDateTime}>
            <Clock size={12} className="time-icon" />
            <span className="activity-rel-time">{relativeTime}</span>
          </div>

          <button
            type="button"
            className={`activity-details-toggle-btn ${isExpanded ? 'open' : ''}`}
            onClick={toggleExpanded}
            aria-expanded={isExpanded}
            aria-controls={detailsId}
            aria-label={`${isExpanded ? 'Hide' : 'View'} full details for ${session.gameName} session`}
            data-testid={`expand-btn-${session.sessionId}`}
          >
            <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Primary Game-Specific Metrics Row (Always Visible) */}
      <div className="activity-metrics-row">
        {session.gameKey === 'typeStorm' && (
          <>
            <div className="activity-metric-item highlight">
              <span className="metric-tag">SPEED</span>
              <span className="metric-num">{session.wpm} WPM</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">ACCURACY</span>
              <span className="metric-num">{formatPercent(session.accuracy)}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">DURATION</span>
              <span className="metric-num">{session.durationSeconds}s</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">TYPED</span>
              <span className="metric-num">
                {session.correctCharacters} <small className="metric-sub">/ {session.incorrectCharacters} err</small>
              </span>
            </div>
          </>
        )}

        {session.gameKey === 'whackAttack' && (
          <>
            <div className="activity-metric-item highlight">
              <span className="metric-tag">SCORE</span>
              <span className="metric-num">{formatScore(session.score)}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">ACCURACY</span>
              <span className="metric-num">{formatPercent(session.accuracy)}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">HITS</span>
              <span className="metric-num">
                {session.hits} <small className="metric-sub">/ {session.misses} miss</small>
              </span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">BEST COMBO</span>
              <span className="metric-num">{session.bestCombo || session.highestCombo || 0}x</span>
            </div>
          </>
        )}

        {session.gameKey === 'sequenceMaster' && (
          <>
            <div className="activity-metric-item highlight">
              <span className="metric-tag">SCORE</span>
              <span className="metric-num">{formatScore(session.score)}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">MAX SEQUENCE</span>
              <span className="metric-num">{session.highestSequenceLength || session.sequenceLength || 0}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">ROUNDS</span>
              <span className="metric-num">{session.completedRounds}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">TILES</span>
              <span className="metric-num">{session.totalCorrectTiles} correct</span>
            </div>
          </>
        )}

        {session.gameKey === 'memoryMadness' && (
          <>
            <div className="activity-metric-item highlight">
              <span className="metric-tag">SCORE</span>
              <span className="metric-num">{formatScore(session.score)}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">TIME</span>
              <span className="metric-num">
                {formatTime(session.completionTimeSeconds || session.completionTime)}
              </span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">MOVES</span>
              <span className="metric-num">{session.totalMoves || session.moves}</span>
            </div>
            <div className="activity-metric-item">
              <span className="metric-tag">PAIRS</span>
              <span className="metric-num">{session.matchedPairs} matched</span>
            </div>
          </>
        )}
      </div>

      {/* Expandable Session Details Panel */}
      {isExpanded && (
        <div
          id={detailsId}
          className="activity-expanded-details"
          role="region"
          aria-label={`Telemetry details for ${session.gameName} session`}
          data-testid={`session-details-panel-${session.sessionId}`}
        >
          <div className="details-header">
            <span className="details-title">COMPLETE SESSION TELEMETRY</span>
          </div>

          <div className="details-grid">
            {/* Common: Session ID */}
            {isPresent(session.sessionId) && (
              <div className="details-item" data-field="sessionId">
                <span className="details-label">SESSION ID</span>
                <span className="details-value monospace" title={session.sessionId}>
                  {session.sessionId}
                </span>
              </div>
            )}

            {/* Common: Completion Timestamp */}
            {isPresent(rawTimestamp) && (
              <div className="details-item" data-field="completedAt">
                <span className="details-label">COMPLETED AT</span>
                <span className="details-value">{fullDateTime}</span>
              </div>
            )}

            {/* Game-Specific Fields: TypeStorm */}
            {session.gameKey === 'typeStorm' && (
              <>
                {isPresent(session.durationSeconds) && (
                  <div className="details-item" data-field="duration">
                    <span className="details-label">TARGET DURATION</span>
                    <span className="details-value">{session.durationSeconds}s</span>
                  </div>
                )}
                {isPresent(session.wpm) && (
                  <div className="details-item" data-field="wpm">
                    <span className="details-label">TYPING SPEED</span>
                    <span className="details-value">{session.wpm} WPM</span>
                  </div>
                )}
                {isPresent(session.accuracy) && (
                  <div className="details-item" data-field="accuracy">
                    <span className="details-label">ACCURACY</span>
                    <span className="details-value">{formatPercent(session.accuracy)}</span>
                  </div>
                )}
                {isPresent(session.correctCharacters) && (
                  <div className="details-item" data-field="correctCharacters">
                    <span className="details-label">CORRECT CHARACTERS</span>
                    <span className="details-value">{formatScore(session.correctCharacters)}</span>
                  </div>
                )}
                {isPresent(session.incorrectCharacters) && (
                  <div className="details-item" data-field="incorrectCharacters">
                    <span className="details-label">INCORRECT CHARACTERS</span>
                    <span className="details-value">{formatScore(session.incorrectCharacters)}</span>
                  </div>
                )}
                {isPresent(session.totalCharactersTyped) && (
                  <div className="details-item" data-field="totalCharactersTyped">
                    <span className="details-label">TOTAL CHARACTERS</span>
                    <span className="details-value">{formatScore(session.totalCharactersTyped)}</span>
                  </div>
                )}
                {isPresent(session.elapsedSeconds) && (
                  <div className="details-item" data-field="elapsedSeconds">
                    <span className="details-label">ELAPSED TIME</span>
                    <span className="details-value">{Number(session.elapsedSeconds).toFixed(1)}s</span>
                  </div>
                )}
              </>
            )}

            {/* Game-Specific Fields: Whack Attack */}
            {session.gameKey === 'whackAttack' && (
              <>
                {isPresent(session.durationSeconds) && (
                  <div className="details-item" data-field="duration">
                    <span className="details-label">TARGET DURATION</span>
                    <span className="details-value">{session.durationSeconds}s</span>
                  </div>
                )}
                {isPresent(session.score) && (
                  <div className="details-item" data-field="score">
                    <span className="details-label">TOTAL SCORE</span>
                    <span className="details-value">{formatScore(session.score)}</span>
                  </div>
                )}
                {isPresent(session.hits) && (
                  <div className="details-item" data-field="hits">
                    <span className="details-label">HITS</span>
                    <span className="details-value">{formatScore(session.hits)}</span>
                  </div>
                )}
                {isPresent(session.misses) && (
                  <div className="details-item" data-field="misses">
                    <span className="details-label">MISSED TARGETS</span>
                    <span className="details-value">{formatScore(session.misses)}</span>
                  </div>
                )}
                {isPresent(session.emptyClicks) && (
                  <div className="details-item" data-field="emptyClicks">
                    <span className="details-label">EMPTY CLICKS</span>
                    <span className="details-value">{formatScore(session.emptyClicks)}</span>
                  </div>
                )}
                {isPresent(session.accuracy) && (
                  <div className="details-item" data-field="accuracy">
                    <span className="details-label">ACCURACY</span>
                    <span className="details-value">{formatPercent(session.accuracy)}</span>
                  </div>
                )}
                {isPresent(session.bestCombo || session.highestCombo) && (
                  <div className="details-item" data-field="bestCombo">
                    <span className="details-label">BEST COMBO</span>
                    <span className="details-value">{session.bestCombo || session.highestCombo}x</span>
                  </div>
                )}
                {isPresent(session.elapsedSeconds) && (
                  <div className="details-item" data-field="elapsedSeconds">
                    <span className="details-label">ELAPSED TIME</span>
                    <span className="details-value">{Number(session.elapsedSeconds).toFixed(1)}s</span>
                  </div>
                )}
              </>
            )}

            {/* Game-Specific Fields: Sequence Master */}
            {session.gameKey === 'sequenceMaster' && (
              <>
                {isPresent(session.difficulty) && (
                  <div className="details-item" data-field="difficulty">
                    <span className="details-label">DIFFICULTY</span>
                    <span className="details-value">{session.difficulty}</span>
                  </div>
                )}
                {isPresent(session.score) && (
                  <div className="details-item" data-field="score">
                    <span className="details-label">FINAL SCORE</span>
                    <span className="details-value">{formatScore(session.score)}</span>
                  </div>
                )}
                {isPresent(session.highestSequenceLength || session.sequenceLength) && (
                  <div className="details-item" data-field="highestSequenceLength">
                    <span className="details-label">MAX SEQUENCE LENGTH</span>
                    <span className="details-value">{session.highestSequenceLength || session.sequenceLength}</span>
                  </div>
                )}
                {isPresent(session.completedRounds) && (
                  <div className="details-item" data-field="completedRounds">
                    <span className="details-label">COMPLETED ROUNDS</span>
                    <span className="details-value">{session.completedRounds}</span>
                  </div>
                )}
                {isPresent(session.totalCorrectTiles) && (
                  <div className="details-item" data-field="totalCorrectTiles">
                    <span className="details-label">TOTAL CORRECT TILES</span>
                    <span className="details-value">{formatScore(session.totalCorrectTiles)}</span>
                  </div>
                )}
                {isPresent(session.elapsedSeconds) && (
                  <div className="details-item" data-field="elapsedSeconds">
                    <span className="details-label">ELAPSED TIME</span>
                    <span className="details-value">{Number(session.elapsedSeconds).toFixed(1)}s</span>
                  </div>
                )}
              </>
            )}

            {/* Game-Specific Fields: Memory Madness */}
            {session.gameKey === 'memoryMadness' && (
              <>
                {isPresent(session.difficulty) && (
                  <div className="details-item" data-field="difficulty">
                    <span className="details-label">DIFFICULTY</span>
                    <span className="details-value">{session.difficulty}</span>
                  </div>
                )}
                {isPresent(session.score) && (
                  <div className="details-item" data-field="score">
                    <span className="details-label">FINAL SCORE</span>
                    <span className="details-value">{formatScore(session.score)}</span>
                  </div>
                )}
                {isPresent(session.completionTimeSeconds || session.completionTime) && (
                  <div className="details-item" data-field="completionTime">
                    <span className="details-label">COMPLETION TIME</span>
                    <span className="details-value">
                      {formatTime(session.completionTimeSeconds || session.completionTime)} (
                      {Number(session.completionTimeSeconds || session.completionTime).toFixed(1)}s)
                    </span>
                  </div>
                )}
                {isPresent(session.totalMoves || session.moves) && (
                  <div className="details-item" data-field="moves">
                    <span className="details-label">TOTAL MOVES</span>
                    <span className="details-value">{session.totalMoves || session.moves}</span>
                  </div>
                )}
                {isPresent(session.matchedPairs) && (
                  <div className="details-item" data-field="matchedPairs">
                    <span className="details-label">MATCHED PAIRS</span>
                    <span className="details-value">{session.matchedPairs}</span>
                  </div>
                )}
                {isPresent(session.mismatchedAttempts ?? session.mismatches) && (
                  <div className="details-item" data-field="mismatches">
                    <span className="details-label">MISMATCHES</span>
                    <span className="details-value">{session.mismatchedAttempts ?? session.mismatches}</span>
                  </div>
                )}
                {isPresent(session.accuracy) && (
                  <div className="details-item" data-field="accuracy">
                    <span className="details-label">ACCURACY</span>
                    <span className="details-value">{formatPercent(session.accuracy)}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
