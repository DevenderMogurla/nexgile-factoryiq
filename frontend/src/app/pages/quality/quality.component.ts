import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AuditLogEntry, Certification, NcrCapa, Project } from '../../core/models';

@Component({
  selector: 'app-ncr-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.ncr ? 'Update ' + data.ncr.ncr_number : 'Open NCR / CAPA Record' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <div class="error-banner" *ngIf="error()">{{ error() }}</div>
        <div class="dialog-form-grid">
          <mat-form-field appearance="outline" class="full-span" *ngIf="!data.ncr">
            <mat-label>Project</mat-label>
            <mat-select formControlName="project_id">
              <mat-option *ngFor="let p of data.projects" [value]="p.id">{{ p.code }} — {{ p.name }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span" *ngIf="!data.ncr">
            <mat-label>NCR Title</mat-label>
            <input matInput formControlName="title" />
            <mat-error>Min 3 characters</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Severity</mat-label>
            <mat-select formControlName="severity">
              <mat-option value="Low">Low</mat-option>
              <mat-option value="Medium">Medium</mat-option>
              <mat-option value="High">High</mat-option>
              <mat-option value="Critical">Critical</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <mat-option *ngFor="let s of statuses" [value]="s">{{ s }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" *ngIf="!data.ncr">
            <mat-label>Owner</mat-label>
            <input matInput formControlName="owner_name" />
          </mat-form-field>

          <mat-form-field appearance="outline" *ngIf="!data.ncr">
            <mat-label>Due Date</mat-label>
            <input matInput type="date" formControlName="due_date" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span" *ngIf="!data.ncr">
            <mat-label>Non-Conformance Description</mat-label>
            <textarea matInput rows="2" formControlName="description"></textarea>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span">
            <mat-label>Root Cause</mat-label>
            <textarea matInput rows="2" formControlName="root_cause"></textarea>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span">
            <mat-label>Containment Action</mat-label>
            <textarea matInput rows="2" formControlName="containment_action"></textarea>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span">
            <mat-label>Corrective / Preventive Action (CAPA)</mat-label>
            <textarea matInput rows="2" formControlName="corrective_action"></textarea>
          </mat-form-field>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving...' : 'Save NCR/CAPA' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class NcrDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly dialogRef = inject(MatDialogRef<NcrDialogComponent>);
  readonly data = inject<{ ncr?: NcrCapa; projects: Project[] }>(MAT_DIALOG_DATA);

  readonly statuses = ['Open', 'Containment', 'Root Cause Analysis', 'CAPA Implemented', 'Closed'];
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    project_id: [this.data.ncr?.project_id ?? (this.data.projects[0]?.id ?? 1), Validators.required],
    title: [this.data.ncr?.title ?? '', this.data.ncr ? [] : [Validators.required, Validators.minLength(3)]],
    description: [this.data.ncr?.description ?? '', this.data.ncr ? [] : [Validators.required, Validators.minLength(5)]],
    severity: [this.data.ncr?.severity ?? 'Medium', Validators.required],
    status: [this.data.ncr?.status ?? 'Open', Validators.required],
    owner_name: [this.data.ncr?.owner_name ?? 'Ananya Krishnan', Validators.required],
    due_date: [this.data.ncr?.due_date ?? new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), Validators.required],
    root_cause: [this.data.ncr?.root_cause ?? ''],
    containment_action: [this.data.ncr?.containment_action ?? ''],
    corrective_action: [this.data.ncr?.corrective_action ?? ''],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const v = this.form.getRawValue();
    const req$ = this.data.ncr
      ? this.api.updateNcrCapa(this.data.ncr.id, {
          severity: v.severity,
          status: v.status,
          root_cause: v.root_cause || null,
          containment_action: v.containment_action || null,
          corrective_action: v.corrective_action || null,
        })
      : this.api.createNcrCapa(v as Record<string, unknown>);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.dialogRef.close(saved);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }
}

@Component({
  selector: 'app-quality',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTabsModule,
    MatTableModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Quality &amp; Compliance</h1>
          <p class="subtitle">NCR / CAPA tracking, certification expiry monitor (<code>v_cert_expiry</code>), and SQL audit triggers</p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="loadAll()"><mat-icon>refresh</mat-icon> Refresh</button>
          <button mat-flat-button color="primary" *ngIf="canEdit()" (click)="openCreateNcr()">
            <mat-icon>add</mat-icon> Open NCR / CAPA
          </button>
        </div>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Open NCR / CAPA</span>
            <span class="kpi-icon red"><mat-icon>report_problem</mat-icon></span>
          </div>
          <div class="kpi-value">{{ openNcrs() }}</div>
          <div class="kpi-meta">{{ ncrs().length }} total records shown</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Certs Expiring ≤30d</span>
            <span class="kpi-icon amber"><mat-icon>verified_user</mat-icon></span>
          </div>
          <div class="kpi-value">{{ expiringCerts() }}</div>
          <div class="kpi-meta">Includes already expired certifications</div>
        </div>
        <div class="kpi-card" *ngIf="canSeeAudit()">
          <div class="kpi-top">
            <span class="kpi-label">Audit Trigger Events</span>
            <span class="kpi-icon blue"><mat-icon>history</mat-icon></span>
          </div>
          <div class="kpi-value">{{ auditLogs().length }}</div>
          <div class="kpi-meta">Captured by SQLite AFTER INSERT/UPDATE triggers</div>
        </div>
      </div>

      <div class="panel">
        <mat-tab-group>
          <mat-tab label="NCR / CAPA ({{ ncrs().length }})">
            <div class="filter-bar">
              <mat-form-field appearance="outline">
                <mat-label>Status</mat-label>
                <mat-select [(ngModel)]="ncrStatus" (selectionChange)="loadNcrs()">
                  <mat-option value="">All Statuses</mat-option>
                  <mat-option value="Open">Open</mat-option>
                  <mat-option value="Containment">Containment</mat-option>
                  <mat-option value="Root Cause Analysis">Root Cause Analysis</mat-option>
                  <mat-option value="CAPA Implemented">CAPA Implemented</mat-option>
                  <mat-option value="Closed">Closed</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Severity</mat-label>
                <mat-select [(ngModel)]="ncrSeverity" (selectionChange)="loadNcrs()">
                  <mat-option value="">All Severities</mat-option>
                  <mat-option value="Critical">Critical</mat-option>
                  <mat-option value="High">High</mat-option>
                  <mat-option value="Medium">Medium</mat-option>
                  <mat-option value="Low">Low</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="state-box" *ngIf="loading()"><mat-spinner diameter="32"></mat-spinner></div>
            <div class="table-scroll" *ngIf="!loading()">
              <table mat-table [dataSource]="ncrs()">
                <ng-container matColumnDef="ncr_number">
                  <th mat-header-cell *matHeaderCellDef>NCR #</th>
                  <td mat-cell *matCellDef="let n" class="mono fw-600">{{ n.ncr_number }}</td>
                </ng-container>
                <ng-container matColumnDef="title">
                  <th mat-header-cell *matHeaderCellDef>Finding &amp; Root Cause</th>
                  <td mat-cell *matCellDef="let n" style="max-width: 360px">
                    <div class="fw-600">{{ n.title }}</div>
                    <div class="text-muted" style="font-size: 12px">{{ n.project_code }} · {{ n.site }} · Owner: {{ n.owner_name }}</div>
                    <div style="font-size: 12px; margin-top: 3px" *ngIf="n.root_cause"><strong>RC:</strong> {{ n.root_cause }}</div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="severity">
                  <th mat-header-cell *matHeaderCellDef>Severity</th>
                  <td mat-cell *matCellDef="let n"><span class="badge" [ngClass]="badgeClass(n.severity)">{{ n.severity }}</span></td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>Status</th>
                  <td mat-cell *matCellDef="let n"><span class="badge" [ngClass]="badgeClass(n.status)">{{ n.status }}</span></td>
                </ng-container>
                <ng-container matColumnDef="due">
                  <th mat-header-cell *matHeaderCellDef>Due Date</th>
                  <td mat-cell *matCellDef="let n" class="mono">{{ n.due_date }}</td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let n" class="text-right">
                    <button mat-icon-button *ngIf="canEdit()" (click)="openEditNcr(n)" title="Update NCR">
                      <mat-icon>edit</mat-icon>
                    </button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="ncrCols"></tr>
                <tr mat-row *matRowDef="let row; columns: ncrCols"></tr>
              </table>
            </div>
          </mat-tab>

          <mat-tab label="Certifications ({{ certs().length }})">
            <div class="table-scroll">
              <table mat-table [dataSource]="certs()">
                <ng-container matColumnDef="cert_number">
                  <th mat-header-cell *matHeaderCellDef>Cert #</th>
                  <td mat-cell *matCellDef="let c" class="mono fw-600">{{ c.cert_number }}</td>
                </ng-container>
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>Standard &amp; Scope</th>
                  <td mat-cell *matCellDef="let c">
                    <div class="fw-600">{{ c.name }}</div>
                    <div class="text-muted" style="font-size: 12px">{{ c.issuing_body }} · {{ c.scope }}</div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="site">
                  <th mat-header-cell *matHeaderCellDef>Site</th>
                  <td mat-cell *matCellDef="let c">{{ c.site }}</td>
                </ng-container>
                <ng-container matColumnDef="expiry">
                  <th mat-header-cell *matHeaderCellDef>Expiry Date</th>
                  <td mat-cell *matCellDef="let c" class="mono">{{ c.expiry_date }}</td>
                </ng-container>
                <ng-container matColumnDef="days">
                  <th mat-header-cell *matHeaderCellDef>Countdown</th>
                  <td mat-cell *matCellDef="let c" class="tabular-nums fw-600"
                      [class.text-red]="c.days_to_expiry < 0"
                      [class.text-amber]="c.days_to_expiry >= 0 && c.days_to_expiry <= 30"
                      [class.text-green]="c.days_to_expiry > 30">
                    {{ c.days_to_expiry < 0 ? ('Expired ' + (-c.days_to_expiry) + 'd ago') : (c.days_to_expiry + ' days') }}
                  </td>
                </ng-container>
                <ng-container matColumnDef="bucket">
                  <th mat-header-cell *matHeaderCellDef>Bucket (SQL)</th>
                  <td mat-cell *matCellDef="let c">
                    <span class="badge" [ngClass]="badgeClass(c.expiry_bucket)">{{ c.expiry_bucket }}</span>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="certCols"></tr>
                <tr mat-row *matRowDef="let row; columns: certCols"></tr>
              </table>
            </div>
          </mat-tab>

          <mat-tab *ngIf="canSeeAudit()" label="SQL Audit Log ({{ auditLogs().length }})">
            <div class="table-scroll">
              <table mat-table [dataSource]="auditLogs()">
                <ng-container matColumnDef="changed_at">
                  <th mat-header-cell *matHeaderCellDef>Timestamp</th>
                  <td mat-cell *matCellDef="let a" class="mono" style="white-space: nowrap">{{ a.changed_at }}</td>
                </ng-container>
                <ng-container matColumnDef="table">
                  <th mat-header-cell *matHeaderCellDef>Table / Action</th>
                  <td mat-cell *matCellDef="let a">
                    <span class="mono fw-600">{{ a.table_name }}#{{ a.record_id }}</span>
                    <span class="badge" [ngClass]="a.action === 'INSERT' ? 'blue' : 'amber'" style="margin-left: 6px">{{ a.action }}</span>
                  </td>
                </ng-container>
                <ng-container matColumnDef="summary">
                  <th mat-header-cell *matHeaderCellDef>Trigger Summary</th>
                  <td mat-cell *matCellDef="let a">
                    <div>{{ a.summary }}</div>
                    <div class="text-muted mono" style="font-size: 11px; margin-top: 3px; word-break: break-word" *ngIf="a.new_values">
                      NEW: {{ a.new_values }}
                    </div>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="auditCols"></tr>
                <tr mat-row *matRowDef="let row; columns: auditCols"></tr>
              </table>
            </div>
          </mat-tab>
        </mat-tab-group>
      </div>
    </div>
  `,
})
export class QualityComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly badgeClass = badgeClass;

  readonly ncrs = signal<NcrCapa[]>([]);
  readonly certs = signal<Certification[]>([]);
  readonly auditLogs = signal<AuditLogEntry[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly openNcrs = signal(0);
  readonly expiringCerts = signal(0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly ncrCols = ['ncr_number', 'title', 'severity', 'status', 'due', 'actions'];
  readonly certCols = ['cert_number', 'name', 'site', 'expiry', 'days', 'bucket'];
  readonly auditCols = ['changed_at', 'table', 'summary'];

  ncrStatus = '';
  ncrSeverity = '';

  canEdit(): boolean {
    return this.auth.hasRole('admin', 'quality');
  }

  canSeeAudit(): boolean {
    return this.auth.hasRole('admin', 'quality');
  }

  ngOnInit(): void {
    this.loadAll();
    if (this.canEdit()) {
      this.api.getProjects().subscribe({ next: (res) => this.projects.set(res.items), error: () => {} });
    }
  }

  loadAll(): void {
    this.loadNcrs();
    this.api.getCertifications().subscribe({
      next: (res) => {
        this.certs.set(res.items);
        this.expiringCerts.set(res.expiring_30d_count);
      },
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
    if (this.canSeeAudit()) {
      this.api.getAuditLog().subscribe({
        next: (res) => this.auditLogs.set(res.items),
        error: () => {},
      });
    }
  }

  loadNcrs(): void {
    this.loading.set(true);
    this.api.getNcrCapa({ status: this.ncrStatus || undefined, severity: this.ncrSeverity || undefined }).subscribe({
      next: (res) => {
        this.ncrs.set(res.items);
        this.openNcrs.set(res.open_count);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  openCreateNcr(): void {
    const ref = this.dialog.open(NcrDialogComponent, {
      width: '620px',
      data: { projects: this.projects() },
    });
    ref.afterClosed().subscribe((created) => {
      if (created) {
        this.snack.open(`Opened ${created.ncr_number} (audit_log trigger fired)`, 'Close', { duration: 3500 });
        this.loadAll();
      }
    });
  }

  openEditNcr(ncr: NcrCapa): void {
    const ref = this.dialog.open(NcrDialogComponent, {
      width: '620px',
      data: { ncr, projects: this.projects() },
    });
    ref.afterClosed().subscribe((updated) => {
      if (updated) {
        this.snack.open(`Updated ${updated.ncr_number} (audit_log trigger fired)`, 'Close', { duration: 3500 });
        this.loadAll();
      }
    });
  }
}
