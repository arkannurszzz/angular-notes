import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { DatePipe } from '@angular/common';
import { NoteStateService } from '../notes/services/note-state.service';
import { Note, AppStatistics } from '../../core/models';
import { StorageService } from '../../core/services/storage.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    DatePipe,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  private noteStateService = inject(NoteStateService);
  private storageService = inject(StorageService);
  private router = inject(Router);

  // Signals
  statistics = signal<AppStatistics | null>(null);
  recentNotes = signal<Note[]>([]);
  isLoading = signal(true);

  // Computed
  readonly totalNotes = this.noteStateService.totalNotes;
  readonly pinnedNotes = this.noteStateService.pinnedNotes;

  async ngOnInit() {
    await this.loadDashboardData();
  }

  async loadDashboardData() {
    this.isLoading.set(true);

    try {
      // Load statistics
      const stats = await this.storageService.getStatistics();
      this.statistics.set(stats);

      // Load recent notes (last 5)
      const allNotes = this.noteStateService.notes();
      const recent = allNotes
        .filter((n) => !n.isArchived)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5);
      this.recentNotes.set(recent);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      this.isLoading.set(false);
    }
  }

  navigateToNote(noteId: string) {
    this.router.navigate(['/notes', noteId]);
  }

  createNewNote() {
    this.router.navigate(['/notes/new']);
  }

  viewAllNotes() {
    this.router.navigate(['/notes']);
  }
}
