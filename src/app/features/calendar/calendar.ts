import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NoteStateService } from '../notes/services/note-state.service';
import { NoteCardComponent } from '../notes/components/note-card/note-card';
import { NoteService } from '../notes/services/note.service';
import { Note } from '../../core/models/note.model';
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  format,
  isSameMonth,
  isSameDay,
  isToday,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  notesCount: number;
  notes: Note[];
}

@Component({
  selector: 'app-calendar',
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatBadgeModule,
    MatTooltipModule,
    NoteCardComponent,
  ],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class CalendarComponent implements OnInit {
  private noteState = inject(NoteStateService);
  private noteService = inject(NoteService);

  // Signals
  currentDate = signal(new Date());
  selectedDate = signal<Date | null>(null);

  // Computed
  allNotes = this.noteState.notes;

  monthYear = computed(() => {
    const date = this.currentDate();
    return format(date, 'MMMM yyyy', { locale: idLocale });
  });

  calendarDays = computed(() => {
    const current = this.currentDate();
    const monthStart = startOfMonth(current);
    const monthEnd = endOfMonth(current);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 }); // Start on Monday
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days: CalendarDay[] = [];
    let day = calendarStart;

    while (day <= calendarEnd) {
      const dayNotes = this.getNotesForDate(day);
      days.push({
        date: new Date(day),
        isCurrentMonth: isSameMonth(day, current),
        isToday: isToday(day),
        notesCount: dayNotes.length,
        notes: dayNotes,
      });
      day = addDays(day, 1);
    }

    return days;
  });

  selectedDateNotes = computed(() => {
    const selected = this.selectedDate();
    if (!selected) return [];
    return this.getNotesForDate(selected);
  });

  weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  ngOnInit(): void {
    // Select today by default
    this.selectedDate.set(new Date());
  }

  private getNotesForDate(date: Date): Note[] {
    return this.allNotes().filter((note) => {
      if (note.isArchived) return false;
      return isSameDay(new Date(note.date), date);
    });
  }

  previousMonth(): void {
    this.currentDate.set(addMonths(this.currentDate(), -1));
  }

  nextMonth(): void {
    this.currentDate.set(addMonths(this.currentDate(), 1));
  }

  goToToday(): void {
    this.currentDate.set(new Date());
    this.selectedDate.set(new Date());
  }

  selectDate(day: CalendarDay): void {
    this.selectedDate.set(day.date);
  }

  isSelected(day: CalendarDay): boolean {
    const selected = this.selectedDate();
    return selected ? isSameDay(day.date, selected) : false;
  }

  formatDate(date: Date): string {
    return format(date, 'd', { locale: idLocale });
  }

  formatFullDate(date: Date): string {
    return format(date, 'EEEE, d MMMM yyyy', { locale: idLocale });
  }

  async onTogglePin(noteId: string): Promise<void> {
    await this.noteService.togglePin(noteId);
  }

  async onToggleFavorite(noteId: string): Promise<void> {
    await this.noteService.toggleFavorite(noteId);
  }

  async onDeleteNote(noteId: string): Promise<void> {
    if (confirm('Apakah Anda yakin ingin menghapus note ini?')) {
      await this.noteService.deleteNote(noteId);
    }
  }

  async onDuplicateNote(noteId: string): Promise<void> {
    await this.noteService.duplicateNote(noteId);
  }

  trackByNoteId(_index: number, note: Note): string {
    return note.id;
  }
}
