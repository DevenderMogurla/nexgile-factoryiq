import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Program, ProjectDetail } from '../../core/models';
import { ProjectDialogComponent } from '../projects/projects.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatSnackBarModule,
  ],
  template: `
    <div class="page-container">
      <div style="margin-bottom: 12px">
        <a routerLink="/projects" class="back-link">
          <mat-icon>arrow_back</mat-icon> Back to Projects
        </a>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="state-box" *ngIf="loading() && !detail()">
        <mat-spinner diameter="38"></mat-spinner>
        <span>Loading project workspace...</span>
      </div>

      <ng-container *ngIf="detail() as d">
        <div class="page-header">
          <div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
              <span class="mono fw-700" style="color: var(--fiq-primary)">{{ d.project.code }}</span>
              <span class="badge" [ngClass]="badgeClass(d.project.status)">{{ d.project.status }}</span>
              <span class="badge" [ngClass]="badgeClass(d.project.computed_health)">
                <span class="dot"></span>Computed: {{ d.project.computed_health }}
              </span>
            </div>
            <h1 style="margin-top: 6px">{{ d.project.name }}</h1>
            <p class="subtitle">
              {{ d.project.customer_name }} · {{ d.project.program_name }} · {{ d.project.site }} · Owner: {{ d.project.owner_name }}
            </p>
          </div>
          <div class="header-actions" *ngIf="auth.hasRole('admin', 'planner')">
            <button mat-flat-button color="primary" (click)="openEdit()">
              <mat-icon>edit</mat-icon> Edit Project
            </button>
          </div>
        </div>

        <p class="desc" *ngIf="d.project.description">{{ d.project.description }}</p>

        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Completion</span>
            <div class="kpi-value">{{ d.project.completion_pct }}%</div>
            <mat-progress-bar mode="determinate" [value]="d.project.completion_pct"></mat-progress-bar>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Production Yield</span>
            <div class="kpi-value">{{ d.project.yield_pct }}%</div>
            <div class="kpi-meta">{{ d.project.active_wos }} active / {{ d.project.total_wos }} work orders</div>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Budget vs Actual</span>
            <div class="kpi-value" style="font-size: 22px">
              {{ d.project.actual_cost_usd | currency:'USD':'symbol':'1.0-0' }}
            </div>
            <div class="kpi-meta">of {{ d.project.budget_usd | currency:'USD':'symbol':'1.0-0' }} budget</div>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Open Issues</span>
            <div class="kpi-value">{{ d.project.open_ncrs + d.project.open_rmas }}</div>
            <div class="kpi-meta">
              {{ d.project.open_ncrs }} NCR · {{ d.project.open_rmas }} RMA · {{ d.project.delayed_milestones }} late MS
            </div>
          </div>
        </div>

        <div class="panel">
          <mat-tab-group>
            <!-- Milestones Timeline Tab -->
            <mat-tab label="Milestones ({{ d.milestones.length }})">
              <div class="panel-body">
                <div class="timeline" *ngIf="d.milestones.length > 0; else noMs">
                  <div class="tl-item" *ngFor="let m of d.milestones" [class.overdue]="m.is_overdue === 1">
                    <div class="tl-rail">
                      <span class="tl-dot" [ngClass]="badgeClass(m.status)"></span>
                      <span class="tl-line"></span>
                    </div>
                    <div class="tl-card">
                      <div class="tl-top">
                        <div>
                          <span class="badge slate mono" style="margin-right: 8px">{{ m.phase }}</span>
                          <strong>{{ m.name }}</strong>
                        </div>
                        <span class="badge" [ngClass]="badgeClass(m.status)">{{ m.status }}</span>
                      </div>
                      <div class="tl-meta">
                        <span>Owner: {{ m.owner_name }}</span>
                        <span>Planned: <code class="mono">{{ m.planned_date }}</code></span>
                        <span *ngIf="m.actual_date">Actual: <code class="mono">{{ m.actual_date }}</code></span>
                        <span class="text-red fw-600" *ngIf="m.is_overdue === 1">Overdue</span>
                      </div>
                      <p class="tl-notes" *ngIf="m.notes">{{ m.notes }}</p>
                      <div class="progress-wrap" style="max-width: 240px; margin-top: 8px">
                        <mat-progress-bar mode="determinate" [value]="m.completion_pct"></mat-progress-bar>
                        <span>{{ m.completion_pct }}%</span>
                      </div>
                    </div>
                  </div>
                </div>
                <ng-template #noMs>
                  <div class="state-box"><mat-icon>flag</mat-icon><span>No milestones recorded yet.</span></div>
                </ng-template>
              </div>
            </mat-tab>

            <!-- Documents Tab -->
            <mat-tab label="Documents ({{ d.documents.length }})">
              <div class="table-scroll" *ngIf="d.documents.length > 0; else noDocs">
                <table mat-table [dataSource]="d.documents">
                  <ng-container matColumnDef="doc_number">
                    <th mat-header-cell *matHeaderCellDef>Doc #</th>
                    <td mat-cell *matCellDef="let doc" class="mono fw-600">{{ doc.doc_number }}</td>
                  </ng-container>
                  <ng-container matColumnDef="title">
                    <th mat-header-cell *matHeaderCellDef>Title &amp; File</th>
                    <td mat-cell *matCellDef="let doc">
                      <div class="fw-600">{{ doc.title }}</div>
                      <div class="text-muted mono" style="font-size: 11.5px">{{ doc.file_name }}</div>
                    </td>
                  </ng-container>
                  <ng-container matColumnDef="doc_type">
                    <th mat-header-cell *matHeaderCellDef>Type</th>
                    <td mat-cell *matCellDef="let doc"><span class="badge blue">{{ doc.doc_type }}</span></td>
                  </ng-container>
                  <ng-container matColumnDef="version">
                    <th mat-header-cell *matHeaderCellDef>Version</th>
                    <td mat-cell *matCellDef="let doc" class="mono">v{{ doc.version }}</td>
                  </ng-container>
                  <ng-container matColumnDef="uploaded_by">
                    <th mat-header-cell *matHeaderCellDef>Uploaded By</th>
                    <td mat-cell *matCellDef="let doc">{{ doc.uploaded_by }}</td>
                  </ng-container>
                  <ng-container matColumnDef="size">
                    <th mat-header-cell *matHeaderCellDef>Size</th>
                    <td mat-cell *matCellDef="let doc" class="tabular-nums">{{ (doc.file_size_kb / 1024) | number:'1.1-1' }} MB</td>
                  </ng-container>
                  <tr mat-header-row *matHeaderRowDef="docCols"></tr>
                  <tr mat-row *matRowDef="let row; columns: docCols"></tr>
                </table>
              </div>
              <ng-template #noDocs>
                <div class="state-box"><mat-icon>description</mat-icon><span>No documents attached to this project.</span></div>
              </ng-template>
            </mat-tab>

            <!-- Comments Tab -->
            <mat-tab label="Comments ({{ d.comments.length }})">
              <div class="panel-body">
                <form [formGroup]="commentForm" (ngSubmit)="postComment()" class="comment-form">
                  <mat-form-field appearance="outline" style="flex: 1">
                    <mat-label>Add an update or question...</mat-label>
                    <textarea matInput rows="2" formControlName="body"></textarea>
                    <mat-error>Comment cannot be empty</mat-error>
                  </mat-form-field>
                  <button mat-flat-button color="primary" type="submit" [disabled]="posting()">
                    <mat-icon>send</mat-icon> {{ posting() ? 'Posting...' : 'Post' }}
                  </button>
                </form>

                <div class="comments-list">
                  <div class="comment-item" *ngFor="let c of d.comments">
                    <div class="comment-top">
                      <strong>{{ c.author_name }}</strong>
                      <span class="badge blue" style="font-size: 10.5px">{{ c.author_role | uppercase }}</span>
                      <span class="text-muted mono" style="margin-left: auto; font-size: 11.5px">{{ c.created_at }}</span>
                    </div>
                    <p>{{ c.body }}</p>
                  </div>
                </div>
              </div>
            </mat-tab>
          </mat-tab-group>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .back-link {
      display: inline-flex; align-items: center; gap: 6px;
      color: var(--fiq-text-muted); text-decoration: none; font-size: 13px; font-weight: 500;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
      &:hover { color: var(--fiq-primary); }
    }
    .desc { margin: -10px 0 18px; color: var(--fiq-text-muted); font-size: 14px; max-width: 820px; }
    .timeline { display: flex; flex-direction: column; }
    .tl-item {
      display: grid; grid-template-columns: 28px 1fr; gap: 14px;
      &:last-child .tl-line { display: none; }
    }
    .tl-rail { display: flex; flex-direction: column; align-items: center; }
    .tl-dot {
      width: 14px; height: 14px; border-radius: 50%; margin-top: 14px; flex-shrink: 0;
      border: 2px solid #fff; box-shadow: 0 0 0 2px #cbd5e1;
      &.green { background: #16a34a; box-shadow: 0 0 0 2px #86efac; }
      &.amber { background: #d97706; box-shadow: 0 0 0 2px #fcd34d; }
      &.red { background: #dc2626; box-shadow: 0 0 0 2px #fca5a5; }
    }
    .tl-line { width: 2px; flex: 1; background: #e2e8f0; margin-top: 4px; }
    .tl-card {
      background: var(--fiq-surface-muted);
      border: 1px solid var(--fiq-border);
      border-radius: 10px;
      padding: 12px 16px;
      margin-bottom: 12px;
    }
    .tl-item.overdue .tl-card { border-color: #fecaca; background: #fef2f2; }
    .tl-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .tl-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--fiq-text-muted); margin-top: 6px; }
    .tl-notes { margin: 8px 0 0; font-size: 13px; color: var(--fiq-text); }
    .comment-form { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 18px; }
    .comments-list { display: flex; flex-direction: column; gap: 12px; }
    .comment-item {
      border: 1px solid var(--fiq-border); border-radius: 10px; padding: 12px 16px; background: #fff;
      p { margin: 8px 0 0; font-size: 13.5px; line-height: 1.5; }
    }
    .comment-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  `],
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly badgeClass = badgeClass;

  readonly loading = signal(false);
  readonly posting = signal(false);
  readonly error = signal<string | null>(null);
  readonly detail = signal<ProjectDetail | null>(null);
  readonly programs = signal<Program[]>([]);
  readonly docCols = ['doc_number', 'title', 'doc_type', 'version', 'uploaded_by', 'size'];

  readonly commentForm = this.fb.nonNullable.group({
    body: ['', [Validators.required, Validators.minLength(1)]],
  });

  private projectId = 0;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.projectId = Number(params.get('id'));
      this.load();
    });
    if (this.auth.hasRole('admin', 'planner')) {
      this.api.getPrograms().subscribe({ next: (p) => this.programs.set(p), error: () => {} });
    }
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getProjectDetail(this.projectId).subscribe({
      next: (res) => {
        this.detail.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err, 'Project not found or access denied.'));
      },
    });
  }

  openEdit(): void {
    const project = this.detail()?.project;
    if (!project) return;
    const ref = this.dialog.open(ProjectDialogComponent, {
      width: '620px',
      data: { project, programs: this.programs() },
    });
    ref.afterClosed().subscribe((updated) => {
      if (updated) {
        this.snack.open('Project updated (audit_log trigger recorded)', 'Close', { duration: 3500 });
        this.load();
      }
    });
  }

  postComment(): void {
    if (this.commentForm.invalid) return;
    const body = this.commentForm.getRawValue().body.trim();
    if (!body) return;

    this.posting.set(true);
    this.api.addProjectComment(this.projectId, body).subscribe({
      next: () => {
        this.commentForm.reset();
        this.posting.set(false);
        this.snack.open('Comment posted', 'Close', { duration: 2500 });
        this.load();
      },
      error: (err) => {
        this.posting.set(false);
        this.snack.open(extractErrorMessage(err, 'Failed to post comment'), 'Close', { duration: 3000 });
      },
    });
  }
}
