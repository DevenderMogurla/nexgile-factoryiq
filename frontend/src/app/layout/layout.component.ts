import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, of, switchMap, catchError } from 'rxjs';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../core/auth.service';
import { ApiService } from '../core/api.service';
import { SearchResultItem, UserRole } from '../core/models';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles: UserRole[];
}

const ALL_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', icon: 'space_dashboard', roles: ['admin', 'customer', 'planner', 'quality', 'service'] },
  { label: 'Projects', route: '/projects', icon: 'folder_copy', roles: ['admin', 'customer', 'planner', 'quality', 'service'] },
  { label: 'Production', route: '/production', icon: 'precision_manufacturing', roles: ['admin', 'planner', 'quality'] },
  { label: 'Supply Chain', route: '/supply-chain', icon: 'local_shipping', roles: ['admin', 'planner', 'service', 'customer'] },
  { label: 'Quality & Compliance', route: '/quality', icon: 'verified', roles: ['admin', 'quality', 'planner', 'customer'] },
  { label: 'After-Sales (RMA)', route: '/after-sales', icon: 'assignment_return', roles: ['admin', 'service', 'customer'] },
  { label: 'Notifications', route: '/notifications', icon: 'notifications', roles: ['admin', 'customer', 'planner', 'quality', 'service'] },
];

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatBadgeModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class LayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly api = inject(ApiService);
  private readonly router = inject(Router);

  readonly sidenavOpen = signal(true);
  readonly searchQuery = signal('');
  readonly searchOpen = signal(false);
  readonly searching = signal(false);
  readonly searchResults = signal<SearchResultItem[]>([]);

  private readonly searchInput$ = new Subject<string>();

  readonly navItems = computed(() => {
    const role = this.auth.role();
    if (!role) return [];
    return ALL_NAV_ITEMS.filter((item) => item.roles.includes(role));
  });

  readonly userInitials = computed(() => {
    const name = this.auth.user()?.full_name ?? 'FI';
    return name
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  });

  ngOnInit(): void {
    this.api.getNotifications().subscribe({ error: () => {} });

    this.searchInput$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((term) => {
          const clean = term.trim();
          if (clean.length < 2) {
            this.searching.set(false);
            return of({ items: [] as SearchResultItem[] });
          }
          this.searching.set(true);
          return this.api.search(clean).pipe(catchError(() => of({ items: [] as SearchResultItem[] })));
        })
      )
      .subscribe((res) => {
        this.searchResults.set(res.items);
        this.searching.set(false);
      });
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.searchOpen.set(value.trim().length >= 2);
    this.searchInput$.next(value);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.searchOpen.set(false);
  }

  openResult(item: SearchResultItem): void {
    this.clearSearch();
    this.router.navigateByUrl(item.route);
  }

  entityIcon(type: SearchResultItem['entity_type']): string {
    switch (type) {
      case 'project': return 'folder_copy';
      case 'document': return 'description';
      case 'shipment': return 'local_shipping';
      case 'ncr': return 'report_problem';
      case 'rma': return 'assignment_return';
    }
  }

  toggleSidenav(): void {
    this.sidenavOpen.update((v) => !v);
  }

  closeSearchDelayed(): void {
    setTimeout(() => this.searchOpen.set(false), 180);
  }
}
