/**
 * Note Model
 * Defines the structure and types for notes in the Daily Notes application
 */

/**
 * Category types for organizing notes
 */
export type CategoryType = 'personal' | 'work' | 'ideas' | 'journal';

/**
 * Main Note interface
 * Represents a single note in the application
 */
export interface Note {
  /** Unique identifier (UUID) */
  id: string;

  /** Note title */
  title: string;

  /** Note content in Markdown format */
  content: string;

  /** Timestamp when the note was created */
  createdAt: Date;

  /** Timestamp when the note was last updated */
  updatedAt: Date;

  /** The date this note belongs to (for daily organization) */
  date: Date;

  /** Array of tag IDs associated with this note */
  tags: string[];

  /** Category for organizing notes */
  category: CategoryType;

  /** Whether the note is pinned to the top */
  isPinned: boolean;

  /** Whether the note is marked as favorite */
  isFavorite: boolean;

  /** Whether the note is archived (soft delete) */
  isArchived: boolean;

  /** Word count (auto-calculated) */
  wordCount: number;

  /** Character count (auto-calculated) */
  characterCount: number;
}

/**
 * Data Transfer Object for creating a new note
 * Contains only the required fields for note creation
 */
export interface CreateNoteDto {
  title: string;
  content: string;
  date?: Date;
  tags?: string[];
  category?: CategoryType;
}

/**
 * Data Transfer Object for updating an existing note
 * All fields are optional
 */
export interface UpdateNoteDto {
  title?: string;
  content?: string;
  date?: Date;
  tags?: string[];
  category?: CategoryType;
  isPinned?: boolean;
  isFavorite?: boolean;
  isArchived?: boolean;
}

/**
 * Category configuration
 * Defines metadata for each category type
 */
export interface CategoryConfig {
  type: CategoryType;
  label: string;
  icon: string;
  color: string;
}

/**
 * Predefined category configurations
 */
export const CATEGORY_CONFIGS: CategoryConfig[] = [
  {
    type: 'personal',
    label: 'Personal',
    icon: 'person',
    color: '#2196F3', // Blue
  },
  {
    type: 'work',
    label: 'Work',
    icon: 'work',
    color: '#FF9800', // Orange
  },
  {
    type: 'ideas',
    label: 'Ideas',
    icon: 'lightbulb',
    color: '#FFEB3B', // Yellow
  },
  {
    type: 'journal',
    label: 'Journal',
    icon: 'book',
    color: '#9C27B0', // Purple
  },
];

/**
 * Helper function to get category configuration by type
 */
export function getCategoryConfig(type: CategoryType): CategoryConfig {
  const config = CATEGORY_CONFIGS.find((c) => c.type === type);
  if (!config) {
    throw new Error(`Unknown category type: ${type}`);
  }
  return config;
}

/**
 * Helper function to get category label by type
 */
export function getCategoryLabel(type: CategoryType): string {
  const config = getCategoryConfig(type);
  return config.label;
}

/**
 * Helper function to calculate word count from text
 */
export function calculateWordCount(text: string): number {
  if (!text || text.trim().length === 0) {
    return 0;
  }
  return text.trim().split(/\s+/).length;
}

/**
 * Helper function to calculate character count from text
 */
export function calculateCharacterCount(text: string): number {
  return text.length;
}

/**
 * Helper function to create a new note with default values
 */
export function createNote(dto: CreateNoteDto): Note {
  const now = new Date();
  const content = dto.content || '';

  return {
    id: crypto.randomUUID(),
    title: dto.title,
    content: content,
    createdAt: now,
    updatedAt: now,
    date: dto.date || now,
    tags: dto.tags || [],
    category: dto.category || 'personal',
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    wordCount: calculateWordCount(content),
    characterCount: calculateCharacterCount(content),
  };
}

/**
 * Helper function to update a note
 */
export function updateNote(note: Note, dto: UpdateNoteDto): Note {
  const updatedNote = { ...note, ...dto, updatedAt: new Date() };

  // Recalculate counts if content changed
  if (dto.content !== undefined) {
    updatedNote.wordCount = calculateWordCount(dto.content);
    updatedNote.characterCount = calculateCharacterCount(dto.content);
  }

  return updatedNote;
}
