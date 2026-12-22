import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Project, RmaCase } from '../../core/models';

@Component({
  selector: 'app-rma-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.rma ? 'Update ' + data.rma.rma_number : 'Submit RMA Request' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <div class="error-banner" *ngIf="error()">{{ error() }}</div>
        <div class="dialog-form-grid">
          <ng-container *ngIf="!data.rma">
            <mat-form-field appearance="outline" class="full-span">
              <mat-label>Project</mat-label>
              <mat-select formControlName="project_id">
                <mat-option *ngFor="let p of data.projects" [value]="p.id">{{ p.code }} — {{ p.name }}</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Serial Number</mat-label>
              <input matInput formControlName="serial_number" placeholder="SN-XXXX-001" />
              <mat-error>Required</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Part Number</mat-label>
              <input matInput formControlName="part_number" placeholder="FC-PCB-310C" />
              <mat-error>Required</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-span">
              <mat-label>Product Name</mat-label>
              <input matInput formControlName="product_name" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Reason Code</mat-label>
              <mat-select formControlName="reason_code">
                <mat-option *ngFor="let r of reasons" [value]="r">{{ r }}</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Quantity</mat-label>
              <input matInput type="number" formControlName="qty" min="1" />
            </mat-form-field>

            <div class="full-span" style="padding: 2px 0 8px">
              <mat-checkbox formControlName="warranty_flag">Covered under active warranty</mat-checkbox>
            </div>
          </ng-container>

          <mat-form-field appearance="outline">
            <mat-label>Severity</mat-label>
            <mat-select formControlName="severity">
              <mat-option value="Low">Low</mat-option>
              <mat-option value="Medium">Medium</mat-option>
              <mat-option value="High">High</mat-option>
              <mat-option value="Critical">Critical</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" *ngIf="data.rma">
            <mat-label>RMA Status</mat-label>
            <mat-select formControlName="status">
              <mat-option *ngFor="let s of statuses" [value]="s">{{ s }}</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span" *ngIf="!data.rma">
            <mat-label>Issue Description</mat-label>
            <textarea matInput rows="3" formControlName="description"></textarea>
            <mat-error>Min 5 characters</mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-span" *ngIf="data.rma">
            <mat-label>Service Resolution Notes</mat-label>
            <textarea matInput rows="3" formControlName="resolution"></textarea>
          </mat-form-field>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
          {{ saving() ? 'Saving...' : (data.rma ? 'Update Case' : 'Submit RMA') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class RmaDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly dialogRef = inject(MatDialogRef<RmaDialogComponent>);
  readonly data = inject<{ rma?: RmaCase; projects: Project[] }>(MAT_DIALOG_DATA);

  readonly reasons = ['DOA', 'DEFECT', 'DAMAGE_IN_TRANSIT', 'CALIBRATION', 'WEAR', 'SOFTWARE', 'OTHER'];
  readonly statuses = ['Requested', 'Approved', 'Received', 'In Repair', 'Replaced', 'Closed', 'Rejected'];
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.group({
    project_id: [this.data.rma?.project_id ?? (this.data.projects[0]?.id ?? 1), Validators.required],
    serial_number: [this.data.rma?.serial_number ?? '', this.data.rma ? [] : [Validators.required]],
    part_number: [this.data.rma?.part_number ?? '', this.data.rma ? [] : [Validators.required]],
    product_name: [this.data.rma?.product_name ?? '', this.data.rma ? [] : [Validators.required]],
    reason_code: [this.data.rma?.reason_code ?? 'DEFECT', Validators.required],
    severity: [this.data.rma?.severity ?? 'Medium', Validators.required],
    qty: [this.data.rma?.qty ?? 1, [Validators.required, Validators.min(1)]],
    warranty_flag: [this.data.rma ? Boolean(this.data.rma.warranty_flag) : true],
    description: [this.data.rma?.description ?? '', this.data.rma ? [] : [Validators.required, Validators.minLength(5)]],
    status: [this.data.rma?.status ?? 'Requested'],
    resolution: [this.data.rma?.resolution ?? ''],
  });

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const v = this.form.getRawValue();
    const req$ = this.data.rma
      ? this.api.updateRma(this.data.rma.id, {
          status: v.status,
          severity: v.severity,
          resolution: v.resolution || null,
        })
      : this.api.createRma({
          project_id: v.project_id,
          serial_number: v.serial_number,
          part_number: v.part_number,
          product_name: v.product_name,
          reason_code: v.reason_code,
          severity: v.severity,
          qty: v.qty,
          warranty_flag: v.warranty_flag,
          description: v.description,
        });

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
  selector: 'app-after-sales',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
          <h1>After-Sales &amp; RMA</h1>
          <p class="subtitle">Return Merchandise Authorization intake, warranty tracking, and service resolutions</p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="load()"><mat-icon>refresh</mat-icon> Refresh</button>
          <button mat-flat-button color="primary" (click)="openCreate()">
            <mat-icon>add</mat-icon> Create RMA
          </button>
        </div>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Open RMA Cases</span>
            <span class="kpi-icon amber"><mat-icon>assignment_return</mat-icon></span>
          </div>
          <div class="kpi-value">{{ openCount() }}</div>
          <div class="kpi-meta">{{ cases().length }} total record(s)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">In Warranty</span>
            <span class="kpi-icon green"><mat-icon>verified</mat-icon></span>
          </div>
          <div class="kpi-value">{{ warrantyCount() }}</div>
          <div class="kpi-meta">Covered under warranty policy</div>
        </div>
      </div>

      <div class="panel">
        <div class="filter-bar">
          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="statusFilter" (selectionChange)="load()">
              <mat-option value="">All Statuses</mat-option>
              <mat-option *ngFor="let s of statuses" [value]="s">{{ s }}</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <div class="state-box" *ngIf="loading()"><mat-spinner diameter="32"></mat-spinner></div>

        <div class="table-scroll" *ngIf="!loading()">
          <table mat-table [dataSource]="cases()">
            <ng-container matColumnDef="rma_number">
              <th mat-header-cell *matHeaderCellDef>RMA #</th>
              <td mat-cell *matCellDef="let r" class="mono fw-600">{{ r.rma_number }}</td>
            </ng-container>
            <ng-container matColumnDef="product">
              <th mat-header-cell *matHeaderCellDef>Product &amp; Serial</th>
              <td mat-cell *matCellDef="let r">
                <div class="fw-600">{{ r.product_name }}</div>
                <div class="text-muted mono" style="font-size: 11.5px">{{ r.serial_number }} · {{ r.part_number }} (qty {{ r.qty }})</div>
                <div style="font-size: 12px; margin-top: 2px" *ngIf="r.resolution"><strong>Res:</strong> {{ r.resolution }}</div>
              </td>
            </ng-container>
            <ng-container matColumnDef="reason">
              <th mat-header-cell *matHeaderCellDef>Reason</th>
              <td mat-cell *matCellDef="let r">
                <span class="badge slate mono">{{ r.reason_code }}</span>
                <div style="margin-top: 4px">
                  <span class="badge" [ngClass]="r.warranty_flag ? 'green' : 'slate'">
                    {{ r.warranty_flag ? 'Warranty' : 'Out of Warranty' }}
                  </span>
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="severity">
              <th mat-header-cell *matHeaderCellDef>Severity</th>
              <td mat-cell *matCellDef="let r"><span class="badge" [ngClass]="badgeClass(r.severity)">{{ r.severity }}</span></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let r"><span class="badge" [ngClass]="badgeClass(r.status)">{{ r.status }}</span></td>
            </ng-container>
            <ng-container matColumnDef="opened">
              <th mat-header-cell *matHeaderCellDef>Opened</th>
              <td mat-cell *matCellDef="let r" class="mono">{{ r.opened_date }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let r" class="text-right">
                <button mat-icon-button *ngIf="canUpdate()" (click)="openUpdate(r)" title="Update status">
                  <mat-icon>edit</mat-icon>
                </button>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols"></tr>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AfterSalesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly badgeClass = badgeClass;

  readonly cases = signal<RmaCase[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly openCount = signal(0);
  readonly warrantyCount = signal(0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly statuses = ['Requested', 'Approved', 'Received', 'In Repair', 'Replaced', 'Closed', 'Rejected'];
  readonly cols = ['rma_number', 'product', 'reason', 'severity', 'status', 'opened', 'actions'];
  statusFilter = '';

  canUpdate(): boolean {
    return this.auth.hasRole('admin', 'service');
  }

  ngOnInit(): void {
    this.load();
    this.api.getProjects().subscribe({ next: (res) => this.projects.set(res.items), error: () => {} });
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getRmaCases(this.statusFilter || undefined).subscribe({
      next: (res) => {
        this.cases.set(res.items);
        this.openCount.set(res.open_count);
        this.warrantyCount.set(res.warranty_count);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  openCreate(): void {
    const ref = this.dialog.open(RmaDialogComponent, {
      width: '600px',
      data: { projects: this.projects() },
    });
    ref.afterClosed().subscribe((created) => {
      if (created) {
        this.snack.open(`Submitted ${created.rma_number} (audit_log trigger fired)`, 'Close', { duration: 3500 });
        this.load();
      }
    });
  }

  openUpdate(rma: RmaCase): void {
    const ref = this.dialog.open(RmaDialogComponent, {
      width: '560px',
      data: { rma, projects: this.projects() },
    });
    ref.afterClosed().subscribe((updated) => {
      if (updated) {
        this.snack.open(`Updated ${updated.rma_number} → ${updated.status}`, 'Close', { duration: 3000 });
        this.load();
      }
    });
  }
}
