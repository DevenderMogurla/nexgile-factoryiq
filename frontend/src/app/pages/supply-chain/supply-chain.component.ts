import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService, badgeClass, extractErrorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { InventoryItem, Shipment } from '../../core/models';

@Component({
  selector: 'app-supply-chain',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTabsModule,
    MatTableModule,
    MatSlideToggleModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Supply Chain &amp; Logistics</h1>
          <p class="subtitle">
            Shipment tracking (<code>v_delivery_performance</code>)
            <span *ngIf="!auth.isCustomer()">and plant stock health (<code>v_low_stock</code>)</span>
          </p>
        </div>
        <button mat-flat-button color="primary" (click)="loadAll()">
          <mat-icon>refresh</mat-icon> Refresh
        </button>
      </div>

      <div class="error-banner" *ngIf="error()">
        <mat-icon>error_outline</mat-icon><span>{{ error() }}</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">In Transit / Customs</span>
            <span class="kpi-icon blue"><mat-icon>local_shipping</mat-icon></span>
          </div>
          <div class="kpi-value">{{ inTransitCount() }}</div>
          <div class="kpi-meta">{{ shipments().length }} shipment(s) shown</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Delayed Shipments</span>
            <span class="kpi-icon red"><mat-icon>schedule</mat-icon></span>
          </div>
          <div class="kpi-value">{{ delayedCount() }}</div>
          <div class="kpi-meta">Overdue past planned delivery</div>
        </div>
        <div class="kpi-card" *ngIf="!auth.isCustomer()">
          <div class="kpi-top">
            <span class="kpi-label">Low Stock SKUs</span>
            <span class="kpi-icon amber"><mat-icon>inventory_2</mat-icon></span>
          </div>
          <div class="kpi-value">{{ lowStockCount() }}</div>
          <div class="kpi-meta">{{ criticalCount() }} critical below safety stock</div>
        </div>
      </div>

      <div class="panel">
        <mat-tab-group>
          <mat-tab label="Shipments ({{ shipments().length }})">
            <div class="filter-bar">
              <mat-form-field appearance="outline">
                <mat-label>Shipment Status</mat-label>
                <mat-select [(ngModel)]="shipmentStatus" (selectionChange)="loadShipments()">
                  <mat-option value="">All Statuses</mat-option>
                  <mat-option value="Delayed">Delayed</mat-option>
                  <mat-option value="In Transit">In Transit</mat-option>
                  <mat-option value="Customs">Customs</mat-option>
                  <mat-option value="Preparing">Preparing</mat-option>
                  <mat-option value="Delivered">Delivered</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="state-box" *ngIf="loadingShipments()">
              <mat-spinner diameter="32"></mat-spinner>
            </div>
            <div class="table-scroll" *ngIf="!loadingShipments()">
              <table mat-table [dataSource]="shipments()">
                <ng-container matColumnDef="tracking">
                  <th mat-header-cell *matHeaderCellDef>Tracking #</th>
                  <td mat-cell *matCellDef="let s" class="mono fw-600">{{ s.tracking_number }}</td>
                </ng-container>
                <ng-container matColumnDef="project">
                  <th mat-header-cell *matHeaderCellDef>Project / Customer</th>
                  <td mat-cell *matCellDef="let s">
                    <div class="fw-600">{{ s.project_code }} · {{ s.project_name }}</div>
                    <div class="text-muted" style="font-size: 12px">{{ s.carrier }} · {{ s.qty }} units</div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="lane">
                  <th mat-header-cell *matHeaderCellDef>Lane</th>
                  <td mat-cell *matCellDef="let s">{{ s.origin_site }} → {{ s.destination }}</td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>Status</th>
                  <td mat-cell *matCellDef="let s">
                    <span class="badge" [ngClass]="badgeClass(s.status)">{{ s.status }}</span>
                    <div class="text-red" style="font-size: 11px; margin-top: 2px" *ngIf="s.delay_days > 0">
                      +{{ s.delay_days }}d delay
                    </div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="eta">
                  <th mat-header-cell *matHeaderCellDef>Planned / Actual Delivery</th>
                  <td mat-cell *matCellDef="let s" class="mono">
                    <div>Plan: {{ s.planned_delivery_date }}</div>
                    <div *ngIf="s.actual_delivery_date" [class.text-green]="s.on_time_flag === 1" [class.text-red]="s.on_time_flag === 0">
                      Act: {{ s.actual_delivery_date }}
                    </div>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="shipCols"></tr>
                <tr mat-row *matRowDef="let row; columns: shipCols"></tr>
              </table>
            </div>
          </mat-tab>

          <mat-tab *ngIf="!auth.isCustomer()" label="Inventory ({{ inventory().length }})">
            <div class="filter-bar">
              <mat-form-field appearance="outline">
                <mat-label>Site</mat-label>
                <mat-select [(ngModel)]="invSite" (selectionChange)="loadInventory()">
                  <mat-option value="">All Sites</mat-option>
                  <mat-option value="Austin TX">Austin TX</mat-option>
                  <mat-option value="Munich DE">Munich DE</mat-option>
                  <mat-option value="Chennai IN">Chennai IN</mat-option>
                  <mat-option value="Guadalajara MX">Guadalajara MX</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-slide-toggle [(ngModel)]="lowStockOnly" (change)="loadInventory()" color="warn">
                Show Low-Stock Only
              </mat-slide-toggle>
            </div>
            <div class="state-box" *ngIf="loadingInv()">
              <mat-spinner diameter="32"></mat-spinner>
            </div>
            <div class="table-scroll" *ngIf="!loadingInv()">
              <table mat-table [dataSource]="inventory()">
                <ng-container matColumnDef="sku">
                  <th mat-header-cell *matHeaderCellDef>SKU</th>
                  <td mat-cell *matCellDef="let i" class="mono fw-600">{{ i.sku }}</td>
                </ng-container>
                <ng-container matColumnDef="part">
                  <th mat-header-cell *matHeaderCellDef>Part &amp; Supplier</th>
                  <td mat-cell *matCellDef="let i">
                    <div class="fw-600">{{ i.part_name }}</div>
                    <div class="text-muted" style="font-size: 12px">{{ i.supplier_name }} · {{ i.lead_time_days }}d LT</div>
                  </td>
                </ng-container>
                <ng-container matColumnDef="site">
                  <th mat-header-cell *matHeaderCellDef>Site / Bin</th>
                  <td mat-cell *matCellDef="let i">{{ i.site }} <span class="text-muted mono">({{ i.warehouse_bin }})</span></td>
                </ng-container>
                <ng-container matColumnDef="stock">
                  <th mat-header-cell *matHeaderCellDef>On Hand / ROP / Safety</th>
                  <td mat-cell *matCellDef="let i" class="tabular-nums">
                    <strong>{{ i.on_hand_qty }}</strong> / {{ i.reorder_point }} / {{ i.safety_stock }} {{ i.unit }}
                  </td>
                </ng-container>
                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef>Stock Status</th>
                  <td mat-cell *matCellDef="let i">
                    <span class="badge" [ngClass]="badgeClass(i.stock_status)">
                      <span class="dot"></span>{{ i.stock_status }}
                    </span>
                  </td>
                </ng-container>
                <ng-container matColumnDef="order">
                  <th mat-header-cell *matHeaderCellDef>Suggested Order</th>
                  <td mat-cell *matCellDef="let i" class="tabular-nums fw-600">
                    {{ i.suggested_order_qty > 0 ? (i.suggested_order_qty + ' ' + i.unit) : '—' }}
                  </td>
                </ng-container>
                <ng-container matColumnDef="value">
                  <th mat-header-cell *matHeaderCellDef>Value</th>
                  <td mat-cell *matCellDef="let i" class="tabular-nums">{{ i.inventory_value_usd | currency:'USD':'symbol':'1.0-0' }}</td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="invCols"></tr>
                <tr mat-row *matRowDef="let row; columns: invCols"></tr>
              </table>
            </div>
          </mat-tab>
        </mat-tab-group>
      </div>
    </div>
  `,
})
export class SupplyChainComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  readonly badgeClass = badgeClass;

  readonly shipments = signal<Shipment[]>([]);
  readonly inventory = signal<InventoryItem[]>([]);
  readonly delayedCount = signal(0);
  readonly inTransitCount = signal(0);
  readonly lowStockCount = signal(0);
  readonly criticalCount = signal(0);
  readonly loadingShipments = signal(false);
  readonly loadingInv = signal(false);
  readonly error = signal<string | null>(null);

  readonly shipCols = ['tracking', 'project', 'lane', 'status', 'eta'];
  readonly invCols = ['sku', 'part', 'site', 'stock', 'status', 'order', 'value'];

  shipmentStatus = '';
  invSite = '';
  lowStockOnly = false;

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loadShipments();
    if (!this.auth.isCustomer()) {
      this.loadInventory();
    }
  }

  loadShipments(): void {
    this.loadingShipments.set(true);
    this.api.getShipments(this.shipmentStatus || undefined).subscribe({
      next: (res) => {
        this.shipments.set(res.items);
        this.delayedCount.set(res.delayed_count);
        this.inTransitCount.set(res.in_transit_count);
        this.loadingShipments.set(false);
      },
      error: (err) => {
        this.loadingShipments.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }

  loadInventory(): void {
    this.loadingInv.set(true);
    this.api.getInventory(this.lowStockOnly, this.invSite || undefined).subscribe({
      next: (res) => {
        this.inventory.set(res.items);
        this.lowStockCount.set(res.low_stock_count);
        this.criticalCount.set(res.critical_count);
        this.loadingInv.set(false);
      },
      error: (err) => {
        this.loadingInv.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }
}
