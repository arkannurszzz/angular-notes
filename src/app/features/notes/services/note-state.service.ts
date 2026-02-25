/**
 * Note State Service
 * Signal-based reactive state management for notes
 */

import { Injectable, signal, computed } from '@angular/core';
import { Note, FilterState, DEFAULT_FILTER_STATE } from '../../../core/models';
import { NoteService } from './note.service';

@Injectable({
  providedIn: 'root',
})
export class NoteStateService {
  // ============================================
  // Signals (State)
  // ============================================

  /** All notes loaded in memory */
  private _notes = signal<Note[]>([]);

  /** Currently selected/editing note */
  private _selectedNote = signal<Note | null>(null);

  /** Filter state */
  private _filterState = signal<FilterState>({ ...DEFAULT_FILTER_STATE });

  /** Loading state */
  private _isLoading = signal<boolean>(false);

  /** Error state */
  private _error = signal<string | null>(null);

  // ============================================
  // Computed Signals (Derived State)
  // ============================================

  /** Read-only access to all notes */
  readonly notes = this._notes.asReadonly();

  /** Read-only access to selected note */
  readonly selectedNote = this._selectedNote.asReadonly();

  /** Read-only access to filter state */
  readonly filterState = this._filterState.asReadonly();

  /** Read-only access to loading state */
  readonly isLoading = this._isLoading.asReadonly();

  /** Read-only access to error state */
  readonly error = this._error.asReadonly();

  /** Filtered and sorted notes based on current filter state */
  readonly filteredNotes = computed(() => {
    let notes = this._notes();
    const filters = this._filterState();

    // Filter archived
    if (!filters.showArchived) {
      notes = notes.filter((note) => !note.isArchived);
    }

    // Filter pinned only
    if (filters.showPinnedOnly) {
      notes = notes.filter((note) => note.isPinned);
    }

    // Filter favorites only
    if (filters.showFavoritesOnly) {
      notes = notes.filter((note) => note.isFavorite);
    }

    // Filter by search query
    if (filters.searchQuery.trim().length > 0) {
      const query = filters.searchQuery.toLowerCase();
      notes = notes.filter(
        (note) =>
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query)
      );
    }

    // Filter by tags (AND operation)
    if (filters.tags.length > 0) {
      notes = notes.filter((note) =>
        filters.tags.every((tagId) => note.tags.includes(tagId))
      );
    }

    // Filter by categories (OR operation)
    if (filters.categories.length > 0) {
      notes = notes.filter((note) => filters.categories.includes(note.category));
    }

    // Filter by date range
    if (filters.dateRange.start || filters.dateRange.end) {
      notes = notes.filter((note) => {
        const noteDate = new Date(note.date);

        if (filters.dateRange.start && filters.dateRange.end) {
          return (
            noteDate >= filters.dateRange.start &&
            noteDate <= filters.dateRange.end
          );
        } else if (filters.dateRange.start) {
          return noteDate >= filters.dateRange.start;
        } else if (filters.dateRange.end) {
          return noteDate <= filters.dateRange.end;
        }

        return true;
      });
    }

    // Sort notes
    const sorted = [...notes].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (filters.sortBy) {
        case 'date':
          aValue = new Date(a.date).getTime();
          bValue = new Date(b.date).getTime();
          break;
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'created':
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
        case 'updated':
        default:
          aValue = new Date(a.updatedAt).getTime();
          bValue = new Date(b.updatedAt).getTime();
          break;
      }

      if (filters.sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return sorted;
  });

  /** Pinned notes (sorted to top) */
  readonly pinnedNotes = computed(() =>
    this._notes().filter((note) => note.isPinned && !note.isArchived)
  );

  /** Favorite notes */
  readonly favoriteNotes = computed(() =>
    this._notes().filter((note) => note.isFavorite && !note.isArchived)
  );

  /** Archived notes */
  readonly archivedNotes = computed(() =>
    this._notes().filter((note) => note.isArchived)
  );

  /** Total note count (excluding archived) */
  readonly totalNotes = computed(() =>
    this._notes().filter((note) => !note.isArchived).length
  );

  /** Filtered note count */
  readonly filteredNoteCount = computed(() => this.filteredNotes().length);

  constructor(private noteService: NoteService) {
    this.loadNotes();
  }

  // ============================================
  // Actions (State Updates)
  // ============================================

