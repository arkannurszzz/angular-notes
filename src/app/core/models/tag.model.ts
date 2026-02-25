/**
 * Tag Model
 * Defines the structure and types for tags in the Daily Notes application
 */

/**
 * Main Tag interface
 * Represents a tag that can be applied to notes
 */
export interface Tag {
  /** Unique identifier (UUID) */
  id: string;

  /** Tag name (unique, case-insensitive) */
  name: string;

  /** Color hex code for visual distinction */
  color: string;

  /** Timestamp when the tag was created */
  createdAt: Date;

  /** Number of notes using this tag (denormalized for performance) */
  noteCount: number;
}

/**
 * Data Transfer Object for creating a new tag
 */
export interface CreateTagDto {
  name: string;
  color?: string;
}

/**
 * Data Transfer Object for updating an existing tag
 */
export interface UpdateTagDto {
  name?: string;
  color?: string;
}

/**
 * Predefined color palette for tags
 */
export const TAG_COLORS: string[] = [
  '#F44336', // Red
  '#E91E63', // Pink
  '#9C27B0', // Purple
  '#673AB7', // Deep Purple
  '#3F51B5', // Indigo
  '#2196F3', // Blue
  '#03A9F4', // Light Blue
  '#00BCD4', // Cyan
  '#009688', // Teal
  '#4CAF50', // Green
  '#8BC34A', // Light Green
  '#CDDC39', // Lime
  '#FFEB3B', // Yellow
  '#FFC107', // Amber
  '#FF9800', // Orange
  '#FF5722', // Deep Orange
  '#795548', // Brown
  '#607D8B', // Blue Grey
];

/**
 * Helper function to get a random color from the palette
 */
export function getRandomTagColor(): string {
  return TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];
}

/**
 * Helper function to create a new tag with default values
 */
export function createTag(dto: CreateTagDto): Tag {
  return {
    id: crypto.randomUUID(),
    name: dto.name.trim(),
    color: dto.color || getRandomTagColor(),
    createdAt: new Date(),
    noteCount: 0,
  };
}

/**
 * Helper function to update a tag
 */
export function updateTag(tag: Tag, dto: UpdateTagDto): Tag {
  const updated: Tag = { ...tag };

  if (dto.name !== undefined) {
    updated.name = dto.name.trim();
  }

  if (dto.color !== undefined) {
    updated.color = dto.color;
  }

  return updated;
}

/**
 * Helper function to validate tag name
 * Returns error message if invalid, null if valid
 */
export function validateTagName(name: string, existingTags: Tag[] = []): string | null {
  const trimmedName = name.trim();

  if (!trimmedName) {
    return 'Tag name cannot be empty';
  }

  if (trimmedName.length > 50) {
    return 'Tag name must be 50 characters or less';
  }

  if (!/^[a-zA-Z0-9\s-_]+$/.test(trimmedName)) {
    return 'Tag name can only contain letters, numbers, spaces, hyphens, and underscores';
  }

  const duplicate = existingTags.find(
    (tag) => tag.name.toLowerCase() === trimmedName.toLowerCase()
  );

  if (duplicate) {
    return 'A tag with this name already exists';
  }

  return null;
}

/**
 * Helper function to normalize tag name for comparison
 */
export function normalizeTagName(name: string): string {
  return name.trim().toLowerCase();
}
