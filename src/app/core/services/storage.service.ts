/**
 * Storage Service
 * Handles all IndexedDB operations using Dexie
 */

import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { Note, Tag, AppSettings, DEFAULT_APP_SETTINGS } from '../models';

/**
 * Database version for schema migrations
 */
const DB_VERSION = 1;
const DB_NAME = 'DailyNotesDB';

/**
 * Dexie Database class
 * Defines the database schema and tables
 */
export class DailyNotesDatabase extends Dexie {
  // Define tables
  notes!: Table<Note, string>;
  tags!: Table<Tag, string>;
  settings!: Table<AppSettings & { id: string }, string>;

  constructor() {
    super(DB_NAME);

    // Define schema version 1
    this.version(DB_VERSION).stores({
      notes: 'id, title, date, createdAt, updatedAt, category, isPinned, isFavorite, isArchived, *tags',
      tags: 'id, &name, createdAt',
      settings: 'id',
    });
  }
}

/**
 * Storage Service
 * Provides high-level API for database operations
 */
@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private db: DailyNotesDatabase;

  constructor() {
    this.db = new DailyNotesDatabase();
    this.initializeSettings();
  }

  // ============================================
  // Note Operations
  // ============================================

  /**
   * Get all notes
   */
  async getAllNotes(): Promise<Note[]> {
    return await this.db.notes.toArray();
  }

  /**
   * Get notes with filtering and sorting
   */
  async getNotes(options?: {
    includeArchived?: boolean;
    sortBy?: 'date' | 'title' | 'updated' | 'created';
    sortOrder?: 'asc' | 'desc';
  }): Promise<Note[]> {
    let notes = await this.db.notes.toArray();

    // Filter archived notes
    if (!options?.includeArchived) {
      notes = notes.filter(note => !note.isArchived);
    }

    // Sort notes
    const sortBy = options?.sortBy || 'updated';
    const sortOrder = options?.sortOrder || 'desc';

    notes.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortBy) {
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

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    return notes;
  }

  /**
   * Get a single note by ID
   */
  async getNote(id: string): Promise<Note | undefined> {
    return await this.db.notes.get(id);
  }

  /**
   * Get notes by tag ID
   */
  async getNotesByTag(tagId: string): Promise<Note[]> {
    return await this.db.notes
      .where('tags')
      .equals(tagId)
      .toArray();
  }

  /**
   * Get notes by category
   */
  async getNotesByCategory(category: string): Promise<Note[]> {
    return await this.db.notes
      .where('category')
      .equals(category)
      .toArray();
  }

  /**
   * Get notes by date range
   */
  async getNotesByDateRange(start: Date, end: Date): Promise<Note[]> {
    return await this.db.notes
      .where('date')
      .between(start, end, true, true)
      .toArray();
  }

  /**
   * Get pinned notes
   */
  async getPinnedNotes(): Promise<Note[]> {
    const allNotes = await this.db.notes.toArray();
    return allNotes.filter(note => note.isPinned);
  }

  /**
   * Get favorite notes
   */
  async getFavoriteNotes(): Promise<Note[]> {
    const allNotes = await this.db.notes.toArray();
    return allNotes.filter(note => note.isFavorite);
  }

  /**
   * Get archived notes
   */
  async getArchivedNotes(): Promise<Note[]> {
    const allNotes = await this.db.notes.toArray();
    return allNotes.filter(note => note.isArchived);
  }

  /**
   * Add a new note
   */
  async addNote(note: Note): Promise<string> {
    return await this.db.notes.add(note);
  }

  /**
   * Update an existing note
   */
  async updateNote(id: string, changes: Partial<Note>): Promise<number> {
    return await this.db.notes.update(id, changes);
  }

  /**
   * Delete a note by ID
   */
  async deleteNote(id: string): Promise<void> {
    await this.db.notes.delete(id);
  }

  /**
   * Bulk delete notes
   */
  async deleteNotes(ids: string[]): Promise<void> {
    await this.db.notes.bulkDelete(ids);
  }

  /**
   * Search notes by text (full-text search)
   */
  async searchNotes(query: string): Promise<Note[]> {
    if (!query || query.trim().length === 0) {
      return await this.getAllNotes();
    }

    const lowerQuery = query.toLowerCase();
    const allNotes = await this.getAllNotes();

    return allNotes.filter(
      (note) =>
        note.title.toLowerCase().includes(lowerQuery) ||
        note.content.toLowerCase().includes(lowerQuery)
    );
  }

  // ============================================
  // Tag Operations
  // ============================================

  /**
   * Get all tags
   */
  async getAllTags(): Promise<Tag[]> {
    return await this.db.tags.toArray();
  }

  /**
   * Get a single tag by ID
   */
  async getTag(id: string): Promise<Tag | undefined> {
    return await this.db.tags.get(id);
  }

  /**
   * Get a tag by name
   */
  async getTagByName(name: string): Promise<Tag | undefined> {
    return await this.db.tags.where('name').equals(name).first();
  }

  /**
   * Add a new tag
   */
  async addTag(tag: Tag): Promise<string> {
    return await this.db.tags.add(tag);
  }

  /**
   * Update an existing tag
   */
  async updateTag(id: string, changes: Partial<Tag>): Promise<number> {
    return await this.db.tags.update(id, changes);
  }

  /**
   * Delete a tag by ID
   */
  async deleteTag(id: string): Promise<void> {
    // Remove tag from all notes
    const notesWithTag = await this.getNotesByTag(id);
    for (const note of notesWithTag) {
      const updatedTags = note.tags.filter((tagId) => tagId !== id);
      await this.updateNote(note.id, { tags: updatedTags });
    }

    // Delete the tag
    await this.db.tags.delete(id);
  }

  /**
   * Update tag note count
   */
  async updateTagNoteCount(tagId: string): Promise<void> {
    const notes = await this.getNotesByTag(tagId);
    await this.updateTag(tagId, { noteCount: notes.length });
  }

  /**
   * Update all tag note counts
   */
  async updateAllTagNoteCounts(): Promise<void> {
    const tags = await this.getAllTags();
    for (const tag of tags) {
      await this.updateTagNoteCount(tag.id);
    }
  }

  // ============================================
  // Settings Operations
  // ============================================

  /**
   * Initialize settings with default values if not exists
   */
  private async initializeSettings(): Promise<void> {
    const existing = await this.db.settings.get('app-settings');
    if (!existing) {
      await this.db.settings.add({
        id: 'app-settings',
        ...DEFAULT_APP_SETTINGS,
      });
    }
  }

  /**
   * Get app settings
   */
  async getSettings(): Promise<AppSettings> {
    const settings = await this.db.settings.get('app-settings');
    if (!settings) {
      return DEFAULT_APP_SETTINGS;
    }
    // Remove the 'id' field before returning
    const { id, ...appSettings } = settings;
    return appSettings;
  }

  /**
   * Update app settings
   */
  async updateSettings(changes: Partial<AppSettings>): Promise<void> {
    await this.db.settings.update('app-settings', changes);
  }

  /**
   * Reset settings to default
   */
  async resetSettings(): Promise<void> {
    await this.db.settings.put({
      id: 'app-settings',
      ...DEFAULT_APP_SETTINGS,
    });
  }

  // ============================================
  // Utility Operations
  // ============================================

  /**
   * Get database statistics
   */
  async getStatistics() {
    const notes = await this.getAllNotes();
    const activeNotes = notes.filter((n) => !n.isArchived);
    const tags = await this.getAllTags();

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const notesToday = activeNotes.filter(
      (n) => new Date(n.createdAt) >= todayStart
    ).length;

    const notesThisWeek = activeNotes.filter(
      (n) => new Date(n.createdAt) >= weekStart
    ).length;

    const notesThisMonth = activeNotes.filter(
      (n) => new Date(n.createdAt) >= monthStart
    ).length;

    const totalWords = activeNotes.reduce((sum, n) => sum + n.wordCount, 0);

    // Calculate most used tags
    const tagUsage = new Map<string, number>();
    activeNotes.forEach(note => {
      note.tags.forEach(tagId => {
        tagUsage.set(tagId, (tagUsage.get(tagId) || 0) + 1);
      });
    });

    const mostUsedTags = Array.from(tagUsage.entries())
      .map(([tagId, count]) => {
        const tag = tags.find(t => t.id === tagId);
        return {
          tagId,
          tagName: tag?.name || 'Unknown',
          count
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Calculate notes by category
    const notesByCategory = {
      personal: activeNotes.filter(n => n.category === 'personal').length,
      work: activeNotes.filter(n => n.category === 'work').length,
      ideas: activeNotes.filter(n => n.category === 'ideas').length,
      journal: activeNotes.filter(n => n.category === 'journal').length,
    };

    return {
      totalNotes: activeNotes.length,
      notesToday,
      notesThisWeek,
      notesThisMonth,
      totalTags: tags.length,
      pinnedNotes: activeNotes.filter((n) => n.isPinned).length,
      favoriteNotes: activeNotes.filter((n) => n.isFavorite).length,
      archivedNotes: notes.filter((n) => n.isArchived).length,
      totalWords,
      averageWordsPerNote: activeNotes.length > 0 ? Math.round(totalWords / activeNotes.length) : 0,
      mostUsedTags,
      notesByCategory,
    };
  }

  /**
   * Export all data as JSON
   */
  async exportData(): Promise<string> {
    const notes = await this.getAllNotes();
    const tags = await this.getAllTags();
    const settings = await this.getSettings();

    const data = {
      version: DB_VERSION,
      exportedAt: new Date().toISOString(),
      notes,
      tags,
      settings,
    };

    return JSON.stringify(data, null, 2);
  }

  /**
   * Import data from JSON
   */
  async importData(jsonData: string): Promise<void> {
    try {
      const data = JSON.parse(jsonData);

      // Clear existing data
      await this.db.notes.clear();
      await this.db.tags.clear();

      // Import notes
      if (data.notes && Array.isArray(data.notes)) {
        await this.db.notes.bulkAdd(data.notes);
      }

      // Import tags
      if (data.tags && Array.isArray(data.tags)) {
        await this.db.tags.bulkAdd(data.tags);
      }

      // Import settings
      if (data.settings) {
        await this.updateSettings(data.settings);
      }
    } catch (error) {
      throw new Error('Invalid import data format');
    }
  }

  /**
   * Clear all data (danger!)
   */
  async clearAllData(): Promise<void> {
    await this.db.notes.clear();
    await this.db.tags.clear();
    await this.resetSettings();
  }

  /**
   * Get database size estimate (in bytes)
   */
  async getDatabaseSize(): Promise<number> {
    if ('estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    }
    return 0;
  }

  /**
   * Close the database connection
   */
  close(): void {
    this.db.close();
  }
}
