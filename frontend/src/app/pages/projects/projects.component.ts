import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Program, Project } from '../../core/models';

@Component({
  selector: 'app-project-dialog',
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
    <h2 mat-dialog-title>{{ data.project ? 'Edit Project ' + data.project.code : 'Create New Project' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <div class="error-banner" *ngIf="error()">{{ error() }}</div>
        <div class="dialog-form-grid">
          <mat-form-field appearance="outline" *ngIf="!data.project">
            <mat-label>Project Code</mat-label>
            <input matInput formControlName="code" placeholder="PRJ-5001" />
            <mat-error>Required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" *ngIf="!data.project">
            <mat-label>Program</mat-label>
            <mat-select formControlName="program_id">
              <mat-option *ngFor="let pr of data.programs" [value]="pr.id">
                {{ pr.code }} — {{ pr.name }}
              </mat-option>
            </mat-select>
            <mat-error>Required</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span">
            <mat-label>Project Name</mat-label>
            <input matInput formControlName="name" />
            <mat-error>Min 3 characters</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Site</mat-label>
            <mat-select formControlName="site">
              <mat-option value="Austin TX">Austin TX</mat-option>
              <mat-option value="Munich DE">Munich DE</mat-option>
              <mat-option value="Chennai IN">Chennai IN</mat-option>
              <mat-option value="Guadalajara MX">Guadalajara MX</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Owner</mat-label>
            <input matInput formControlName="owner_name" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select formControlName="status">
              <mat-option *ngFor="let s of statuses" [value]="s">{{ s }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Health</mat-label>
            <mat-select formControlName="health">
              <mat-option value="Green">Green</mat-option>
              <mat-option value="Amber">Amber</mat-option>
              <mat-option value="Red">Red</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Planned Start</mat-label>
            <input matInput type="date" formControlName="planned_start" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Planned End</mat-label>
            <input matInput type="date" formControlName="planned_end" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Budget (USD)</mat-label>
            <input matInput type="number" formControlName="budget_usd" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Actual Cost (USD)</mat-label>
            <input matInput type="number" formControlName="actual_cost_usd" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Completion %</mat-label>
            <input matInput type="number" formControlName="completion_pct" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Yield %</mat-label>
            <input matInput type="number" step="0.1" formControlName="yield_pct" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span">
            <mat-label>Description</mat-label>
            <textarea matInput rows="2" formControlName="description"></textarea>
          </mat-form-field>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving...' : (data.project ? 'Save Changes' : 'Create Project') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class ProjectDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly dialogRef = inject(MatDialogRef<ProjectDialogComponent>);
  readonly data = inject<{ project?: Project; programs: Program[] }>(MAT_DIALOG_DATA);

  readonly statuses = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'];
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    code: [this.data.project?.code ?? '', this.data.project ? [] : [Validators.required, Validators.minLength(3)]],
    program_id: [this.data.project?.program_id ?? (this.data.programs[0]?.id ?? 1), [Validators.required]],
    name: [this.data.project?.name ?? '', [Validators.required, Validators.minLength(3)]],
    site: [this.data.project?.site ?? 'Austin TX', [Validators.required]],
    owner_name: [this.data.project?.owner_name ?? 'Marcus Chen', [Validators.required]],
    status: [this.data.project?.status ?? 'Planning', [Validators.required]],
    health: [this.data.project?.health ?? 'Green', [Validators.required]],
    planned_start: [this.data.project?.planned_start ?? new Date().toISOString().slice(0, 10), [Validators.required]],
    planned_end: [this.data.project?.planned_end ?? new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10), [Validators.required]],
    budget_usd: [this.data.project?.budget_usd ?? 250000, [Validators.min(0)]],
    actual_cost_usd: [this.data.project?.actual_cost_usd ?? 0, [Validators.min(0)]],
    completion_pct: [this.data.project?.completion_pct ?? 0, [Validators.min(0), Validators.max(100)]],
    yield_pct: [this.data.project?.yield_pct ?? 98, [Validators.min(0), Validators.max(100)]],
    description: [this.data.project?.description ?? ''],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const val = this.form.getRawValue();
    const req$ = this.data.project
      ? this.api.updateProject(this.data.project.id, val as Record<string, unknown>)
      : this.api.createProject(val as Record<string, unknown>);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.dialogRef.close(saved);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err, 'Save failed'));
      },
    });
  }
}

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Projects Portfolio</h1>
          <p class="subtitle">{{ projects().length }} project(s) matching current filters · Click any row for milestones, docs &amp; comments</p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="downloadCsv()">
            <mat-icon>download</mat-icon> Export CSV
          </button>
          <button mat-flat-button color="primary" *ngIf="canEdit()" (click)="openCreate()">
            <mat-icon>add</mat-icon> New Project
          </button>
        </div>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="panel">
        <div class="filter-bar">
          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Search code, name, customer, owner...</mat-label>
            <input matInput [(ngModel)]="q" (keyup.enter)="load()" />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="statusFilter" (selectionChange)="load()">
              <mat-option value="">All Statuses</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ s }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Health</mat-label>
            <mat-select [(ngModel)]="healthFilter" (selectionChange)="load()">
              <mat-option value="">All Health</mat-option>
              <mat-option value="Green">Green</mat-option>
              <mat-option value="Amber">Amber</mat-option>
              <mat-option value="Red">Red</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Site</mat-label>
            <mat-select [(ngModel)]="siteFilter" (selectionChange)="load()">
              <mat-option value="">All Sites</mat-option>
              <mat-option *ngFor="let site of sites()" [value]="site">{{ site }}</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-button (click)="resetFilters()">Clear</button>
          <button mat-flat-button color="primary" (click)="load()">Apply</button>
        </div>

        <div class="state-box" *ngIf="loading()">
          <mat-spinner diameter="34"></mat-spinner>
          <span>Querying v_project_health...</span>
        </div>

        <div class="state-box" *ngIf="!loading() && projects().length === 0">
          <mat-icon>folder_off</mat-icon>
          <span>No projects match the selected filters.</span>
        </div>

        <div class="table-scroll" *ngIf="!loading() && projects().length > 0">
          <table mat-table [dataSource]="projects()">
            <ng-container matColumnDef="code">
              <th mat-header-cell *matHeaderCellDef>Code</th>
              <td mat-cell *matCellDef="let p" class="mono fw-600">{{ p.code }}</td>
            </ng-container>
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Project &amp; Customer</th>
              <td mat-cell *matCellDef="let p">
                <div class="fw-600">{{ p.name }}</div>
                <div class="text-muted" style="font-size: 12px">{{ p.customer_name }} · {{ p.owner_name }}</div>
              </td>
            </ng-container>
            <ng-container matColumnDef="site">
              <th mat-header-cell *matHeaderCellDef>Site</th>
              <td mat-cell *matCellDef="let p">{{ p.site }}</td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let p">
                <span class="badge" [ngClass]="badgeClass(p.status)">{{ p.status }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="health">
              <th mat-header-cell *matHeaderCellDef>Health</th>
              <td mat-cell *matCellDef="let p">
                <span class="badge" [ngClass]="badgeClass(p.health)">
                  <span class="dot"></span>{{ p.health }}
                </span>
                <div class="text-muted" style="font-size: 11px; margin-top: 2px" *ngIf="p.computed_health !== p.health">
                  SQL: {{ p.computed_health }}
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="completion">
              <th mat-header-cell *matHeaderCellDef>Completion</th>
              <td mat-cell *matCellDef="let p">
                <div class="progress-wrap">
                  <mat-progress-bar mode="determinate" [value]="p.completion_pct"></mat-progress-bar>
                  <span>{{ p.completion_pct }}%</span>
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="yield">
              <th mat-header-cell *matHeaderCellDef>Yield %</th>
              <td mat-cell *matCellDef="let p" class="tabular-nums fw-600">{{ p.yield_pct }}%</td>
            </ng-container>
            <ng-container matColumnDef="planned_end">
              <th mat-header-cell *matHeaderCellDef>Target Date</th>
              <td mat-cell *matCellDef="let p" class="mono">{{ p.planned_end }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols" class="clickable-row" [routerLink]="['/projects', row.id]"></tr>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ProjectsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly badgeClass = badgeClass;

  readonly projects = signal<Project[]>([]);
  readonly programs = signal<Program[]>([]);
  readonly sites = signal<string[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly statuses = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'];
  readonly cols = ['code', 'name', 'site', 'status', 'health', 'completion', 'yield', 'planned_end'];

  q = '';
  statusFilter = '';
  healthFilter = '';
  siteFilter = '';

  canEdit(): boolean {
    return this.auth.hasRole('admin', 'planner');
  }

  ngOnInit(): void {
    this.load();
    if (this.canEdit()) {
      this.api.getPrograms().subscribe({ next: (p) => this.programs.set(p), error: () => {} });
    }
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .getProjects({
        q: this.q || undefined,
        status: this.statusFilter || undefined,
        health: this.healthFilter || undefined,
        site: this.siteFilter || undefined,
      })
      .subscribe({
        next: (res) => {
          this.projects.set(res.items);
          this.sites.set(res.sites);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(extractErrorMessage(err));
        },
      });
  }

  resetFilters(): void {
    this.q = '';
    this.statusFilter = '';
    this.healthFilter = '';
    this.siteFilter = '';
    this.load();
  }

  openCreate(): void {
    const ref = this.dialog.open(ProjectDialogComponent, {
      width: '620px',
      data: { programs: this.programs() },
    });
    ref.afterClosed().subscribe((created) => {
      if (created) {
        this.snack.open(`Created project ${created.code} (logged by SQL trigger)`, 'Close', { duration: 3500 });
        this.load();
      }
    });
  }

  downloadCsv(): void {
    this.api.exportProjectsCsv().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'factoryiq_projects.csv';
        a.click();
        URL.revokeObjectURL(url);
      },
      error: (err) => this.snack.open(extractErrorMessage(err, 'CSV export failed'), 'Close', { duration: 3000 }),
    });
  }
}
