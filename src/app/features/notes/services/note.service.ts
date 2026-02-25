/**
 * Note Service
 * High-level service for managing notes with business logic
 */

import { Injectable } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';
import {
  Note,
  CreateNoteDto,
  UpdateNoteDto,
  createNote,
  updateNote as updateNoteHelper,
  CategoryType,
} from '../../../core/models';

@Injectable({
  providedIn: 'root',
})
export class NoteService {
  constructor(private storageService: StorageService) {}

  // ============================================
  // CRUD Operations
  // ============================================

  /**
   * Create a new note
   */
  async createNote(dto: CreateNoteDto): Promise<Note> {
    const note = createNote(dto);
    await this.storageService.addNote(note);

    // Update tag note counts if tags were added
    if (note.tags.length > 0) {
      for (const tagId of note.tags) {
        await this.storageService.updateTagNoteCount(tagId);
      }
    }

    return note;
  }

  /**
   * Get a note by ID
   */
  async getNote(id: string): Promise<Note | undefined> {
    return await this.storageService.getNote(id);
  }

  /**
   * Get all notes
   */
  async getAllNotes(options?: {
    includeArchived?: boolean;
    sortBy?: 'date' | 'title' | 'updated' | 'created';
    sortOrder?: 'asc' | 'desc';
  }): Promise<Note[]> {
    return await this.storageService.getNotes(options);
  }

  /**
   * Update an existing note
   */
  async updateNote(id: string, dto: UpdateNoteDto): Promise<Note> {
    const existingNote = await this.storageService.getNote(id);
    if (!existingNote) {
      throw new Error(`Note with ID ${id} not found`);
    }

    const updated = updateNoteHelper(existingNote, dto);

    // If tags changed, update tag note counts
    if (dto.tags !== undefined) {
      const oldTags = existingNote.tags;
      const newTags = dto.tags;

      // Find added and removed tags
      const addedTags = newTags.filter((tag) => !oldTags.includes(tag));
      const removedTags = oldTags.filter((tag) => !newTags.includes(tag));

      // Update counts for changed tags
      for (const tagId of [...addedTags, ...removedTags]) {
        await this.storageService.updateTagNoteCount(tagId);
      }
    }

    await this.storageService.updateNote(id, updated);
    return updated;
  }

  /**
   * Delete a note permanently
   */
  async deleteNote(id: string): Promise<void> {
    const note = await this.storageService.getNote(id);
    if (!note) {
      throw new Error(`Note with ID ${id} not found`);
    }

    // Update tag note counts
    if (note.tags.length > 0) {
      for (const tagId of note.tags) {
        await this.storageService.updateTagNoteCount(tagId);
      }
    }

    await this.storageService.deleteNote(id);
  }

  /**
   * Delete multiple notes
   */
  async deleteNotes(ids: string[]): Promise<void> {
    // Get all notes first to update tag counts
    const notes = await Promise.all(
      ids.map((id) => this.storageService.getNote(id))
    );

    // Collect all tag IDs
    const tagIds = new Set<string>();
    for (const note of notes) {
      if (note && note.tags) {
        note.tags.forEach((tagId) => tagIds.add(tagId));
      }
    }

    // Delete notes
    await this.storageService.deleteNotes(ids);

    // Update tag counts
    for (const tagId of tagIds) {
      await this.storageService.updateTagNoteCount(tagId);
    }
  }

  // ============================================
  // Archive Operations
  // ============================================

  /**
   * Archive a note (soft delete)
   */
  async archiveNote(id: string): Promise<void> {
    await this.storageService.updateNote(id, {
      isArchived: true,
      updatedAt: new Date(),
    });
  }

  /**
   * Restore a note from archive
   */
  async restoreNote(id: string): Promise<void> {
    await this.storageService.updateNote(id, {
      isArchived: false,
      updatedAt: new Date(),
    });
  }

