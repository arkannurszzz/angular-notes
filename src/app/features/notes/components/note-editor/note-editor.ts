import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  effect,
  viewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { NoteService } from '../../services/note.service';
import { NoteStateService } from '../../services/note-state.service';
import { MarkdownService } from '../../../../core/services/markdown.service';
import { CategoryType } from '../../../../core/models/note.model';
import { Subject, debounceTime, takeUntil } from 'rxjs';

@Component({
  selector: 'app-note-editor',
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
    MatTooltipModule,
    MatDividerModule,
    MatSlideToggleModule,
    MatSnackBarModule,
  ],
  templateUrl: './note-editor.html',
  styleUrl: './note-editor.scss',
})
export class NoteEditorComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private noteService = inject(NoteService);
  private noteState = inject(NoteStateService);
  private markdownService = inject(MarkdownService);
  private snackBar = inject(MatSnackBar);

  private destroy$ = new Subject<void>();
  private autoSave$ = new Subject<void>();

  // View children
  contentTextarea = viewChild<ElementRef<HTMLTextAreaElement>>('contentTextarea');

  // Signals
  noteId = signal<string | null>(null);
  isNewNote = signal(true);
  isSaving = signal(false);
  lastSaved = signal<Date | null>(null);
  showPreview = signal(false);

  // Form data
  title = signal('');
  content = signal('');
  category = signal<CategoryType>('personal');
  tags = signal<string[]>([]);
  newTag = signal('');
  isPinned = signal(false);
  isFavorite = signal(false);

  // Computed
  markdownPreview = signal('');
  wordCount = computed(() => {
    const text = this.content().trim();
    return text ? text.split(/\s+/).length : 0;
  });

  characterCount = computed(() => this.content().length);

  hasUnsavedChanges = signal(false);

  categories: { value: CategoryType; label: string; icon: string }[] = [
    { value: 'personal', label: 'Personal', icon: 'person' },
    { value: 'work', label: 'Kerja', icon: 'work' },
    { value: 'ideas', label: 'Ide', icon: 'lightbulb' },
    { value: 'journal', label: 'Jurnal', icon: 'book' },
  ];

  constructor() {
    // Auto-save effect
    effect(() => {
      // Trigger on any content change
      this.title();
      this.content();
      this.category();
      this.tags();

      if (!this.isNewNote()) {
        this.hasUnsavedChanges.set(true);
        this.autoSave$.next();
      }
    });

    // Update markdown preview
    effect(async () => {
      const content = this.content();
      const html = await this.markdownService.parse(content);
      this.markdownPreview.set(html);
    });
  }

  ngOnInit(): void {
    // Setup auto-save debounce
    this.autoSave$
      .pipe(debounceTime(3000), takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.hasUnsavedChanges()) {
          this.saveNote(true);
        }
      });

    // Load note if editing
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params.get('id');
      if (id && id !== 'new') {
        this.loadNote(id);
      } else {
        this.isNewNote.set(true);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async loadNote(id: string): Promise<void> {
    const note = this.noteState.notes().find((n) => n.id === id);
    if (note) {
      this.noteId.set(note.id);
      this.isNewNote.set(false);
      this.title.set(note.title);
      this.content.set(note.content);
      this.category.set(note.category);
      this.tags.set([...note.tags]);
      this.isPinned.set(note.isPinned);
      this.isFavorite.set(note.isFavorite);
      this.hasUnsavedChanges.set(false);
    } else {
      this.snackBar.open('Note tidak ditemukan', 'Tutup', { duration: 3000 });
      this.router.navigate(['/notes']);
    }
  }

  async saveNote(isAutoSave = false): Promise<void> {
    if (!this.title().trim()) {
      if (!isAutoSave) {
        this.snackBar.open('Judul tidak boleh kosong', 'Tutup', { duration: 3000 });
      }
      return;
    }

    this.isSaving.set(true);

    try {
      if (this.isNewNote()) {
        const createDto = {
          title: this.title(),
          content: this.content(),
          category: this.category(),
          tags: this.tags(),
        };
        const newNote = await this.noteService.createNote(createDto);

        // Update the new note with pin/favorite status if set
        if (this.isPinned() || this.isFavorite()) {
          await this.noteService.updateNote(newNote.id, {
            isPinned: this.isPinned(),
            isFavorite: this.isFavorite(),
          });
        }

        this.noteId.set(newNote.id);
        this.isNewNote.set(false);
        this.router.navigate(['/notes', newNote.id], { replaceUrl: true });
      } else if (this.noteId()) {
        await this.noteService.updateNote(this.noteId()!, {
          title: this.title(),
          content: this.content(),
          category: this.category(),
          tags: this.tags(),
          isPinned: this.isPinned(),
          isFavorite: this.isFavorite(),
        });
      }

      this.hasUnsavedChanges.set(false);
      this.lastSaved.set(new Date());

      if (!isAutoSave) {
        this.snackBar.open('Catatan berhasil disimpan', 'Tutup', { duration: 2000 });
      }
    } catch (error) {
      console.error('Save error:', error);
      this.snackBar.open('Gagal menyimpan catatan', 'Tutup', { duration: 3000 });
    } finally {
      this.isSaving.set(false);
    }
  }

  addTag(): void {
    const tag = this.newTag().trim();
    if (tag && !this.tags().includes(tag)) {
      this.tags.set([...this.tags(), tag]);
      this.newTag.set('');
    }
  }

  removeTag(tag: string): void {
    this.tags.set(this.tags().filter((t) => t !== tag));
  }

  // Markdown formatting methods
  formatBold(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.wrapSelection(textarea, '**');
    }
  }

  formatItalic(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.wrapSelection(textarea, '*');
    }
  }

  formatHeading(level: number): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      const prefix = '#'.repeat(level) + ' ';
      this.markdownService.insertLinePrefix(textarea, prefix);
    }
  }

  formatList(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.insertLinePrefix(textarea, '- ');
    }
  }

  formatNumberedList(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.insertLinePrefix(textarea, '1. ');
    }
  }

  formatCheckbox(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.insertLinePrefix(textarea, '- [ ] ');
    }
  }

  formatCode(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.wrapSelection(textarea, '`');
    }
  }

  formatCodeBlock(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.wrapSelection(textarea, '```\n', '\n```');
    }
  }

  formatLink(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.wrapSelection(textarea, '[', '](url)');
    }
  }

  formatQuote(): void {
    const textarea = this.contentTextarea()?.nativeElement;
    if (textarea) {
      this.markdownService.insertLinePrefix(textarea, '> ');
    }
  }

  async deleteNote(): Promise<void> {
    if (confirm('Apakah Anda yakin ingin menghapus catatan ini?')) {
      if (this.noteId()) {
        await this.noteService.deleteNote(this.noteId()!);
        this.snackBar.open('Catatan berhasil dihapus', 'Tutup', { duration: 2000 });
        this.router.navigate(['/notes']);
      }
    }
  }

  cancel(): void {
    if (this.hasUnsavedChanges()) {
      if (confirm('Anda memiliki perubahan yang belum disimpan. Yakin ingin keluar?')) {
        this.router.navigate(['/notes']);
      }
    } else {
      this.router.navigate(['/notes']);
    }
  }
}
