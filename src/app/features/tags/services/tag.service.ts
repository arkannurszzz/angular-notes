/**
 * Tag Service
 * High-level service for managing tags with business logic
 */

import { Injectable } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';
import {
  Tag,
  CreateTagDto,
  UpdateTagDto,
  createTag,
  updateTag as updateTagHelper,
  validateTagName,
  normalizeTagName,
} from '../../../core/models';

@Injectable({
  providedIn: 'root',
})
export class TagService {
  constructor(private storageService: StorageService) {}

  // ============================================
  // CRUD Operations
  // ============================================

  /**
   * Create a new tag
   */
  async createTag(dto: CreateTagDto): Promise<Tag> {
    // Validate tag name
    const existingTags = await this.getAllTags();
    const validationError = validateTagName(dto.name, existingTags);

    if (validationError) {
      throw new Error(validationError);
    }

    const tag = createTag(dto);
    await this.storageService.addTag(tag);
    return tag;
  }

  /**
   * Get a tag by ID
   */
  async getTag(id: string): Promise<Tag | undefined> {
    return await this.storageService.getTag(id);
  }

  /**
   * Get all tags
   */
  async getAllTags(): Promise<Tag[]> {
    return await this.storageService.getAllTags();
  }

  /**
   * Get tag by name
   */
  async getTagByName(name: string): Promise<Tag | undefined> {
    return await this.storageService.getTagByName(name);
  }

  /**
   * Update an existing tag
   */
  async updateTag(id: string, dto: UpdateTagDto): Promise<Tag> {
    const existingTag = await this.storageService.getTag(id);
    if (!existingTag) {
      throw new Error(`Tag with ID ${id} not found`);
    }

    // Validate new name if provided
    if (dto.name !== undefined) {
      const allTags = await this.getAllTags();
      const otherTags = allTags.filter((t) => t.id !== id);
      const validationError = validateTagName(dto.name, otherTags);

      if (validationError) {
        throw new Error(validationError);
      }
    }

    const updated = updateTagHelper(existingTag, dto);
    await this.storageService.updateTag(id, updated);
    return updated;
  }

  /**
   * Delete a tag
   * This will also remove the tag from all notes
   */
  async deleteTag(id: string): Promise<void> {
    const tag = await this.storageService.getTag(id);
    if (!tag) {
      throw new Error(`Tag with ID ${id} not found`);
    }

    // StorageService.deleteTag already handles removing from notes
    await this.storageService.deleteTag(id);
  }

  /**
   * Delete multiple tags
   */
  async deleteTags(ids: string[]): Promise<void> {
    for (const id of ids) {
      await this.deleteTag(id);
    }
  }

  // ============================================
  // Tag Operations
  // ============================================

  /**
   * Get or create a tag by name
   * Useful for auto-creating tags from user input
   */
  async getOrCreateTag(name: string, color?: string): Promise<Tag> {
    const normalizedName = normalizeTagName(name);

    // Check if tag already exists
    const allTags = await this.getAllTags();
    const existing = allTags.find(
      (tag) => normalizeTagName(tag.name) === normalizedName
    );

    if (existing) {
      return existing;
    }

    // Create new tag
    return await this.createTag({ name, color });
  }

  /**
   * Update tag note count
   */
  async updateTagNoteCount(tagId: string): Promise<void> {
    await this.storageService.updateTagNoteCount(tagId);
  }

  /**
   * Update all tag note counts
   */
  async updateAllTagNoteCounts(): Promise<void> {
    await this.storageService.updateAllTagNoteCounts();
  }

  /**
   * Get tags sorted by usage (most used first)
   */
  async getTagsByUsage(): Promise<Tag[]> {
    const tags = await this.getAllTags();
    return tags.sort((a, b) => b.noteCount - a.noteCount);
  }

