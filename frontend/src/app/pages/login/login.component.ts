import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/auth.service';
import { extractErrorMessage } from '../../core/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-shell">
      <div class="hero-pane">
        <div class="hero-brand">
          <div class="logo-box"><mat-icon>precision_manufacturing</mat-icon></div>
          <div>
            <div class="title">Nexgile <strong>FactoryIQ</strong></div>
            <div class="tag">Manufacturing Excellence Portal</div>
          </div>
        </div>
        <h1>Unified visibility across every line, supplier, and customer program.</h1>
        <p>
          Real-time portfolio health, work order yields, supply chain shipments, NCR/CAPA compliance,
          and after-sales RMAs — powered by pure parameterized SQL and automated audit triggers.
        </p>
        <div class="hero-stats">
          <div class="stat"><strong>4</strong><span>Global Sites</span></div>
          <div class="stat"><strong>15</strong><span>SQL Tables</span></div>
          <div class="stat"><strong>4</strong><span>Live Views</span></div>
          <div class="stat"><strong>6</strong><span>Audit Triggers</span></div>
        </div>
      </div>

      <div class="form-pane">
        <div class="login-card">
          <h2>Sign in to FactoryIQ</h2>
          <p class="sub">Use your credentials or click a demo role below (password: <code>Demo&#64;123</code>).</p>

          <div class="error-banner" *ngIf="error()">
            <mat-icon>error_outline</mat-icon>
            <span>{{ error() }}</span>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Email address</mat-label>
              <mat-icon matPrefix>mail_outline</mat-icon>
              <input matInput formControlName="email" type="email" autocomplete="username" />
              <mat-error *ngIf="form.controls.email.hasError('required')">Email is required</mat-error>
              <mat-error *ngIf="form.controls.email.hasError('email')">Enter a valid email</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-w">
              <mat-label>Password</mat-label>
              <mat-icon matPrefix>lock_outline</mat-icon>
              <input matInput formControlName="password" [type]="hidePassword() ? 'password' : 'text'" autocomplete="current-password" />
              <button mat-icon-button matSuffix type="button" (click)="hidePassword.set(!hidePassword())">
                <mat-icon>{{ hidePassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              <mat-error *ngIf="form.controls.password.hasError('required')">Password is required</mat-error>
            </mat-form-field>

            <button mat-flat-button color="primary" type="submit" class="submit-btn" [disabled]="loading()">
              <mat-spinner *ngIf="loading()" diameter="20"></mat-spinner>
              <span *ngIf="!loading()">Sign in</span>
            </button>
          </form>

          <div class="demo-section">
            <div class="demo-title">Quick Demo Logins</div>
            <div class="demo-grid">
              <button type="button" class="demo-chip" *ngFor="let d of demoUsers" (click)="quickLogin(d.email)">
                <strong>{{ d.label }}</strong>
                <span>{{ d.email }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-shell {
      min-height: 100vh;
      display: grid;
      grid-template-columns: 1.05fr 1fr;
    }
    .hero-pane {
      background: linear-gradient(155deg, #0b1626 0%, #0f2540 55%, #0d4b5e 100%);
      color: #e2e8f0;
      padding: 56px 52px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 24px;
    }
    .hero-brand {
      display: flex;
      align-items: center;
      gap: 14px;
      .logo-box {
        width: 48px; height: 48px; border-radius: 12px;
        background: linear-gradient(135deg, #14b8a6, #2563eb);
        display: grid; place-items: center; color: #fff;
      }
      .title { font-size: 22px; color: #fff; }
      .tag { font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.08em; }
    }
    .hero-pane h1 {
      margin: 0;
      font-size: 36px;
      line-height: 1.18;
      letter-spacing: -0.025em;
      color: #fff;
      max-width: 520px;
    }
    .hero-pane p {
      margin: 0;
      font-size: 15.5px;
      line-height: 1.6;
      color: #cbd5e1;
      max-width: 500px;
    }
    .hero-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-top: 16px;
      max-width: 480px;
      .stat {
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 10px;
        padding: 14px;
        display: flex; flex-direction: column;
        strong { font-size: 24px; color: #5eead4; }
        span { font-size: 11.5px; color: #94a3b8; margin-top: 2px; }
      }
    }
    .form-pane {
      display: grid;
      place-items: center;
      padding: 36px 24px;
      background: var(--fiq-bg);
    }
    .login-card {
      width: 100%;
      max-width: 440px;
      background: #fff;
      border: 1px solid var(--fiq-border);
      border-radius: 16px;
      padding: 34px 32px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
      h2 { margin: 0; font-size: 24px; font-weight: 700; }
      .sub { margin: 6px 0 22px; font-size: 13.5px; color: var(--fiq-text-muted); }
    }
    .full-w { width: 100%; margin-bottom: 6px; }
    .submit-btn {
      width: 100%;
      height: 44px;
      font-size: 14.5px;
      font-weight: 600;
      margin-top: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .demo-section {
      margin-top: 26px;
      padding-top: 18px;
      border-top: 1px solid var(--fiq-border);
      .demo-title {
        font-size: 11.5px; font-weight: 700; text-transform: uppercase;
        letter-spacing: 0.05em; color: var(--fiq-text-muted); margin-bottom: 10px;
      }
      .demo-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
      }
      .demo-chip {
        border: 1px solid var(--fiq-border);
        background: var(--fiq-surface-muted);
        border-radius: 9px;
        padding: 8px 10px;
        text-align: left;
        cursor: pointer;
        font-family: inherit;
        display: flex; flex-direction: column;
        transition: border-color 0.15s ease, background 0.15s ease;
        strong { font-size: 12.5px; color: var(--fiq-text); }
        span { font-size: 11px; color: var(--fiq-text-muted); margin-top: 2px; }
        &:hover { border-color: var(--fiq-primary); background: #eff6ff; }
      }
    }
    @media (max-width: 900px) {
      .login-shell { grid-template-columns: 1fr; }
      .hero-pane { padding: 36px 24px; }
    }
  `],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly hidePassword = signal(true);

  readonly demoUsers = [
    { label: 'Admin (All Sites)', email: 'admin@demo.com' },
    { label: 'Customer 1 (Helios)', email: 'customer1@demo.com' },
    { label: 'Customer 2 (NordicVolt)', email: 'customer2@demo.com' },
    { label: 'Quality Lead', email: 'quality@demo.com' },
    { label: 'Prod. Planner', email: 'planner@demo.com' },
    { label: 'Service (RMA)', email: 'service@demo.com' },
  ];

  readonly form = this.fb.nonNullable.group({
    email: ['admin@demo.com', [Validators.required, Validators.email]],
    password: ['Demo@123', [Validators.required]],
  });

  quickLogin(email: string): void {
    this.form.setValue({ email, password: 'Demo@123' });
    this.submit();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(extractErrorMessage(err, 'Invalid credentials'));
      },
    });
  }
}
