import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { ProductionSummary, WorkOrder } from '../../core/models';

@Component({
  selector: 'app-production',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatTableModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Production Execution</h1>
          <p class="subtitle">Live work order status, output quantities, scrap tracking, and site yields</p>
        </div>
        <button mat-flat-button color="primary" (click)="load()">
          <mat-icon>refresh</mat-icon> Refresh Floor Data
        </button>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="kpi-grid" *ngIf="summary() as s">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Active Work Orders</span>
            <span class="kpi-icon blue"><mat-icon>precision_manufacturing</mat-icon></span>
          </div>
          <div class="kpi-value">{{ s.summary.active_work_orders }}</div>
          <div class="kpi-meta">{{ s.summary.total_work_orders }} total · {{ s.summary.on_hold_work_orders }} on hold</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Units Completed</span>
            <span class="kpi-icon green"><mat-icon>check_circle</mat-icon></span>
          </div>
          <div class="kpi-value">{{ s.summary.total_completed_qty | number }}</div>
          <div class="kpi-meta">of {{ s.summary.total_planned_qty | number }} planned ({{ s.summary.overall_completion_pct }}%)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Floor Avg Yield</span>
            <span class="kpi-icon teal"><mat-icon>speed</mat-icon></span>
          </div>
          <div class="kpi-value">{{ s.summary.avg_yield_pct }}%</div>
          <div class="kpi-meta">First-pass build yield</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Scrap Qty</span>
            <span class="kpi-icon red"><mat-icon>delete_outline</mat-icon></span>
          </div>
          <div class="kpi-value">{{ s.summary.total_scrap_qty | number }}</div>
          <div class="kpi-meta">{{ s.summary.completed_work_orders }} completed work order(s)</div>
        </div>
      </div>

      <div class="panel mb-22">
        <div class="filter-bar">
          <mat-form-field appearance="outline">
            <mat-label>Status</mat-label>
            <mat-select [(ngModel)]="statusFilter" (selectionChange)="loadWorkOrders()">
              <mat-option value="">All Statuses</mat-option>
              <mat-option value="On Hold">On Hold</mat-option>
              <mat-option value="In Progress">In Progress</mat-option>
              <mat-option value="Released">Released</mat-option>
              <mat-option value="Planned">Planned</mat-option>
              <mat-option value="Completed">Completed</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Site</mat-label>
            <mat-select [(ngModel)]="siteFilter" (selectionChange)="loadWorkOrders()">
              <mat-option value="">All Sites</mat-option>
              <mat-option value="Austin TX">Austin TX</mat-option>
              <mat-option value="Munich DE">Munich DE</mat-option>
              <mat-option value="Chennai IN">Chennai IN</mat-option>
              <mat-option value="Guadalajara MX">Guadalajara MX</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <div class="state-box" *ngIf="loading()">
          <mat-spinner diameter="34"></mat-spinner>
          <span>Loading work orders...</span>
        </div>

        <div class="table-scroll" *ngIf="!loading()">
          <table mat-table [dataSource]="workOrders()">
            <ng-container matColumnDef="wo_number">
              <th mat-header-cell *matHeaderCellDef>WO #</th>
              <td mat-cell *matCellDef="let w" class="mono fw-600">{{ w.wo_number }}</td>
            </ng-container>
            <ng-container matColumnDef="part">
              <th mat-header-cell *matHeaderCellDef>Part &amp; Project</th>
              <td mat-cell *matCellDef="let w">
                <div class="fw-600">{{ w.part_name }}</div>
                <div class="text-muted" style="font-size: 12px">
                  <span class="mono">{{ w.part_number }}</span> · {{ w.project_code }}
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="site">
              <th mat-header-cell *matHeaderCellDef>Site / Line</th>
              <td mat-cell *matCellDef="let w">
                <div>{{ w.site }}</div>
                <div class="text-muted mono" style="font-size: 11.5px">{{ w.production_line }}</div>
              </td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let w"><span class="badge" [ngClass]="badgeClass(w.status)">{{ w.status }}</span></td>
            </ng-container>
            <ng-container matColumnDef="progress">
              <th mat-header-cell *matHeaderCellDef>Output</th>
              <td mat-cell *matCellDef="let w">
                <div class="progress-wrap" style="min-width: 130px">
                  <mat-progress-bar mode="determinate" [value]="w.completion_pct || 0"></mat-progress-bar>
                  <span>{{ w.completed_qty }}/{{ w.planned_qty }}</span>
                </div>
              </td>
            </ng-container>
            <ng-container matColumnDef="scrap">
              <th mat-header-cell *matHeaderCellDef>Scrap</th>
              <td mat-cell *matCellDef="let w" class="tabular-nums" [class.text-red]="w.scrap_qty >= 10">{{ w.scrap_qty }}</td>
            </ng-container>
            <ng-container matColumnDef="yield">
              <th mat-header-cell *matHeaderCellDef>Yield</th>
              <td mat-cell *matCellDef="let w" class="tabular-nums fw-600"
                  [class.text-red]="w.yield_pct < 92"
                  [class.text-amber]="w.yield_pct >= 92 && w.yield_pct < 96"
                  [class.text-green]="w.yield_pct >= 96">
                {{ w.yield_pct }}%
              </td>
            </ng-container>
            <ng-container matColumnDef="planned_end">
              <th mat-header-cell *matHeaderCellDef>Target End</th>
              <td mat-cell *matCellDef="let w" class="mono">{{ w.planned_end }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let row; columns: cols" class="clickable-row" [routerLink]="['/projects', row.project_id]"></tr>
          </table>
        </div>
      </div>

      <div class="panel" *ngIf="summary() as s">
        <div class="panel-header">
          <div>
            <h3>Site Throughput Rollup</h3>
            <p>Aggregated SQL GROUP BY site summary</p>
          </div>
        </div>
        <div class="table-scroll">
          <table mat-table [dataSource]="s.by_site">
            <ng-container matColumnDef="site">
              <th mat-header-cell *matHeaderCellDef>Site</th>
              <td mat-cell *matCellDef="let r" class="fw-600">{{ r.site }}</td>
            </ng-container>
            <ng-container matColumnDef="wo_count">
              <th mat-header-cell *matHeaderCellDef>Work Orders</th>
              <td mat-cell *matCellDef="let r" class="tabular-nums">{{ r.wo_count }}</td>
            </ng-container>
            <ng-container matColumnDef="planned_qty">
              <th mat-header-cell *matHeaderCellDef>Planned Qty</th>
              <td mat-cell *matCellDef="let r" class="tabular-nums">{{ r.planned_qty | number }}</td>
            </ng-container>
            <ng-container matColumnDef="completed_qty">
              <th mat-header-cell *matHeaderCellDef>Completed Qty</th>
              <td mat-cell *matCellDef="let r" class="tabular-nums">{{ r.completed_qty | number }}</td>
            </ng-container>
            <ng-container matColumnDef="scrap_qty">
              <th mat-header-cell *matHeaderCellDef>Scrap Qty</th>
              <td mat-cell *matCellDef="let r" class="tabular-nums">{{ r.scrap_qty | number }}</td>
            </ng-container>
            <ng-container matColumnDef="avg_yield_pct">
              <th mat-header-cell *matHeaderCellDef>Avg Yield %</th>
              <td mat-cell *matCellDef="let r" class="tabular-nums fw-600">{{ r.avg_yield_pct }}%</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="siteCols"></tr>
            <tr mat-row *matRowDef="let row; columns: siteCols"></tr>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ProductionComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly badgeClass = badgeClass;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly summary = signal<ProductionSummary | null>(null);
  readonly workOrders = signal<WorkOrder[]>([]);

  readonly cols = ['wo_number', 'part', 'site', 'status', 'progress', 'scrap', 'yield', 'planned_end'];
  readonly siteCols = ['site', 'wo_count', 'planned_qty', 'completed_qty', 'scrap_qty', 'avg_yield_pct'];

  statusFilter = '';
  siteFilter = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadWorkOrders();
    this.api.getProductionSummary().subscribe({
      next: (s) => this.summary.set(s),
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  loadWorkOrders(): void {
    this.loading.set(true);
    this.api.getWorkOrders({ status: this.statusFilter || undefined, site: this.siteFilter || undefined }).subscribe({
      next: (res) => {
        this.workOrders.set(res.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }
}