  /**
   * Get tags sorted by name (alphabetically)
   */
  async getTagsByName(): Promise<Tag[]> {
    const tags = await this.getAllTags();
    return tags.sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Get tags sorted by creation date (newest first)
   */
  async getTagsByDate(): Promise<Tag[]> {
    const tags = await this.getAllTags();
    return tags.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  /**
   * Get most used tags (top N)
   */
  async getMostUsedTags(limit: number = 10): Promise<Tag[]> {
    const tags = await this.getTagsByUsage();
    return tags.slice(0, limit);
  }

  /**
   * Get unused tags (note count = 0)
   */
  async getUnusedTags(): Promise<Tag[]> {
    const tags = await this.getAllTags();
    return tags.filter((tag) => tag.noteCount === 0);
  }

  /**
   * Cleanup unused tags
   * Deletes tags that have no associated notes
   */
  async cleanupUnusedTags(): Promise<number> {
    const unusedTags = await this.getUnusedTags();

    if (unusedTags.length > 0) {
      await this.deleteTags(unusedTags.map((tag) => tag.id));
    }

    return unusedTags.length;
  }

  /**
   * Merge tags
   * Merges sourceTagId into targetTagId and deletes sourceTagId
   */
  async mergeTags(sourceTagId: string, targetTagId: string): Promise<void> {
    if (sourceTagId === targetTagId) {
      throw new Error('Cannot merge a tag into itself');
    }

    const sourceTag = await this.getTag(sourceTagId);
    const targetTag = await this.getTag(targetTagId);

    if (!sourceTag) {
      throw new Error(`Source tag with ID ${sourceTagId} not found`);
    }

    if (!targetTag) {
      throw new Error(`Target tag with ID ${targetTagId} not found`);
    }

    // Get all notes with source tag
    const notesWithSourceTag = await this.storageService.getNotesByTag(sourceTagId);

    // Update notes to use target tag instead
    for (const note of notesWithSourceTag) {
      const updatedTags = note.tags
        .filter((tagId) => tagId !== sourceTagId)
        .concat(targetTagId);

      // Remove duplicates
      const uniqueTags = [...new Set(updatedTags)];

      await this.storageService.updateNote(note.id, { tags: uniqueTags });
    }

    // Delete source tag
    await this.deleteTag(sourceTagId);

    // Update target tag note count
    await this.updateTagNoteCount(targetTagId);
  }

  /**
   * Rename a tag
   */
  async renameTag(id: string, newName: string): Promise<Tag> {
    return await this.updateTag(id, { name: newName });
  }

  /**
   * Change tag color
   */
  async changeTagColor(id: string, newColor: string): Promise<Tag> {
    return await this.updateTag(id, { color: newColor });
  }

  /**
   * Search tags by name
   */
  async searchTags(query: string): Promise<Tag[]> {
    if (!query || query.trim().length === 0) {
      return await this.getAllTags();
    }

    const lowerQuery = query.toLowerCase();
    const allTags = await this.getAllTags();

    return allTags.filter((tag) =>
      tag.name.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get tag statistics
   */
  async getTagStatistics() {
    const tags = await this.getAllTags();
    const totalTags = tags.length;
    const totalUsage = tags.reduce((sum, tag) => sum + tag.noteCount, 0);
    const averageUsage = totalTags > 0 ? totalUsage / totalTags : 0;

    const mostUsed = tags.length > 0
      ? tags.reduce((max, tag) => (tag.noteCount > max.noteCount ? tag : max))
      : null;

    const unusedCount = tags.filter((tag) => tag.noteCount === 0).length;

    return {
      totalTags,
      totalUsage,
      averageUsage: Math.round(averageUsage * 100) / 100,
      mostUsedTag: mostUsed,
      unusedTags: unusedCount,
    };
  }

  /**
   * Validate tag name without creating
   */
  async validateTag(name: string, excludeId?: string): Promise<string | null> {
    const allTags = await this.getAllTags();
    const tagsToCheck = excludeId
      ? allTags.filter((t) => t.id !== excludeId)
      : allTags;

    return validateTagName(name, tagsToCheck);
  }
}
