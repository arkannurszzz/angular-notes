import { Routes } from '@angular/router';

/**
 * Application Routes
 * Defines the routing structure for the Daily Notes application
 */
export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard').then((m) => m.DashboardComponent),
    title: 'Dashboard - Daily Notes',
  },
  {
    path: 'notes',
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/notes/components/note-list/note-list').then(
            (m) => m.NoteListComponent
          ),
        title: 'Notes - Daily Notes',
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./features/notes/components/note-editor/note-editor').then(
            (m) => m.NoteEditorComponent
          ),
        title: 'New Note - Daily Notes',
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./features/notes/components/note-editor/note-editor').then(
            (m) => m.NoteEditorComponent
          ),
        title: 'Edit Note - Daily Notes',
      },
    ],
  },
  {
    path: 'calendar',
    loadComponent: () =>
      import('./features/calendar/calendar').then((m) => m.CalendarComponent),
    title: 'Calendar - Daily Notes',
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings').then((m) => m.SettingsComponent),
    title: 'Settings - Daily Notes',
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
