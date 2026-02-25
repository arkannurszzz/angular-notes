import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatRadioModule } from '@angular/material/radio';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../core/services/theme.service';
import { StorageService } from '../../core/services/storage.service';
import { NoteStateService } from '../notes/services/note-state.service';
import { TagStateService } from '../tags/services/tag-state.service';

@Component({
  selector: 'app-settings',
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatRadioModule,
    MatDividerModule,
    MatSnackBarModule,
    MatProgressBarModule,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsComponent {
  private themeService = inject(ThemeService);
  private storageService = inject(StorageService);
  private noteState = inject(NoteStateService);
  private tagState = inject(TagStateService);
  private snackBar = inject(MatSnackBar);

  // Signals
  currentTheme = this.themeService.theme;
  isExporting = signal(false);
  isImporting = signal(false);
  isClearing = signal(false);

  // Computed
  allNotes = this.noteState.notes;
  allTags = this.tagState.tags;

  statistics = computed(() => {
    const notes = this.allNotes();
    const tags = this.allTags();

    const totalNotes = notes.length;
    const activeNotes = notes.filter((n) => !n.isArchived).length;
    const archivedNotes = notes.filter((n) => n.isArchived).length;
    const pinnedNotes = notes.filter((n) => n.isPinned).length;
    const favoriteNotes = notes.filter((n) => n.isFavorite).length;

    const totalWords = notes.reduce((sum, note) => sum + note.wordCount, 0);
    const totalCharacters = notes.reduce((sum, note) => sum + note.characterCount, 0);

    // Estimate storage size (rough estimate)
    const estimatedSizeBytes = JSON.stringify({ notes, tags }).length;
    const estimatedSizeKB = (estimatedSizeBytes / 1024).toFixed(2);
    const estimatedSizeMB = (estimatedSizeBytes / (1024 * 1024)).toFixed(2);

    return {
      totalNotes,
      activeNotes,
      archivedNotes,
      pinnedNotes,
      favoriteNotes,
      totalTags: tags.length,
      totalWords,
      totalCharacters,
      estimatedSizeKB,
      estimatedSizeMB,
      storageUsagePercent: Math.min((estimatedSizeBytes / (50 * 1024 * 1024)) * 100, 100),
    };
  });

  themeOptions = [
    { value: 'light' as const, label: 'Light', icon: 'light_mode' },
    { value: 'dark' as const, label: 'Dark', icon: 'dark_mode' },
    { value: 'auto' as const, label: 'Auto (System)', icon: 'brightness_auto' },
  ];

  version = '1.0.0';
  buildDate = '2026-02-11';

  onThemeChange(theme: 'light' | 'dark' | 'auto'): void {
    this.themeService.setTheme(theme);
    this.snackBar.open(`Theme changed to ${theme}`, 'Close', { duration: 2000 });
  }

  async exportNotes(): Promise<void> {
    this.isExporting.set(true);

    try {
      const notes = await this.storageService.getAllNotes();
      const tags = await this.storageService.getAllTags();

      const exportData = {
        version: this.version,
        exportDate: new Date().toISOString(),
        notes,
        tags,
      };

      const dataStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `daily-notes-backup-${new Date().toISOString().split('T')[0]}.json`;
      link.click();

      URL.revokeObjectURL(url);

      this.snackBar.open('Notes exported successfully', 'Close', { duration: 3000 });
    } catch (error) {
      console.error('Export error:', error);
      this.snackBar.open('Failed to export notes', 'Close', { duration: 3000 });
    } finally {
      this.isExporting.set(false);
    }
  }

  async importNotes(): Promise<void> {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      this.isImporting.set(true);

      try {
        const text = await file.text();
        const importData = JSON.parse(text);

        if (!importData.notes || !Array.isArray(importData.notes)) {
          throw new Error('Invalid backup file format');
        }

        const confirmMsg = `Import ${importData.notes.length} notes and ${importData.tags?.length || 0} tags? This will merge with existing data.`;

        if (!confirm(confirmMsg)) {
          this.isImporting.set(false);
          return;
        }

        // Import notes
        for (const note of importData.notes) {
          await this.storageService.addNote(note);
        }

        // Import tags
        if (importData.tags && Array.isArray(importData.tags)) {
          for (const tag of importData.tags) {
            await this.storageService.addTag(tag);
          }
        }

        // Reload state
        await this.noteState.loadNotes();
        await this.tagState.loadTags();

        this.snackBar.open('Notes imported successfully', 'Close', { duration: 3000 });
      } catch (error) {
        console.error('Import error:', error);
        this.snackBar.open('Failed to import notes', 'Close', { duration: 3000 });
      } finally {
        this.isImporting.set(false);
      }
    };

    input.click();
  }

  async clearAllData(): Promise<void> {
    const confirmMsg =
      'Are you sure you want to delete ALL notes and tags? This action cannot be undone!';

    if (!confirm(confirmMsg)) {
      return;
    }

    const doubleConfirm = prompt('Type "DELETE" to confirm:');
    if (doubleConfirm !== 'DELETE') {
      this.snackBar.open('Clear data cancelled', 'Close', { duration: 2000 });
      return;
    }

    this.isClearing.set(true);

    try {
      await this.storageService.clearAllData();
      await this.noteState.loadNotes();
      await this.tagState.loadTags();

      this.snackBar.open('All data cleared successfully', 'Close', { duration: 3000 });
    } catch (error) {
      console.error('Clear error:', error);
      this.snackBar.open('Failed to clear data', 'Close', { duration: 3000 });
    } finally {
      this.isClearing.set(false);
    }
  }
}
