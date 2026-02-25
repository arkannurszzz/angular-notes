import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { NoteCardComponent } from '../note-card/note-card';
import { NoteStateService } from '../../services/note-state.service';
import { NoteService } from '../../services/note.service';
import { TagStateService } from '../../../tags/services/tag-state.service';
import { Note } from '../../../../core/models/note.model';

type SortOption = 'date-desc' | 'date-asc' | 'title-asc' | 'title-desc' | 'modified-desc';
type ViewMode = 'grid' | 'list';

@Component({
  selector: 'app-note-list',
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatChipsModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule,
    NoteCardComponent,
  ],
  templateUrl: './note-list.html',
  styleUrl: './note-list.scss',
})
export class NoteListComponent {
  private noteState = inject(NoteStateService);
  private noteService = inject(NoteService);
  private tagState = inject(TagStateService);

  // Signals
  searchQuery = signal('');
  selectedCategory = signal<string>('all');
  selectedTags = signal<string[]>([]);
  sortBy = signal<SortOption>('modified-desc');
  viewMode = signal<ViewMode>('grid');
  isLoading = signal(false);

  // Computed
  allNotes = this.noteState.notes;
  allTags = this.tagState.tags;

  categories = [
    { value: 'all', label: 'Semua Kategori' },
    { value: 'personal', label: 'Personal' },
    { value: 'work', label: 'Kerja' },
    { value: 'ideas', label: 'Ide' },
    { value: 'journal', label: 'Jurnal' },
  ];

  sortOptions = [
    { value: 'modified-desc', label: 'Terbaru diubah' },
    { value: 'date-desc', label: 'Terbaru dibuat' },
    { value: 'date-asc', label: 'Terlama dibuat' },
    { value: 'title-asc', label: 'Judul A-Z' },
    { value: 'title-desc', label: 'Judul Z-A' },
  ];

  filteredNotes = computed(() => {
    let notes = this.allNotes().filter((note) => !note.isArchived);

    // Filter by search query
    const query = this.searchQuery().toLowerCase();
    if (query) {
      notes = notes.filter(
        (note) =>
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query) ||
          note.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // Filter by category
    const category = this.selectedCategory();
    if (category !== 'all') {
      notes = notes.filter((note) => note.category === category);
    }

    // Filter by tags
    const tags = this.selectedTags();
    if (tags.length > 0) {
      notes = notes.filter((note) => tags.every((tag) => note.tags.includes(tag)));
    }

    // Sort notes
    const sortBy = this.sortBy();
    notes = this.sortNotes(notes, sortBy);

    return notes;
  });

  pinnedNotes = computed(() => {
    return this.filteredNotes().filter((note) => note.isPinned);
  });

  regularNotes = computed(() => {
    return this.filteredNotes().filter((note) => !note.isPinned);
  });

  private sortNotes(notes: Note[], sortBy: SortOption): Note[] {
    const sorted = [...notes];

    switch (sortBy) {
      case 'date-desc':
        return sorted.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      case 'date-asc':
        return sorted.sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      case 'title-asc':
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case 'title-desc':
        return sorted.sort((a, b) => b.title.localeCompare(a.title));
      case 'modified-desc':
        return sorted.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      default:
        return sorted;
    }
  }

  onToggleTag(tagName: string): void {
    const tags = this.selectedTags();
    if (tags.includes(tagName)) {
      this.selectedTags.set(tags.filter((t) => t !== tagName));
    } else {
      this.selectedTags.set([...tags, tagName]);
    }
  }

  onClearFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('all');
    this.selectedTags.set([]);
  }

  async onTogglePin(noteId: string): Promise<void> {
    const note = this.allNotes().find((n) => n.id === noteId);
    if (note) {
      await this.noteService.togglePin(noteId);
    }
  }

  async onToggleFavorite(noteId: string): Promise<void> {
    const note = this.allNotes().find((n) => n.id === noteId);
    if (note) {
      await this.noteService.toggleFavorite(noteId);
    }
  }

  async onDeleteNote(noteId: string): Promise<void> {
    if (confirm('Apakah Anda yakin ingin menghapus note ini?')) {
      await this.noteService.deleteNote(noteId);
    }
  }

  async onDuplicateNote(noteId: string): Promise<void> {
    const note = this.allNotes().find((n) => n.id === noteId);
    if (note) {
      await this.noteService.duplicateNote(noteId);
    }
  }

  trackByNoteId(_index: number, note: Note): string {
    return note.id;
  }
}