  /**
   * Load all notes from storage
   */
  async loadNotes(): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const notes = await this.noteService.getAllNotes({
        includeArchived: true,
      });
      this._notes.set(notes);
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to load notes'
      );
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Reload notes (refresh from storage)
   */
  async reloadNotes(): Promise<void> {
    await this.loadNotes();
  }

  /**
   * Select a note
   */
  async selectNote(id: string | null): Promise<void> {
    if (id === null) {
      this._selectedNote.set(null);
      return;
    }

    const note = await this.noteService.getNote(id);
    this._selectedNote.set(note || null);
  }

  /**
   * Clear selected note
   */
  clearSelectedNote(): void {
    this._selectedNote.set(null);
  }

  /**
   * Update filter state
   */
  updateFilters(partialFilters: Partial<FilterState>): void {
    this._filterState.update((current) => ({
      ...current,
      ...partialFilters,
    }));
  }

  /**
   * Reset filters to default
   */
  resetFilters(): void {
    this._filterState.set({ ...DEFAULT_FILTER_STATE });
  }

  /**
   * Set search query
   */
  setSearchQuery(query: string): void {
    this._filterState.update((current) => ({
      ...current,
      searchQuery: query,
    }));
  }

  /**
   * Toggle tag filter
   */
  toggleTagFilter(tagId: string): void {
    this._filterState.update((current) => {
      const tags = current.tags.includes(tagId)
        ? current.tags.filter((t) => t !== tagId)
        : [...current.tags, tagId];

      return { ...current, tags };
    });
  }

  /**
   * Toggle category filter
   */
  toggleCategoryFilter(category: string): void {
    this._filterState.update((current) => {
      const categories = current.categories.includes(category as any)
        ? current.categories.filter((c) => c !== category)
        : [...current.categories, category as any];

      return { ...current, categories };
    });
  }

  /**
   * Set date range filter
   */
  setDateRange(start: Date | null, end: Date | null): void {
    this._filterState.update((current) => ({
      ...current,
      dateRange: { start, end },
    }));
  }

  /**
   * Set sort options
   */
  setSortOptions(sortBy: FilterState['sortBy'], sortOrder: FilterState['sortOrder']): void {
    this._filterState.update((current) => ({
      ...current,
      sortBy,
      sortOrder,
    }));
  }

  /**
   * Set view mode
   */
  setViewMode(viewMode: FilterState['viewMode']): void {
    this._filterState.update((current) => ({
      ...current,
      viewMode,
    }));
  }

  // ============================================
  // Note Operations (with state updates)
  // ============================================

  /**
   * Create a note and update state
   */
  async createNote(dto: Parameters<typeof this.noteService.createNote>[0]): Promise<Note> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const note = await this.noteService.createNote(dto);

      // Add to state
      this._notes.update((notes) => [...notes, note]);

      return note;
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to create note'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Update a note and update state
   */
  async updateNote(
    id: string,
    dto: Parameters<typeof this.noteService.updateNote>[1]
  ): Promise<Note> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const updated = await this.noteService.updateNote(id, dto);

      // Update in state
      this._notes.update((notes) =>
        notes.map((note) => (note.id === id ? updated : note))
      );

      // Update selected note if it's the one being updated
      if (this._selectedNote()?.id === id) {
        this._selectedNote.set(updated);
      }

      return updated;
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to update note'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Delete a note and update state
   */
  async deleteNote(id: string): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      await this.noteService.deleteNote(id);

      // Remove from state
      this._notes.update((notes) => notes.filter((note) => note.id !== id));

      // Clear selected note if it's the one being deleted
      if (this._selectedNote()?.id === id) {
        this._selectedNote.set(null);
      }
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to delete note'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Toggle pin status
   */
  async togglePin(id: string): Promise<void> {
    const newPinStatus = await this.noteService.togglePin(id);

    this._notes.update((notes) =>
      notes.map((note) =>
        note.id === id
          ? { ...note, isPinned: newPinStatus, updatedAt: new Date() }
          : note
      )
    );
  }

  /**
   * Toggle favorite status
   */
  async toggleFavorite(id: string): Promise<void> {
    const newFavoriteStatus = await this.noteService.toggleFavorite(id);

    this._notes.update((notes) =>
      notes.map((note) =>
        note.id === id
          ? { ...note, isFavorite: newFavoriteStatus, updatedAt: new Date() }
          : note
      )
    );
  }

  /**
   * Archive a note
   */
  async archiveNote(id: string): Promise<void> {
    await this.noteService.archiveNote(id);

    this._notes.update((notes) =>
      notes.map((note) =>
        note.id === id
          ? { ...note, isArchived: true, updatedAt: new Date() }
          : note
      )
    );
  }

  /**
   * Restore a note from archive
   */
  async restoreNote(id: string): Promise<void> {
    await this.noteService.restoreNote(id);

    this._notes.update((notes) =>
      notes.map((note) =>
        note.id === id
          ? { ...note, isArchived: false, updatedAt: new Date() }
          : note
      )
    );
  }

  /**
   * Duplicate a note
   */
  async duplicateNote(id: string): Promise<Note> {
    const duplicated = await this.noteService.duplicateNote(id);

    this._notes.update((notes) => [...notes, duplicated]);

    return duplicated;
  }

  /**
   * Clear error
   */
  clearError(): void {
    this._error.set(null);
  }
}
