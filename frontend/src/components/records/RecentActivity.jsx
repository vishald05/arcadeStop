import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  AlertTriangle,
  RotateCw,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Play,
  RotateCcw
} from 'lucide-react';
import ActivityFilters from './ActivityFilters';
import ActivitySessionCard from './ActivitySessionCard';
import {
  HISTORY_GAMES,
  resolveGame,
  filterHistorySessions,
  sortHistorySessions,
  buildHistorySummary
} from '../../services/historyService';

export default function RecentActivity({
  historyData,
  loading,
  error,
  isPartiallyLoaded,
  onRefresh,
  onLoadMore,
  loadingMore = {},
  gameErrors = {}
}) {
  const [activeGameFilter, setActiveGameFilter] = useState('ALL');
  const [activeDifficultyFilter, setActiveDifficultyFilter] = useState('ALL');
  const [activeSort, setActiveSort] = useState('NEWEST');

  // ── 1. Initial Loading State ──
  if (loading && !historyData) {
    return (
      <section className="recent-activity-section" aria-label="Recent Gameplay Activity">
        <div className="activity-header-wrap">
          <div className="activity-header-left">
            <div className="activity-badge-tag">
              <History size={14} />
              <span>SESSION LEDGER</span>
            </div>
            <h3 className="activity-title">RECENT ACTIVITY</h3>
            <p className="activity-subtitle">Every round tells a story. Here's yours.</p>
          </div>
        </div>

        <div className="activity-feed-grid skeleton-feed">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="skeleton-activity-card pulse" />
          ))}
        </div>
      </section>
    );
  }

  // ── 2. Complete Failure State (Isolated - does not break records page) ──
  if (error && (!historyData || historyData.totalSessionsLoaded === 0)) {
    return (
      <section className="recent-activity-section" aria-label="Recent Gameplay Activity">
        <div className="activity-header-wrap">
          <div className="activity-header-left">
            <div className="activity-badge-tag">
              <History size={14} />
              <span>SESSION LEDGER</span>
            </div>
            <h3 className="activity-title">RECENT ACTIVITY</h3>
            <p className="activity-subtitle">Every round tells a story. Here's yours.</p>
          </div>
        </div>

        <div className="activity-error-card" data-testid="activity-complete-failure">
          <ShieldAlert size={36} className="error-icon" />
          <h4 className="error-title">Activity Feed Offline</h4>
          <p className="error-desc">
            Unable to communicate with the session history service. Your records and personal bests remain safe.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRefresh}
            style={{ marginTop: '0.75rem' }}
          >
            <RotateCw size={14} />
            <span>Retry Feed Connection</span>
          </button>
        </div>
      </section>
    );
  }

  const games = historyData?.games || {};
  const totalLoaded = historyData?.totalSessionsLoaded || 0;
  const allLoadedSessions = historyData?.recentSessions || [];

  // Filter sessions client-side
  const filteredSessions = filterHistorySessions(allLoadedSessions, {
    gameKey: activeGameFilter,
    difficulty: activeDifficultyFilter
  });

  // Sort sessions client-side (pure sort)
  const displayedSessions = sortHistorySessions(filteredSessions, activeSort);

  // Compute compact summary
  const summary = buildHistorySummary({
    totalLoaded,
    displayedCount: displayedSessions.length,
    activeGameKey: activeGameFilter,
    activeDifficulty: activeDifficultyFilter,
    activeSort,
    games
  });

  const selectedGame = activeGameFilter !== 'ALL' ? resolveGame(activeGameFilter) : null;
  const isSelectedGameLoadingMore = selectedGame ? Boolean(loadingMore[selectedGame.key]) : false;
  const selectedGamePagination = selectedGame ? games[selectedGame.key]?.pagination : null;
  const hasMoreForSelectedGame = Boolean(selectedGamePagination?.hasNext);

  // Check if any game has pagination available
  const gamesWithMore = HISTORY_GAMES.filter(g => games[g.key]?.pagination?.hasNext);
  const canFetchMore = activeGameFilter === 'ALL'
    ? gamesWithMore.length > 0
    : hasMoreForSelectedGame;

  const handleResetFilters = () => {
    setActiveGameFilter('ALL');
    setActiveDifficultyFilter('ALL');
    setActiveSort('NEWEST');
  };

  const handleSelectGameFilter = (newGameKey) => {
    setActiveGameFilter(newGameKey);
    // If switching to a game that does not support difficulty, auto-reset difficulty filter
    if (newGameKey === 'typeStorm' || newGameKey === 'whackAttack') {
      setActiveDifficultyFilter('ALL');
    }
  };

  return (
    <section className="recent-activity-section" aria-label="Recent Gameplay Activity">
      {/* Section Header */}
      <div className="activity-header-wrap">
        <div className="activity-header-left">
          <div className="activity-badge-tag">
            <History size={14} />
            <span>SESSION LEDGER</span>
          </div>
          <h3 className="activity-title">RECENT ACTIVITY</h3>
          <p className="activity-subtitle">Every round tells a story. Here's yours.</p>
        </div>

        <div className="activity-header-right">
          <span className="activity-count-badge" data-testid="activity-total-count">
            {totalLoaded} {totalLoaded === 1 ? 'Session' : 'Sessions'} Loaded
          </span>
          <button
            type="button"
            className="activity-sync-btn"
            onClick={onRefresh}
            aria-label="Refresh activity feed"
            title="Refresh latest gameplay sessions"
          >
            <RotateCw size={14} />
            <span>Sync Activity</span>
          </button>
        </div>
      </div>

      {/* Partial Failure Alert */}
      {isPartiallyLoaded && (
        <div className="activity-partial-banner" role="alert" data-testid="activity-partial-banner">
          <div className="banner-icon-wrap" aria-hidden="true">
            <AlertTriangle size={16} />
          </div>
          <div className="banner-text">
            <strong>Partial History:</strong> Recent sessions for{' '}
            <span className="failed-games-list">
              {(historyData?.errors || []).map(e => resolveGame(e.game)?.name || e.game).join(', ')}
            </span>{' '}
            could not be retrieved. Showing available sessions.
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRefresh}
          >
            <RotateCw size={13} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Filter and Sort Controls */}
      <ActivityFilters
        activeGameFilter={activeGameFilter}
        onSelectGameFilter={handleSelectGameFilter}
        activeDifficultyFilter={activeDifficultyFilter}
        onSelectDifficultyFilter={setActiveDifficultyFilter}
        activeSort={activeSort}
        onSelectSort={setActiveSort}
        gamesData={games}
        totalCount={totalLoaded}
      />

      {/* Compact History Summary Banner */}
      {totalLoaded > 0 && (
        <div className="activity-summary-banner" data-testid="activity-history-summary">
          <div className="summary-main-info">
            <div className="summary-counts">
              <span className="summary-loaded-label">LOADED SESSIONS:</span>
              <span className="summary-count-num" data-testid="summary-displayed-count">{displayedSessions.length}</span>
              <span className="summary-of-total">of {totalLoaded} in feed</span>
              <span className="summary-games-dot" aria-hidden="true">•</span>
              <span className="summary-games-count" data-testid="summary-games-count">
                {summary.gamesRepresentedCount} {summary.gamesRepresentedCount === 1 ? 'game' : 'games'} active
              </span>
            </div>
            <div className="summary-filter-tags">
              <span className="summary-filter-pill" data-testid="summary-filter-desc">
                Filter: {summary.filterDesc}
              </span>
              <span className="summary-sort-pill" data-testid="summary-sort-desc">
                Sort: {summary.sortDesc}
              </span>
            </div>
          </div>
          <p className="summary-disclaimer">
            Displaying loaded session cache. Older sessions can be fetched using the Load More buttons below.
          </p>
        </div>
      )}

      {/* Empty State: No Activity Across Platform */}
      {totalLoaded === 0 && !loading && (
        <div className="activity-empty-card" data-testid="activity-empty-state">
          <div className="empty-icon-wrap" aria-hidden="true">
            <Sparkles size={28} />
          </div>
          <h4 className="empty-title">No Activity Recorded Yet</h4>
          <p className="empty-desc">
            Complete a challenge in TypeStorm, Whack Attack, Sequence Master, or Memory Madness to build your activity chronicle.
          </p>
          <Link to="/arcade" className="btn btn-primary btn-sm">
            <span>Play Now</span>
            <Play size={14} />
          </Link>
        </div>
      )}

      {/* Filtered Empty State: 0 sessions match active filters */}
      {totalLoaded > 0 && displayedSessions.length === 0 && (
        <div className="activity-empty-card filtered-empty" data-testid="activity-filtered-empty">
          <h4 className="empty-title">No Matching Sessions in Loaded History</h4>
          <p className="empty-desc">
            {canFetchMore ? (
              <>
                No currently loaded sessions match <strong>{summary.filterDesc}</strong>. More historical sessions might exist on earlier pages.
              </>
            ) : (
              <>
                No sessions found matching <strong>{summary.filterDesc}</strong> in your recorded gameplay history.
              </>
            )}
          </p>

          <div className="empty-actions-row">
            {canFetchMore && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (activeGameFilter !== 'ALL' && selectedGame) {
                    onLoadMore(selectedGame.key);
                  } else if (gamesWithMore.length > 0) {
                    onLoadMore(gamesWithMore[0].key);
                  }
                }}
                disabled={Boolean(selectedGame && isSelectedGameLoadingMore)}
              >
                <RotateCw size={13} className={isSelectedGameLoadingMore ? 'spin' : ''} />
                <span>Fetch Older Sessions</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleResetFilters}
            >
              <RotateCcw size={13} />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      )}

      {/* Sessions Feed */}
      {displayedSessions.length > 0 && (
        <div className="activity-feed-grid" data-testid="activity-feed-grid">
          {displayedSessions.map(session => (
            <ActivitySessionCard key={session.sessionId} session={session} />
          ))}
        </div>
      )}

      {/* Load More Pagination Controls */}
      {activeGameFilter !== 'ALL' && selectedGame && hasMoreForSelectedGame && (
        <div className="activity-load-more-wrap">
          <button
            type="button"
            className={`btn btn-secondary activity-load-more-btn ${isSelectedGameLoadingMore ? 'loading' : ''}`}
            onClick={() => onLoadMore(selectedGame.key)}
            disabled={isSelectedGameLoadingMore}
            data-testid={`load-more-${selectedGame.key}`}
          >
            <RotateCw size={15} className={isSelectedGameLoadingMore ? 'spin' : ''} />
            <span>{isSelectedGameLoadingMore ? `Loading ${selectedGame.name}...` : `Load More ${selectedGame.name} Sessions`}</span>
          </button>
        </div>
      )}

      {/* Load More Chips when viewing 'ALL' and some games have more */}
      {activeGameFilter === 'ALL' && gamesWithMore.length > 0 && (
        <div className="activity-load-more-chips-section">
          <span className="chips-label">More historical sessions available in archive:</span>
          <div className="chips-row">
            {gamesWithMore.map(g => {
              const isGameLoading = Boolean(loadingMore[g.key]);
              return (
                <button
                  key={g.key}
                  type="button"
                  className="activity-chip-btn"
                  onClick={() => onLoadMore(g.key)}
                  disabled={isGameLoading}
                  data-testid={`load-more-chip-${g.key}`}
                >
                  <RotateCw size={12} className={isGameLoading ? 'spin' : ''} />
                  <span>{isGameLoading ? `Loading...` : `+ Load More ${g.name}`}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination Error Banner if a load-more attempt failed */}
      {selectedGame && gameErrors[selectedGame.key] && (
        <div className="activity-pagination-error" role="alert" data-testid="pagination-error">
          <AlertTriangle size={14} />
          <span>{gameErrors[selectedGame.key]}</span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => onLoadMore(selectedGame.key)}
          >
            Retry
          </button>
        </div>
      )}
    </section>
  );
}
