import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { DashboardSummary, Project } from '../../core/models';

Chart.register(
  DoughnutController,
  BarController,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Manufacturing Dashboard</h1>
          <p class="subtitle">
            Welcome back, <strong>{{ auth.user()?.full_name }}</strong> ·
            {{ auth.isCustomer() ? 'Customer-scoped portfolio: ' + auth.user()?.customer_name : 'Live enterprise rollup across all sites' }}
          </p>
        </div>
        <div class="header-actions">
          <button mat-stroked-button routerLink="/projects">
            <mat-icon>folder_copy</mat-icon> View Projects
          </button>
          <button mat-flat-button color="primary" (click)="load()">
            <mat-icon>refresh</mat-icon> Refresh KPIs
          </button>
        </div>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon>
        <span>{{ error() }}</span>
      </div>

      <div class="state-box" *ngIf="loading() && !data()">
        <mat-spinner diameter="38"></mat-spinner>
        <span>Loading live SQL metrics...</span>
      </div>

      <ng-container *ngIf="data() as d">
        <!-- Primary KPI Cards -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Portfolio Health</span>
              <span class="kpi-icon blue"><mat-icon>monitoring</mat-icon></span>
            </div>
            <div class="kpi-value">{{ d.kpis.total_projects }}</div>
            <div class="kpi-meta">
              <span class="badge green">{{ d.kpis.health_green }} Green</span>
              <span class="badge amber">{{ d.kpis.health_amber }} Amber</span>
              <span class="badge red">{{ d.kpis.health_red }} Red</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">On-Time Delivery</span>
              <span class="kpi-icon green"><mat-icon>local_shipping</mat-icon></span>
            </div>
            <div class="kpi-value">{{ d.kpis.on_time_delivery_pct }}%</div>
            <div class="kpi-meta">
              <span>{{ d.kpis.shipments_in_transit }} in transit</span>
              <span class="text-red fw-600" *ngIf="d.kpis.delayed_shipments > 0">
                · {{ d.kpis.delayed_shipments }} delayed
              </span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Average Yield</span>
              <span class="kpi-icon teal"><mat-icon>speed</mat-icon></span>
            </div>
            <div class="kpi-value">{{ d.kpis.avg_yield_pct }}%</div>
            <div class="kpi-meta">
              <span>Target ≥ 96.5% across active programs</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Open NCR / CAPA</span>
              <span class="kpi-icon red"><mat-icon>report_problem</mat-icon></span>
            </div>
            <div class="kpi-value">{{ d.kpis.open_ncrs }}</div>
            <div class="kpi-meta">
              <span>{{ d.kpis.open_rmas }} open RMA case(s)</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Certs Expiring ≤30d</span>
              <span class="kpi-icon amber"><mat-icon>verified_user</mat-icon></span>
            </div>
            <div class="kpi-value">{{ d.kpis.certs_expiring_30d }}</div>
            <div class="kpi-meta">
              <span>From <code>v_cert_expiry</code> view</span>
            </div>
          </div>

          <div class="kpi-card" *ngIf="d.kpis.low_stock_items !== null">
            <div class="kpi-top">
              <span class="kpi-label">Low Stock SKUs</span>
              <span class="kpi-icon slate"><mat-icon>inventory_2</mat-icon></span>
            </div>
            <div class="kpi-value">{{ d.kpis.low_stock_items }}</div>
            <div class="kpi-meta">
              <span>At or below reorder point</span>
            </div>
          </div>
        </div>

        <!-- 3 Charts Row -->
        <div class="charts-grid mb-22">
          <div class="panel">
            <div class="panel-header">
              <div>
                <h3>Portfolio Health</h3>
                <p>SQL computed health (v_project_health)</p>
              </div>
            </div>
            <div class="chart-wrap donut-wrap">
              <canvas #healthChart></canvas>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <div>
                <h3>Avg Yield % by Site</h3>
                <p>Aggregated via GROUP BY site</p>
              </div>
            </div>
            <div class="chart-wrap">
              <canvas #yieldChart></canvas>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <div>
                <h3>NCR / CAPA by Severity</h3>
                <p>Open vs total non-conformances</p>
              </div>
            </div>
            <div class="chart-wrap">
              <canvas #ncrChart></canvas>
            </div>
          </div>
        </div>

        <!-- Priority Projects Table -->
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3>Priority Projects Watchlist</h3>
              <p>Ordered by live computed health and planned completion date</p>
            </div>
            <button mat-button color="primary" routerLink="/projects">See all projects</button>
          </div>
          <div class="table-scroll">
            <table mat-table [dataSource]="projects()">
              <ng-container matColumnDef="code">
                <th mat-header-cell *matHeaderCellDef>Code</th>
                <td mat-cell *matCellDef="let p" class="mono fw-600">{{ p.code }}</td>
              </ng-container>
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Project</th>
                <td mat-cell *matCellDef="let p">
                  <div class="fw-600">{{ p.name }}</div>
                  <div class="text-muted" style="font-size: 12px">{{ p.customer_name }}</div>
                </td>
              </ng-container>
              <ng-container matColumnDef="site">
                <th mat-header-cell *matHeaderCellDef>Site</th>
                <td mat-cell *matCellDef="let p">{{ p.site }}</td>
              </ng-container>
              <ng-container matColumnDef="computed_health">
                <th mat-header-cell *matHeaderCellDef>Health (SQL)</th>
                <td mat-cell *matCellDef="let p">
                  <span class="badge" [ngClass]="badgeClass(p.computed_health)">
                    <span class="dot"></span>{{ p.computed_health }}
                  </span>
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
                <th mat-header-cell *matHeaderCellDef>Yield</th>
                <td mat-cell *matCellDef="let p" class="tabular-nums fw-600"
                    [class.text-red]="p.yield_pct < 92"
                    [class.text-amber]="p.yield_pct >= 92 && p.yield_pct < 96"
                    [class.text-green]="p.yield_pct >= 96">
                  {{ p.yield_pct }}%
                </td>
              </ng-container>
              <ng-container matColumnDef="alerts">
                <th mat-header-cell *matHeaderCellDef>Issues</th>
                <td mat-cell *matCellDef="let p" class="tabular-nums">
                  <span class="badge red" *ngIf="p.delayed_milestones > 0">{{ p.delayed_milestones }} late MS</span>
                  <span class="badge amber" *ngIf="p.open_ncrs > 0" style="margin-left: 4px">{{ p.open_ncrs }} NCR</span>
                  <span class="text-muted" *ngIf="p.delayed_milestones === 0 && p.open_ncrs === 0">—</span>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let row; columns: cols" class="clickable-row" [routerLink]="['/projects', row.id]"></tr>
            </table>
          </div>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`
    .charts-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .chart-wrap {
      padding: 16px 20px 20px;
      height: 255px;
      position: relative;
    }
    .donut-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
    }
    @media (max-width: 1120px) {
      .charts-grid { grid-template-columns: 1fr; }
    }
  `],
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  readonly badgeClass = badgeClass;

  @ViewChild('healthChart') healthCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('yieldChart') yieldCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('ncrChart') ncrCanvas?: ElementRef<HTMLCanvasElement>;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly data = signal<DashboardSummary | null>(null);
  readonly projects = signal<Project[]>([]);
  readonly cols = ['code', 'name', 'site', 'computed_health', 'completion', 'yield', 'alerts'];

  private charts: Chart[] = [];
  private viewReady = false;

  ngOnInit(): void {
    this.load();
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderCharts();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.getDashboardSummary().subscribe({
      next: (summary) => {
        this.data.set(summary);
        this.loading.set(false);
        setTimeout(() => this.renderCharts(), 0);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });

    this.api.getProjects().subscribe({
      next: (res) => this.projects.set(res.items.slice(0, 6)),
      error: () => {},
    });
  }

  private destroyCharts(): void {
    for (const c of this.charts) c.destroy();
    this.charts = [];
  }

  private renderCharts(): void {
    const d = this.data();
    if (!this.viewReady || !d) return;
    this.destroyCharts();

    if (this.healthCanvas?.nativeElement) {
      this.charts.push(
        new Chart(this.healthCanvas.nativeElement, {
          type: 'doughnut',
          data: {
            labels: ['Green', 'Amber', 'Red'],
            datasets: [
              {
                data: [d.kpis.computed_green, d.kpis.computed_amber, d.kpis.computed_red],
                backgroundColor: ['#16a34a', '#f59e0b', '#dc2626'],
                borderWidth: 0,
                hoverOffset: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            plugins: {
              legend: { position: 'bottom', labels: { usePointStyle: true, padding: 14 } },
            },
          },
        })
      );
    }

    if (this.yieldCanvas?.nativeElement) {
      this.charts.push(
        new Chart(this.yieldCanvas.nativeElement, {
          type: 'bar',
          data: {
            labels: d.charts.yield_by_site.map((s) => s.site),
            datasets: [
              {
                label: 'Avg Yield %',
                data: d.charts.yield_by_site.map((s) => s.avg_yield_pct),
                backgroundColor: '#0d9488',
                borderRadius: 6,
                maxBarThickness: 42,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { min: 80, max: 100, grid: { color: '#f1f5f9' } },
              x: { grid: { display: false } },
            },
            plugins: { legend: { display: false } },
          },
        })
      );
    }

    if (this.ncrCanvas?.nativeElement) {
      this.charts.push(
        new Chart(this.ncrCanvas.nativeElement, {
          type: 'bar',
          data: {
            labels: d.charts.ncr_by_severity.map((s) => s.severity),
            datasets: [
              {
                label: 'Open',
                data: d.charts.ncr_by_severity.map((s) => s.open_count),
                backgroundColor: '#dc2626',
                borderRadius: 5,
                maxBarThickness: 28,
              },
              {
                label: 'Total',
                data: d.charts.ncr_by_severity.map((s) => s.total_count),
                backgroundColor: '#cbd5e1',
                borderRadius: 5,
                maxBarThickness: 28,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f1f5f9' } },
              x: { grid: { display: false } },
            },
            plugins: {
              legend: { position: 'bottom', labels: { usePointStyle: true, padding: 12 } },
            },
          },
        })
      );
    }
  }
}
