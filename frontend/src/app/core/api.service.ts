import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AppNotification,
  AuditLogEntry,
  Certification,
  DashboardSummary,
  InventoryItem,
  NcrCapa,
  ProductionSummary,
  Program,
  Project,
  ProjectComment,
  ProjectDetail,
  RmaCase,
  SearchResultItem,
  Shipment,
  WorkOrder,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  readonly unreadCount = signal<number>(0);

  getDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.base}/dashboard/summary`);
  }

  getPrograms(): Observable<Program[]> {
    return this.http.get<Program[]>(`${this.base}/programs`);
  }

  getProjects(filters: { status?: string; health?: string; site?: string; q?: string } = {}): Observable<{
    items: Project[];
    total: number;
    sites: string[];
  }> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.health) params = params.set('health', filters.health);
    if (filters.site) params = params.set('site', filters.site);
    if (filters.q) params = params.set('q', filters.q);
    return this.http.get<{ items: Project[]; total: number; sites: string[] }>(`${this.base}/projects`, { params });
  }

  getProjectDetail(id: number): Observable<ProjectDetail> {
    return this.http.get<ProjectDetail>(`${this.base}/projects/${id}`);
  }

  createProject(payload: Record<string, unknown>): Observable<Project> {
    return this.http.post<Project>(`${this.base}/projects`, payload);
  }

  updateProject(id: number, payload: Record<string, unknown>): Observable<Project> {
    return this.http.put<Project>(`${this.base}/projects/${id}`, payload);
  }

  addProjectComment(projectId: number, body: string): Observable<ProjectComment> {
    return this.http.post<ProjectComment>(`${this.base}/projects/${projectId}/comments`, { body });
  }

  exportProjectsCsv(): Observable<Blob> {
    return this.http.get(`${this.base}/export/projects.csv`, { responseType: 'blob' });
  }

  getWorkOrders(filters: { status?: string; site?: string } = {}): Observable<{ items: WorkOrder[]; total: number }> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.site) params = params.set('site', filters.site);
    return this.http.get<{ items: WorkOrder[]; total: number }>(`${this.base}/production/work-orders`, { params });
  }

  getProductionSummary(): Observable<ProductionSummary> {
    return this.http.get<ProductionSummary>(`${this.base}/production/summary`);
  }

  getShipments(status?: string): Observable<{
    items: Shipment[];
    total: number;
    delayed_count: number;
    in_transit_count: number;
  }> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<{
      items: Shipment[];
      total: number;
      delayed_count: number;
      in_transit_count: number;
    }>(`${this.base}/supply-chain/shipments`, { params });
  }

  getInventory(lowStockOnly = false, site?: string): Observable<{
    items: InventoryItem[];
    total: number;
    low_stock_count: number;
    critical_count: number;
  }> {
    let params = new HttpParams().set('low_stock_only', String(lowStockOnly));
    if (site) params = params.set('site', site);
    return this.http.get<{
      items: InventoryItem[];
      total: number;
      low_stock_count: number;
      critical_count: number;
    }>(`${this.base}/supply-chain/inventory`, { params });
  }

  getNcrCapa(filters: { status?: string; severity?: string } = {}): Observable<{
    items: NcrCapa[];
    total: number;
    open_count: number;
  }> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.severity) params = params.set('severity', filters.severity);
    return this.http.get<{ items: NcrCapa[]; total: number; open_count: number }>(
      `${this.base}/quality/ncr-capa`,
      { params }
    );
  }

  createNcrCapa(payload: Record<string, unknown>): Observable<NcrCapa> {
    return this.http.post<NcrCapa>(`${this.base}/quality/ncr-capa`, payload);
  }

  updateNcrCapa(id: number, payload: Record<string, unknown>): Observable<NcrCapa> {
    return this.http.put<NcrCapa>(`${this.base}/quality/ncr-capa/${id}`, payload);
  }

  getCertifications(site?: string): Observable<{
    items: Certification[];
    total: number;
    expiring_30d_count: number;
  }> {
    let params = new HttpParams();
    if (site) params = params.set('site', site);
    return this.http.get<{ items: Certification[]; total: number; expiring_30d_count: number }>(
      `${this.base}/quality/certifications`,
      { params }
    );
  }

  getRmaCases(status?: string): Observable<{
    items: RmaCase[];
    total: number;
    open_count: number;
    warranty_count: number;
  }> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<{
      items: RmaCase[];
      total: number;
      open_count: number;
      warranty_count: number;
    }>(`${this.base}/after-sales/rma`, { params });
  }

  createRma(payload: Record<string, unknown>): Observable<RmaCase> {
    return this.http.post<RmaCase>(`${this.base}/after-sales/rma`, payload);
  }

  updateRma(id: number, payload: Record<string, unknown>): Observable<RmaCase> {
    return this.http.put<RmaCase>(`${this.base}/after-sales/rma/${id}`, payload);
  }

  search(q: string): Observable<{ query: string; total: number; items: SearchResultItem[] }> {
    const params = new HttpParams().set('q', q);
    return this.http.get<{ query: string; total: number; items: SearchResultItem[] }>(
      `${this.base}/search`,
      { params }
    );
  }

  getNotifications(): Observable<{ items: AppNotification[]; total: number; unread_count: number }> {
    return this.http
      .get<{ items: AppNotification[]; total: number; unread_count: number }>(`${this.base}/notifications`)
      .pipe(tap((res) => this.unreadCount.set(res.unread_count)));
  }

  markNotificationRead(id: number): Observable<{ id: number; is_read: number; unread_count: number }> {
    return this.http
      .put<{ id: number; is_read: number; unread_count: number }>(`${this.base}/notifications/${id}/read`, {})
      .pipe(tap((res) => this.unreadCount.set(res.unread_count)));
  }

  getAuditLog(): Observable<{ items: AuditLogEntry[]; total: number }> {
    return this.http.get<{ items: AuditLogEntry[]; total: number }>(`${this.base}/audit-log`);
  }
}

export function badgeClass(value: string | null | undefined): string {
  const v = (value ?? '').toLowerCase();
  if (['green', 'completed', 'active', 'valid', 'healthy', 'delivered', 'closed', 'info'].includes(v)) {
    return 'green';
  }
  if (
    ['amber', 'medium', 'warning', 'low', 'in progress', 'customs', 'on hold', 'expiring soon', 'expiring <=30d', 'expiring <=90d', 'containment', 'root cause analysis', 'approved', 'in repair', 'pending', 'pending renewal'].includes(v)
  ) {
    return 'amber';
  }
  if (['red', 'high', 'critical', 'delayed', 'expired', 'open', 'rejected'].includes(v)) {
    return 'red';
  }
  if (['in transit', 'planning', 'released', 'planned', 'preparing', 'capa implemented', 'received', 'replaced', 'requested'].includes(v)) {
    return 'blue';
  }
  return 'slate';
}

export function extractErrorMessage(err: unknown, fallback = 'Unable to load data. Please try again.'): string {
  if (typeof err === 'object' && err !== null) {
    const e = err as { error?: { detail?: string }; message?: string };
    if (e.error?.detail) return e.error.detail;
    if (e.message) return e.message;
  }
  return fallback;
}
