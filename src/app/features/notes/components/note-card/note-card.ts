import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { RouterLink } from '@angular/router';
import { Note, getCategoryLabel } from '../../../../core/models/note.model';
import { formatDistanceToNow } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

@Component({
  selector: 'app-note-card',
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    RouterLink,
  ],
  templateUrl: './note-card.html',
  styleUrl: './note-card.scss',
})
export class NoteCardComponent {
  note = input.required<Note>();

  // Outputs
  togglePin = output<string>();
  toggleFavorite = output<string>();
  deleteNote = output<string>();
  duplicateNote = output<string>();

  getCategoryLabel(category: string): string {
    return getCategoryLabel(category as Note['category']);
  }

  getRelativeTime(date: Date): string {
    return formatDistanceToNow(date, { addSuffix: true, locale: idLocale });
  }

  getExcerpt(content: string, maxLength: number = 150): string {
    const plainText = content.replace(/[#*`>\-\[\]]/g, '').trim();
    return plainText.length > maxLength
      ? plainText.substring(0, maxLength) + '...'
      : plainText;
  }

  onTogglePin(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.togglePin.emit(this.note().id);
  }

  onToggleFavorite(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.toggleFavorite.emit(this.note().id);
  }

  onDelete(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.deleteNote.emit(this.note().id);
  }

  onDuplicate(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.duplicateNote.emit(this.note().id);
  }
}
