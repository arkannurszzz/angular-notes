/**
 * Tag State Service
 * Signal-based reactive state management for tags
 */

import { Injectable, signal, computed } from '@angular/core';
import { Tag } from '../../../core/models';
import { TagService } from './tag.service';

@Injectable({
  providedIn: 'root',
})
export class TagStateService {
  // ============================================
  // Signals (State)
  // ============================================

  /** All tags loaded in memory */
  private _tags = signal<Tag[]>([]);

  /** Currently selected tag (for editing/viewing) */
  private _selectedTag = signal<Tag | null>(null);

  /** Loading state */
  private _isLoading = signal<boolean>(false);

  /** Error state */
  private _error = signal<string | null>(null);

  // ============================================
  // Computed Signals (Derived State)
  // ============================================

  /** Read-only access to all tags */
  readonly tags = this._tags.asReadonly();

  /** Read-only access to selected tag */
  readonly selectedTag = this._selectedTag.asReadonly();

  /** Read-only access to loading state */
  readonly isLoading = this._isLoading.asReadonly();

  /** Read-only access to error state */
  readonly error = this._error.asReadonly();

  /** Tags sorted alphabetically by name */
  readonly tagsByName = computed(() => {
    return [...this._tags()].sort((a, b) => a.name.localeCompare(b.name));
  });

  /** Tags sorted by usage (most used first) */
  readonly tagsByUsage = computed(() => {
    return [...this._tags()].sort((a, b) => b.noteCount - a.noteCount);
  });

  /** Tags sorted by creation date (newest first) */
  readonly tagsByDate = computed(() => {
    return [...this._tags()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });

  /** Most used tags (top 10) */
  readonly mostUsedTags = computed(() => {
    return this.tagsByUsage().slice(0, 10);
  });

  /** Unused tags (note count = 0) */
  readonly unusedTags = computed(() => {
    return this._tags().filter((tag) => tag.noteCount === 0);
  });

  /** Total tag count */
  readonly totalTags = computed(() => this._tags().length);

  /** Unused tag count */
  readonly unusedTagCount = computed(() => this.unusedTags().length);

  /** Total tag usage across all notes */
  readonly totalUsage = computed(() => {
    return this._tags().reduce((sum, tag) => sum + tag.noteCount, 0);
  });

  /** Average tag usage */
  readonly averageUsage = computed(() => {
    const total = this.totalTags();
    return total > 0 ? this.totalUsage() / total : 0;
  });

  constructor(private tagService: TagService) {
    this.loadTags();
  }

  // ============================================
  // Actions (State Updates)
  // ============================================

  /**
   * Load all tags from storage
   */
  async loadTags(): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const tags = await this.tagService.getAllTags();
      this._tags.set(tags);
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to load tags'
      );
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Reload tags (refresh from storage)
   */
  async reloadTags(): Promise<void> {
    await this.loadTags();
  }

  /**
   * Select a tag
   */
  async selectTag(id: string | null): Promise<void> {
    if (id === null) {
      this._selectedTag.set(null);
      return;
    }

    const tag = await this.tagService.getTag(id);
    this._selectedTag.set(tag || null);
  }

  /**
   * Clear selected tag
   */
  clearSelectedTag(): void {
    this._selectedTag.set(null);
  }

  /**
   * Get tag by name
   */
  getTagByName(name: string): Tag | undefined {
    return this._tags().find(
      (tag) => tag.name.toLowerCase() === name.toLowerCase()
    );
  }

  /**
   * Get tag by ID
   */
  getTagById(id: string): Tag | undefined {
    return this._tags().find((tag) => tag.id === id);
  }

  /**
   * Search tags by name
   */
  searchTags(query: string): Tag[] {
    if (!query || query.trim().length === 0) {
      return this._tags();
    }

    const lowerQuery = query.toLowerCase();
    return this._tags().filter((tag) =>
      tag.name.toLowerCase().includes(lowerQuery)
    );
  }

  // ============================================
  // Tag Operations (with state updates)
  // ============================================

  /**
   * Create a tag and update state
   */
  async createTag(dto: Parameters<typeof this.tagService.createTag>[0]): Promise<Tag> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const tag = await this.tagService.createTag(dto);

      // Add to state
      this._tags.update((tags) => [...tags, tag]);

      return tag;
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to create tag'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Update a tag and update state
   */
  async updateTag(
    id: string,
    dto: Parameters<typeof this.tagService.updateTag>[1]
  ): Promise<Tag> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      const updated = await this.tagService.updateTag(id, dto);

      // Update in state
      this._tags.update((tags) =>
        tags.map((tag) => (tag.id === id ? updated : tag))
      );

      // Update selected tag if it's the one being updated
      if (this._selectedTag()?.id === id) {
        this._selectedTag.set(updated);
      }

      return updated;
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to update tag'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Delete a tag and update state
   */
  async deleteTag(id: string): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      await this.tagService.deleteTag(id);

      // Remove from state
      this._tags.update((tags) => tags.filter((tag) => tag.id !== id));

      // Clear selected tag if it's the one being deleted
      if (this._selectedTag()?.id === id) {
        this._selectedTag.set(null);
      }
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to delete tag'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Get or create a tag by name
   */
  async getOrCreateTag(name: string, color?: string): Promise<Tag> {
    const existing = this.getTagByName(name);
    if (existing) {
      return existing;
    }

    return await this.createTag({ name, color });
  }

  /**
   * Update tag note count
   */
  async updateTagNoteCount(tagId: string): Promise<void> {
    await this.tagService.updateTagNoteCount(tagId);

    // Refresh the tag from storage
    const tag = await this.tagService.getTag(tagId);
    if (tag) {
      this._tags.update((tags) =>
        tags.map((t) => (t.id === tagId ? tag : t))
      );
    }
  }

  /**
   * Update all tag note counts
   */
  async updateAllTagNoteCounts(): Promise<void> {
    await this.tagService.updateAllTagNoteCounts();
    await this.reloadTags();
  }

  /**
   * Merge tags
   */
  async mergeTags(sourceTagId: string, targetTagId: string): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);

    try {
      await this.tagService.mergeTags(sourceTagId, targetTagId);

      // Remove source tag from state
      this._tags.update((tags) => tags.filter((tag) => tag.id !== sourceTagId));

      // Update target tag note count
      await this.updateTagNoteCount(targetTagId);
    } catch (error) {
      this._error.set(
        error instanceof Error ? error.message : 'Failed to merge tags'
      );
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Rename a tag
   */
  async renameTag(id: string, newName: string): Promise<void> {
    await this.updateTag(id, { name: newName });
  }

  /**
   * Change tag color
   */
  async changeTagColor(id: string, newColor: string): Promise<void> {
    await this.updateTag(id, { color: newColor });
  }

  /**
   * Cleanup unused tags
   */
  async cleanupUnusedTags(): Promise<number> {
    const deletedCount = await this.tagService.cleanupUnusedTags();

    if (deletedCount > 0) {
      await this.reloadTags();
    }

    return deletedCount;
  }

  /**
   * Clear error
   */
  clearError(): void {
    this._error.set(null);
  }
}
