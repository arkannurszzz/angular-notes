import { Component, ViewChild, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatSidenavModule, MatSidenav } from '@angular/material/sidenav';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { HeaderComponent } from './shared/components/header/header';
import { SidebarComponent } from './shared/components/sidebar/sidebar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    MatSidenavModule,
    HeaderComponent,
    SidebarComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class AppComponent {
  @ViewChild('drawer') drawer!: MatSidenav;

  /** Whether the sidebar is in mobile mode (overlay) */
  isMobile = signal(false);

  /** Whether the sidebar is opened */
  sidenavOpened = signal(true);

  constructor(private breakpointObserver: BreakpointObserver) {
    // Watch for mobile breakpoint
    this.breakpointObserver
      .observe([Breakpoints.Handset, Breakpoints.Tablet])
      .subscribe((result) => {
        const wasMobile = this.isMobile();
        this.isMobile.set(result.matches);

        // Close sidebar on mobile, open on desktop
        if (result.matches) {
          this.sidenavOpened.set(false);
        } else {
          this.sidenavOpened.set(true);
        }

        // If transitioning from desktop to mobile, close the drawer
        if (!wasMobile && result.matches && this.drawer) {
          this.drawer.close();
        }
      });
  }

  /**
   * Toggle sidebar
   */
  toggleSidenav(): void {
    if (this.drawer) {
      this.drawer.toggle();
    }
  }

  /**
   * Close sidebar (used on mobile after navigation)
   */
  closeSidenav(): void {
    if (this.isMobile() && this.drawer) {
      this.drawer.close();
    }
  }
}