  /**
   * Get all archived notes
   */
  async getArchivedNotes(): Promise<Note[]> {
    return await this.storageService.getArchivedNotes();
  }

  /**
   * Permanently delete old archived notes
   */
  async cleanupArchivedNotes(retentionDays: number): Promise<number> {
    const archivedNotes = await this.getArchivedNotes();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const notesToDelete = archivedNotes.filter(
      (note) => new Date(note.updatedAt) < cutoffDate
    );

    if (notesToDelete.length > 0) {
      await this.deleteNotes(notesToDelete.map((note) => note.id));
    }

    return notesToDelete.length;
  }

  // ============================================
  // Pin/Favorite Operations
  // ============================================

  /**
   * Toggle pin status of a note
   */
  async togglePin(id: string): Promise<boolean> {
    const note = await this.storageService.getNote(id);
    if (!note) {
      throw new Error(`Note with ID ${id} not found`);
    }

    const newPinStatus = !note.isPinned;
    await this.storageService.updateNote(id, {
      isPinned: newPinStatus,
      updatedAt: new Date(),
    });

    return newPinStatus;
  }

  /**
   * Toggle favorite status of a note
   */
  async toggleFavorite(id: string): Promise<boolean> {
    const note = await this.storageService.getNote(id);
    if (!note) {
      throw new Error(`Note with ID ${id} not found`);
    }

    const newFavoriteStatus = !note.isFavorite;
    await this.storageService.updateNote(id, {
      isFavorite: newFavoriteStatus,
      updatedAt: new Date(),
    });

    return newFavoriteStatus;
  }

  /**
   * Get all pinned notes
   */
  async getPinnedNotes(): Promise<Note[]> {
    return await this.storageService.getPinnedNotes();
  }

  /**
   * Get all favorite notes
   */
  async getFavoriteNotes(): Promise<Note[]> {
    return await this.storageService.getFavoriteNotes();
  }

  // ============================================
  // Filter & Search Operations
  // ============================================

  /**
   * Search notes by query
   */
  async searchNotes(query: string): Promise<Note[]> {
    return await this.storageService.searchNotes(query);
  }

  /**
   * Get notes by tag
   */
  async getNotesByTag(tagId: string): Promise<Note[]> {
    return await this.storageService.getNotesByTag(tagId);
  }

  /**
   * Get notes by category
   */
  async getNotesByCategory(category: CategoryType): Promise<Note[]> {
    return await this.storageService.getNotesByCategory(category);
  }

  /**
   * Get notes by date range
   */
  async getNotesByDateRange(start: Date, end: Date): Promise<Note[]> {
    return await this.storageService.getNotesByDateRange(start, end);
  }

  /**
   * Get notes for a specific date
   */
  async getNotesForDate(date: Date): Promise<Note[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return await this.getNotesByDateRange(startOfDay, endOfDay);
  }

