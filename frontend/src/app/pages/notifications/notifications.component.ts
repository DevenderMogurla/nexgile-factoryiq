import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AppNotification } from '../../core/models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Notifications &amp; Alerts</h1>
          <p class="subtitle">
            Auto-generated in SQL from delayed milestones, certifications expiring &lt;30 days, and delayed shipments
          </p>
        </div>
        <div class="header-actions">
          <mat-button-toggle-group [value]="filter()" (change)="filter.set($event.value)">
            <mat-button-toggle value="all">All ({{ items().length }})</mat-button-toggle>
            <mat-button-toggle value="unread">Unread ({{ api.unreadCount() }})</mat-button-toggle>
          </mat-button-toggle-group>
          <button mat-flat-button color="primary" (click)="load()">
            <mat-icon>refresh</mat-icon> Sync Alerts
          </button>
        </div>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="state-box" *ngIf="loading()">
        <mat-spinner diameter="34"></mat-spinner>
        <span>Evaluating SQL alert rules...</span>
      </div>

      <div class="state-box" *ngIf="!loading() && filtered().length === 0">
        <mat-icon>notifications_off</mat-icon>
        <span>You're all caught up — no notifications in this view.</span>
      </div>

      <div class="notif-list" *ngIf="!loading() && filtered().length > 0">
        <div class="notif-card" *ngFor="let n of filtered()" [class.unread]="n.is_read === 0" [class.critical]="n.severity === 'critical'">
          <div class="notif-icon" [ngClass]="badgeClass(n.severity)">
            <mat-icon>{{ iconFor(n.notif_type) }}</mat-icon>
          </div>
          <div class="notif-body">
            <div class="notif-top">
              <span class="badge" [ngClass]="badgeClass(n.severity)">{{ n.severity | uppercase }}</span>
              <span class="badge slate mono">{{ n.notif_type }}</span>
              <span class="text-muted mono" style="margin-left: auto; font-size: 11.5px">{{ n.created_at }}</span>
            </div>
            <h3>{{ n.title }}</h3>
            <p>{{ n.message }}</p>
            <div class="notif-actions">
              <button mat-button color="primary" *ngIf="routeFor(n)" (click)="openEntity(n)">
                <mat-icon>open_in_new</mat-icon> Open Record
              </button>
              <button mat-stroked-button *ngIf="n.is_read === 0" (click)="markRead(n)">
                <mat-icon>done</mat-icon> Mark as Read
              </button>
              <span class="text-muted" style="font-size: 12px" *ngIf="n.is_read === 1">Read</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .notif-list { display: flex; flex-direction: column; gap: 12px; }
    .notif-card {
      background: #fff;
      border: 1px solid var(--fiq-border);
      border-radius: 12px;
      padding: 16px 18px;
      display: flex;
      gap: 14px;
      box-shadow: var(--fiq-shadow);
      opacity: 0.78;
      &.unread { opacity: 1; border-left: 4px solid var(--fiq-primary); }
      &.unread.critical { border-left-color: var(--fiq-red); }
    }
    .notif-icon {
      width: 40px; height: 40px; border-radius: 10px;
      display: grid; place-items: center; flex-shrink: 0;
      &.red { background: var(--fiq-red-bg); color: var(--fiq-red); }
      &.amber { background: var(--fiq-amber-bg); color: var(--fiq-amber); }
      &.green { background: var(--fiq-blue-bg); color: var(--fiq-primary); }
    }
    .notif-body {
      flex: 1; min-width: 0;
      h3 { margin: 8px 0 4px; font-size: 15px; font-weight: 700; }
      p { margin: 0; font-size: 13.5px; color: var(--fiq-text-muted); line-height: 1.45; }
    }
    .notif-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .notif-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
  `],
})
export class NotificationsComponent implements OnInit {
  readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  readonly badgeClass = badgeClass;

  readonly items = signal<AppNotification[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly filter = signal<'all' | 'unread'>('all');

  readonly filtered = computed(() => {
    const list = this.items();
    return this.filter() === 'unread' ? list.filter((n) => n.is_read === 0) : list;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getNotifications().subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  markRead(n: AppNotification): void {
    this.api.markNotificationRead(n.id).subscribe({
      next: () => {
        this.items.update((list) => list.map((item) => (item.id === n.id ? { ...item, is_read: 1 } : item)));
        this.snack.open('Marked as read', 'Close', { duration: 2000 });
      },
      error: (err) => this.snack.open(extractErrorMessage(err), 'Close', { duration: 3000 }),
    });
  }

  iconFor(type: string): string {
    switch (type) {
      case 'milestone_delay': return 'flag';
      case 'cert_expiry': return 'verified_user';
      case 'shipment_delay': return 'local_shipping';
      default: return 'notifications';
    }
  }

  routeFor(n: AppNotification): string | null {
    switch (n.entity_type) {
      case 'project': return `/projects/${n.entity_id}`;
      case 'certification': return '/quality';
      case 'shipment': return '/supply-chain';
      default: return null;
    }
  }

  openEntity(n: AppNotification): void {
    const route = this.routeFor(n);
    if (route) this.router.navigateByUrl(route);
  }
}
