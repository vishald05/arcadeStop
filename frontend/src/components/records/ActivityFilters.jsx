import React from 'react';
import { ArrowUpDown, Filter, RotateCcw } from 'lucide-react';
import { HISTORY_GAMES } from '../../services/historyService';
import { getGameMeta } from './formatters';

const DIFFICULTIES = [
  { key: 'ALL', label: 'All Difficulties' },
  { key: 'EASY', label: 'Easy' },
  { key: 'MEDIUM', label: 'Medium' },
  { key: 'HARD', label: 'Hard' }
];

const SORT_OPTIONS = [
  { key: 'NEWEST', label: 'Newest First' },
  { key: 'OLDEST', label: 'Oldest First' }
];

export default function ActivityFilters({
  activeFilter,
  activeGameFilter,
  onSelectFilter,
  onSelectGameFilter,
  activeDifficultyFilter = 'ALL',
  onSelectDifficultyFilter,
  activeSort = 'NEWEST',
  onSelectSort,
  gamesData = {},
  totalCount = 0
}) {
  const currentGame = activeGameFilter || activeFilter || 'ALL';
  const handleSelectGame = onSelectGameFilter || onSelectFilter;

  // Difficulty filter is relevant for All Games, Sequence Master, and Memory Madness
  const isDifficultyRelevant =
    currentGame === 'ALL' ||
    currentGame === 'sequenceMaster' ||
    currentGame === 'sequence-master' ||
    currentGame === 'memoryMadness' ||
    currentGame === 'memory-madness';

  const filterOptions = [
    { key: 'ALL', label: 'All Games', count: totalCount },
    ...HISTORY_GAMES.map(g => ({
      key: g.key,
      id: g.id,
      label: g.name,
      count: gamesData?.[g.key]?.sessions?.length ?? 0
    }))
  ];

  const hasActiveCustomFilters =
    currentGame !== 'ALL' ||
    activeDifficultyFilter !== 'ALL' ||
    activeSort !== 'NEWEST';

  const handleResetFilters = () => {
    if (handleSelectGame) handleSelectGame('ALL');
    if (onSelectDifficultyFilter) onSelectDifficultyFilter('ALL');
    if (onSelectSort) onSelectSort('NEWEST');
  };

  return (
    <div className="activity-filters-container" aria-label="Activity filter and sort controls">
      {/* Game Filter Bar */}
      <div className="activity-filters-row" role="tablist" aria-label="Filter activity by game">
        {filterOptions.map(opt => {
          const isActive = currentGame === opt.key;
          const meta = opt.id ? getGameMeta(opt.id) : null;
          const IconComponent = meta?.icon;

          return (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`activity-filter-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleSelectGame && handleSelectGame(opt.key)}
              data-testid={`activity-filter-${opt.key}`}
            >
              {IconComponent && <IconComponent size={14} className="filter-icon" />}
              <span className="filter-label">{opt.label}</span>
              <span className="filter-count">{opt.count}</span>
            </button>
          );
        })}
      </div>

      {/* Secondary Controls: Difficulty Filter & Sorting */}
      <div className="activity-secondary-controls">
        {/* Difficulty Filter Pills (Only shown when relevant) */}
        {isDifficultyRelevant && onSelectDifficultyFilter && (
          <div className="activity-difficulty-group" role="group" aria-label="Filter activity by difficulty">
            <span className="controls-label">
              <Filter size={12} className="label-icon" />
              <span>DIFFICULTY:</span>
            </span>
            <div className="difficulty-pills">
              {DIFFICULTIES.map(diff => {
                const isDiffActive = activeDifficultyFilter === diff.key;
                return (
                  <button
                    key={diff.key}
                    type="button"
                    className={`activity-diff-pill ${isDiffActive ? 'active' : ''} ${diff.key !== 'ALL' ? `pill-${diff.key.toLowerCase()}` : ''}`}
                    onClick={() => onSelectDifficultyFilter(diff.key)}
                    aria-pressed={isDiffActive}
                    data-testid={`difficulty-filter-${diff.key}`}
                  >
                    {diff.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sort Order Selector */}
        {onSelectSort && (
          <div className="activity-sort-group" role="group" aria-label="Sort activity sessions">
            <span className="controls-label">
              <ArrowUpDown size={12} className="label-icon" />
              <span>SORT:</span>
            </span>
            <div className="sort-pills">
              {SORT_OPTIONS.map(opt => {
                const isSortActive = activeSort === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`activity-sort-pill ${isSortActive ? 'active' : ''}`}
                    onClick={() => onSelectSort(opt.key)}
                    aria-pressed={isSortActive}
                    data-testid={`sort-${opt.key}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Clear Filters Button */}
        {hasActiveCustomFilters && (
          <button
            type="button"
            className="activity-reset-filters-btn"
            onClick={handleResetFilters}
            title="Reset all filters and sort order to defaults"
            data-testid="reset-filters-btn"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
