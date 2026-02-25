/**
 * Filter Model
 * Defines the structure and types for filtering and searching notes
 */

import { CategoryType } from './note.model';

/**
 * Sort field options
 */
export type SortField = 'date' | 'title' | 'updated' | 'created';

/**
 * Sort order options
 */
export type SortOrder = 'asc' | 'desc';

/**
 * View mode options
 */
export type ViewMode = 'list' | 'grid' | 'calendar';

/**
 * Date range for filtering
 */
export interface DateRange {
  /** Start date (inclusive) */
  start: Date | null;

  /** End date (inclusive) */
  end: Date | null;
}

/**
 * Main FilterState interface
 * Represents the current filter/search state of the application
 */
export interface FilterState {
  /** Search query for full-text search */
  searchQuery: string;

  /** Array of tag IDs to filter by (AND operation) */
  tags: string[];

  /** Array of categories to filter by (OR operation) */
  categories: CategoryType[];

  /** Date range for filtering notes */
  dateRange: DateRange;

  /** Whether to show archived notes */
  showArchived: boolean;

  /** Whether to show only pinned notes */
  showPinnedOnly: boolean;

  /** Whether to show only favorite notes */
  showFavoritesOnly: boolean;

  /** Field to sort by */
  sortBy: SortField;

  /** Sort order (ascending or descending) */
  sortOrder: SortOrder;

  /** Current view mode */
  viewMode: ViewMode;
}

/**
 * Default filter state
 */
export const DEFAULT_FILTER_STATE: FilterState = {
  searchQuery: '',
  tags: [],
  categories: [],
  dateRange: {
    start: null,
    end: null,
  },
  showArchived: false,
  showPinnedOnly: false,
  showFavoritesOnly: false,
  sortBy: 'updated',
  sortOrder: 'desc',
  viewMode: 'list',
};

/**
 * Helper function to create a new filter state with defaults
 */
export function createFilterState(partial?: Partial<FilterState>): FilterState {
  return {
    ...DEFAULT_FILTER_STATE,
    ...partial,
  };
}

/**
 * Helper function to reset filter state to defaults
 */
export function resetFilterState(): FilterState {
  return { ...DEFAULT_FILTER_STATE };
}

/**
 * Helper function to check if any filters are active
 */
export function hasActiveFilters(state: FilterState): boolean {
  return (
    state.searchQuery.length > 0 ||
    state.tags.length > 0 ||
    state.categories.length > 0 ||
    state.dateRange.start !== null ||
    state.dateRange.end !== null ||
    state.showPinnedOnly ||
    state.showFavoritesOnly ||
    state.showArchived
  );
}

/**
 * Helper function to get active filter count
 */
export function getActiveFilterCount(state: FilterState): number {
  let count = 0;

  if (state.searchQuery.length > 0) count++;
  if (state.tags.length > 0) count++;
  if (state.categories.length > 0) count++;
  if (state.dateRange.start !== null || state.dateRange.end !== null) count++;
  if (state.showPinnedOnly) count++;
  if (state.showFavoritesOnly) count++;
  if (state.showArchived) count++;

  return count;
}

/**
 * App Settings interface
 * Represents user preferences and application settings
 */
export interface AppSettings {
  /** Theme preference */
  theme: 'light' | 'dark' | 'auto';

  /** Auto-save interval in milliseconds */
  autoSaveInterval: number;

  /** Default category for new notes */
  defaultCategory: CategoryType;

  /** Whether to show markdown preview by default */
  enableMarkdownPreview: boolean;

  /** Editor font size in pixels */
  editorFontSize: number;

  /** Whether to show word count in editor */
  showWordCount: boolean;

  /** Whether to show character count in editor */
  showCharacterCount: boolean;

  /** Default view mode */
  defaultViewMode: ViewMode;

  /** Number of days to keep notes in trash before permanent deletion */
  trashRetentionDays: number;
}

/**
 * Default app settings
 */
export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'auto',
  autoSaveInterval: 3000, // 3 seconds
  defaultCategory: 'personal',
  enableMarkdownPreview: true,
  editorFontSize: 14,
  showWordCount: true,
  showCharacterCount: true,
  defaultViewMode: 'list',
  trashRetentionDays: 30,
};

/**
 * Helper function to create app settings with defaults
 */
export function createAppSettings(partial?: Partial<AppSettings>): AppSettings {
  return {
    ...DEFAULT_APP_SETTINGS,
    ...partial,
  };
}

/**
 * Statistics interface
 * Represents application statistics for the dashboard
 */
export interface AppStatistics {
  /** Total number of notes */
  totalNotes: number;

  /** Number of notes created today */
  notesToday: number;

  /** Number of notes created this week */
  notesThisWeek: number;

  /** Number of notes created this month */
  notesThisMonth: number;

  /** Total number of tags */
  totalTags: number;

  /** Number of pinned notes */
  pinnedNotes: number;

  /** Number of favorite notes */
  favoriteNotes: number;

  /** Number of archived notes */
  archivedNotes: number;

  /** Total word count across all notes */
  totalWords: number;

  /** Average words per note */
  averageWordsPerNote: number;

  /** Most used tags (sorted by usage count) */
  mostUsedTags: Array<{ tagId: string; tagName: string; count: number }>;

  /** Notes by category */
  notesByCategory: Record<CategoryType, number>;
}

/**
 * Export/Import formats
 */
export type ExportFormat = 'json' | 'markdown';

/**
 * Export options
 */
export interface ExportOptions {
  /** Export format */
  format: ExportFormat;

  /** Whether to include archived notes */
  includeArchived: boolean;

  /** Whether to include tags */
  includeTags: boolean;

  /** Date range for export (optional) */
  dateRange?: DateRange;

  /** Categories to export (optional, empty means all) */
  categories?: CategoryType[];
}