  /**
   * Get recent notes (last N days)
   */
  async getRecentNotes(days: number = 7): Promise<Note[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const notes = await this.getNotesByDateRange(startDate, endDate);
    return notes.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  // ============================================
  // Bulk Operations
  // ============================================

  /**
   * Duplicate a note
   */
  async duplicateNote(id: string): Promise<Note> {
    const original = await this.storageService.getNote(id);
    if (!original) {
      throw new Error(`Note with ID ${id} not found`);
    }

    const dto: CreateNoteDto = {
      title: `${original.title} (Copy)`,
      content: original.content,
      date: new Date(),
      tags: [...original.tags],
      category: original.category,
    };

    return await this.createNote(dto);
  }

  /**
   * Bulk update notes
   */
  async bulkUpdateNotes(
    ids: string[],
    updates: UpdateNoteDto
  ): Promise<void> {
    for (const id of ids) {
      await this.updateNote(id, updates);
    }
  }

  /**
   * Bulk archive notes
   */
  async bulkArchiveNotes(ids: string[]): Promise<void> {
    for (const id of ids) {
      await this.archiveNote(id);
    }
  }

  /**
   * Bulk restore notes
   */
  async bulkRestoreNotes(ids: string[]): Promise<void> {
    for (const id of ids) {
      await this.restoreNote(id);
    }
  }

  // ============================================
  // Statistics
  // ============================================

  /**
   * Get note statistics
   */
  async getStatistics() {
    return await this.storageService.getStatistics();
  }

  /**
   * Get notes count by category
   */
  async getNoteCountByCategory(): Promise<Record<CategoryType, number>> {
    const notes = await this.getAllNotes({ includeArchived: false });

    const counts: Record<CategoryType, number> = {
      personal: 0,
      work: 0,
      ideas: 0,
      journal: 0,
    };

    for (const note of notes) {
      counts[note.category]++;
    }

    return counts;
  }

  /**
   * Get notes created per day (for charts)
   */
  async getNotesPerDay(days: number = 30): Promise<Array<{ date: string; count: number }>> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const notes = await this.getNotesByDateRange(startDate, endDate);

    // Group by date
    const notesMap = new Map<string, number>();

    for (const note of notes) {
      const dateKey = new Date(note.createdAt).toISOString().split('T')[0];
      notesMap.set(dateKey, (notesMap.get(dateKey) || 0) + 1);
    }

    // Convert to array
    const result: Array<{ date: string; count: number }> = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateKey = date.toISOString().split('T')[0];
      result.push({
        date: dateKey,
        count: notesMap.get(dateKey) || 0,
      });
    }

    return result;
  }

  // ============================================
  // Export/Import
  // ============================================

  /**
   * Export notes to JSON
   */
  async exportNotesToJson(options?: {
    includeArchived?: boolean;
    tagIds?: string[];
    categories?: CategoryType[];
  }): Promise<string> {
    let notes = await this.getAllNotes({
      includeArchived: options?.includeArchived,
    });

    // Filter by tags if specified
    if (options?.tagIds && options.tagIds.length > 0) {
      notes = notes.filter((note) =>
        options.tagIds!.some((tagId) => note.tags.includes(tagId))
      );
    }

    // Filter by categories if specified
    if (options?.categories && options.categories.length > 0) {
      notes = notes.filter((note) => options.categories!.includes(note.category));
    }

    const exportData = {
      exportedAt: new Date().toISOString(),
      notesCount: notes.length,
      notes,
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Export notes to Markdown
   */
  async exportNotesToMarkdown(options?: {
    includeArchived?: boolean;
    tagIds?: string[];
    categories?: CategoryType[];
  }): Promise<string> {
    let notes = await this.getAllNotes({
      includeArchived: options?.includeArchived,
    });

    // Apply filters (same as JSON export)
    if (options?.tagIds && options.tagIds.length > 0) {
      notes = notes.filter((note) =>
        options.tagIds!.some((tagId) => note.tags.includes(tagId))
      );
    }

    if (options?.categories && options.categories.length > 0) {
      notes = notes.filter((note) => options.categories!.includes(note.category));
    }

    // Sort by date
    notes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Generate markdown
    let markdown = `# Daily Notes Export\n\n`;
    markdown += `Exported: ${new Date().toLocaleString()}\n`;
    markdown += `Total Notes: ${notes.length}\n\n`;
    markdown += `---\n\n`;

    for (const note of notes) {
      markdown += `## ${note.title}\n\n`;
      markdown += `**Date:** ${new Date(note.date).toLocaleDateString()}\n`;
      markdown += `**Category:** ${note.category}\n`;
      if (note.tags.length > 0) {
        markdown += `**Tags:** ${note.tags.join(', ')}\n`;
      }
      markdown += `**Created:** ${new Date(note.createdAt).toLocaleString()}\n`;
      markdown += `**Updated:** ${new Date(note.updatedAt).toLocaleString()}\n\n`;
      markdown += `${note.content}\n\n`;
      markdown += `---\n\n`;
    }

    return markdown;
  }
}
