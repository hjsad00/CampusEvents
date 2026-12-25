import { DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { MLModel, Prediction, TrainingJob } from '../../../core/models/ml.model';
import { MlService } from '../../../core/services/ml.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-ml-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    JsonPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>IA / Machine Learning (ml-service)</h1>
          <p class="page-subtitle">Gestion des modèles prédictifs, jobs d'entraînement et prédictions d'affluence</p>
        </div>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement du service ML..." />
      } @else {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Modèles ML</div>
            <div class="stat-value">{{ models().length }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Training Jobs</div>
            <div class="stat-value">{{ jobs().length }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Prédictions générées</div>
            <div class="stat-value">{{ predictions().length }}</div>
          </div>
        </div>

        <div class="two-cols">
          <div class="ce-card panel">
            <h3>Modèles ML ({{ models().length }})</h3>
            <form [formGroup]="modelForm" (ngSubmit)="createModel()" class="stack-form">
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Type</mat-label>
                  <mat-select formControlName="type">
                    <mat-option value="ATTENDANCE">ATTENDANCE</mat-option>
                    <mat-option value="RECOMMENDATION">RECOMMENDATION</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Version</mat-label>
                  <input matInput formControlName="version" />
                </mat-form-field>
              </div>
              <div class="form-grid">
                <mat-form-field appearance="outline">
                  <mat-label>Algorithme</mat-label>
                  <input matInput formControlName="algorithm" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Statut</mat-label>
                  <mat-select formControlName="status">
                    <mat-option value="ACTIVE">ACTIVE</mat-option>
                    <mat-option value="TRAINING">TRAINING</mat-option>
                    <mat-option value="ARCHIVED">ARCHIVED</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>
              <mat-form-field appearance="outline">
                <mat-label>Artifact path</mat-label>
                <input matInput formControlName="artifactPath" />
              </mat-form-field>
              <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="modelForm.invalid">
                Créer modèle
              </button>
            </form>

            <mat-divider style="margin: 16px 0" />

            @for (m of models(); track m.id) {
              <div class="list-row">
                <div>
                  <strong>{{ m.algorithm }}</strong> v{{ m.version }} ({{ m.type }})
                  <div class="muted">R2={{ m.metrics['R2'] ?? '—' }} • {{ m.artifactPath }}</div>
                </div>
                <div class="btn-row">
                  <app-status-badge [status]="m.status" />
                  @if (m.status !== 'ACTIVE') {
                    <button mat-button color="primary" (click)="activateModel(m.id)">Activer</button>
                  }
                  <button mat-icon-button color="warn" (click)="deleteModel(m.id)"><mat-icon>delete</mat-icon></button>
                </div>
              </div>
              <mat-divider />
            }
          </div>

          <div class="ce-card panel">
            <h3>Training Jobs ({{ jobs().length }})</h3>
            <form [formGroup]="jobForm" (ngSubmit)="createJob()" class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Type</mat-label>
                <mat-select formControlName="type">
                  <mat-option value="ATTENDANCE">ATTENDANCE</mat-option>
                  <mat-option value="RECOMMENDATION">RECOMMENDATION</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Statut initial</mat-label>
                <mat-select formControlName="status">
                  <mat-option value="QUEUED">QUEUED</mat-option>
                  <mat-option value="RUNNING">RUNNING</mat-option>
                  <mat-option value="SUCCEEDED">SUCCEEDED</mat-option>
                </mat-select>
              </mat-form-field>
              <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="jobForm.invalid" style="height: 54px">
                Lancer job
              </button>
            </form>

            <mat-divider style="margin: 16px 0" />

            @for (j of jobs(); track j.id) {
              <div class="list-row">
                <div>
                  <strong>Job #{{ j.id }} — {{ j.type }}</strong>
                  <div class="muted">Démarré : {{ j.startedAt | date: 'short' }}</div>
                </div>
                <div class="btn-row">
                  <app-status-badge [status]="j.status" />
                  <button mat-icon-button color="warn" (click)="deleteJob(j.id)"><mat-icon>delete</mat-icon></button>
                </div>
              </div>
              <mat-divider />
            }

            <div style="margin-top: 20px">
              <button mat-flat-button class="ce-btn-gradient" (click)="runPrediction()">
                <mat-icon>psychology</mat-icon>
                Tester une prédiction
              </button>
              @for (p of predictions(); track p.id) {
                <div class="pred-box">
                  <strong>Prédiction #{{ p.id }} ({{ p.modelVersion }})</strong> :
                  <code>{{ p.output | json }}</code>
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .two-cols {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
        gap: 20px;
      }
      .panel {
        padding: 22px;
      }
      .panel h3 {
        margin: 0 0 12px;
        font-size: 1.15rem;
      }
      .stack-form {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .list-row {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 10px 0;
      }
      .btn-row {
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .muted {
        font-size: 0.82rem;
        color: #64748b;
      }
      .pred-box {
        margin-top: 10px;
        padding: 10px 12px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        font-size: 0.85rem;
      }
    `,
  ],
})
export class MlDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly mlService = inject(MlService);
  private readonly notifications = inject(NotificationService);

  readonly loading = signal(true);
  readonly models = signal<MLModel[]>([]);
  readonly jobs = signal<TrainingJob[]>([]);
  readonly predictions = signal<Prediction[]>([]);

  readonly modelForm = this.fb.nonNullable.group({
    type: ['ATTENDANCE', Validators.required],
    version: ['1.1.0', Validators.required],
    algorithm: ['GradientBoosting', Validators.required],
    status: ['ACTIVE', Validators.required],
    artifactPath: ['models/attendance_v1_1.pkl', Validators.required],
  });

  readonly jobForm = this.fb.nonNullable.group({
    type: ['ATTENDANCE', Validators.required],
    status: ['QUEUED', Validators.required],
  });

  ngOnInit(): void {
    this.loadAll();
  }

  private loadAll(): void {
    this.loading.set(true);
    forkJoin({
      models: this.mlService.getAllModels().pipe(catchError(() => of([]))),
      jobs: this.mlService.getAllTrainingJobs().pipe(catchError(() => of([]))),
      predictions: this.mlService.getAllPredictions().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ models, jobs, predictions }) => {
        this.models.set(models);
        this.jobs.set(jobs);
        this.predictions.set(predictions);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  createModel(): void {
    if (this.modelForm.invalid) return;
    const raw = this.modelForm.getRawValue();
    this.mlService
      .createModel({ ...raw, metrics: { MAE: 3.9, RMSE: 5.1, R2: 0.91 } })
      .subscribe(() => {
        this.notifications.success('Modèle ML créé.');
        this.loadAll();
      });
  }

  activateModel(id: number): void {
    this.mlService.activateModel(id).subscribe(() => {
      this.notifications.success('Modèle activé.');
      this.loadAll();
    });
  }

  deleteModel(id: number): void {
    this.mlService.deleteModel(id).subscribe(() => {
      this.notifications.success('Modèle supprimé.');
      this.loadAll();
    });
  }

  createJob(): void {
    if (this.jobForm.invalid) return;
    this.mlService.createTrainingJob(this.jobForm.getRawValue()).subscribe(() => {
      this.notifications.success('Training job lancé.');
      this.loadAll();
    });
  }

  deleteJob(id: number): void {
    this.mlService.deleteTrainingJob(id).subscribe(() => {
      this.notifications.success('Training job supprimé.');
      this.loadAll();
    });
  }

  runPrediction(): void {
    const requestedBy = this.auth.currentUser()?.id ?? 'admin';
    this.mlService
      .createPrediction({
        modelVersion: '1.0.0',
        requestedBy,
        input: { capacity: 250, category: 'TECH' },
      })
      .subscribe(() => {
        this.notifications.success('Prédiction calculée.');
        this.loadAll();
      });
  }
}
