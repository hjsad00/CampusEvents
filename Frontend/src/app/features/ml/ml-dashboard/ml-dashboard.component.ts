import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import {
  MLAlgorithm,
  MLCategory,
  MLModel,
  Prediction,
  TrainingJob,
} from '../../../core/models/ml.model';
import { MlService } from '../../../core/services/ml.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-ml-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    PercentPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDividerModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>IA / Machine Learning (ml-service)</h1>
          <p class="page-subtitle">
            Entraînement scikit-learn, gestion des modèles (.pkl) et prédiction dynamique de fréquentation
          </p>
        </div>
      </div>

      @if (loading()) {
        <app-page-loader label="Chargement du service ML..." />
      } @else {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Modèles ML</div>
            <div class="stat-value">{{ models().length }}</div>
            <div class="stat-sub">{{ activeModelsCount() }} actif(s)</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Training Jobs</div>
            <div class="stat-value">{{ jobs().length }}</div>
            <div class="stat-sub">{{ succeededJobsCount() }} réussi(s)</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Prédictions générées</div>
            <div class="stat-value">{{ predictions().length }}</div>
            <div class="stat-sub">Inférence temps réel</div>
          </div>
        </div>

        <!-- Simulateur de prédiction en direct -->
        <div class="ce-card panel pred-panel">
          <div class="panel-head">
            <div>
              <h3>Simulateur de prédiction (POST /api/ml/predictions)</h3>
              <p class="muted">
                Saisis les caractéristiques d'un événement pour estimer la participation et le taux de remplissage
              </p>
            </div>
          </div>

          <form [formGroup]="predictionForm" (ngSubmit)="runPrediction()" class="pred-form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Modèle / Version</mat-label>
              <mat-select formControlName="modelVersion">
                @for (m of models(); track m.id) {
                  <mat-option [value]="m.version">
                    v{{ m.version }} — {{ m.algorithm }} ({{ m.type }}) [{{ m.status }}]
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Catégorie</mat-label>
              <mat-select formControlName="category">
                @for (cat of categories; track cat) {
                  <mat-option [value]="cat">{{ cat }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Capacité salle</mat-label>
              <input matInput type="number" min="10" max="5000" formControlName="capacity" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Jour de la semaine</mat-label>
              <mat-select formControlName="dayOfWeek">
                @for (d of weekDays; track d.code) {
                  <mat-option [value]="d.code">{{ d.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Jours avant événement</mat-label>
              <input matInput type="number" min="0" max="365" formControlName="leadDays" />
            </mat-form-field>

            <button
              mat-flat-button
              class="ce-btn-gradient pred-submit"
              type="submit"
              [disabled]="predictionForm.invalid || predicting()"
            >
              <i class="fa-solid fa-brain"></i>
              {{ predicting() ? 'Calcul...' : 'Calculer la prédiction' }}
            </button>
          </form>

          @if (predictions().length > 0) {
            <mat-divider style="margin: 14px 0" />
            <div class="pred-list">
              @for (p of predictions(); track p.id) {
                <div class="pred-box">
                  <div class="pred-main">
                    <div class="pred-title">
                      <strong>Prédiction #{{ p.id }}</strong>
                      <span class="chip-soft">v{{ p.modelVersion }}</span>
                      <span class="muted">
                        Capacité : {{ p.input['capacity'] ?? '—' }} • Catégorie : {{ p.input['category'] ?? '—' }}
                        @if (p.input['dayOfWeek']) {
                          • Jour : {{ p.input['dayOfWeek'] }}
                        }
                        @if (p.input['leadDays'] !== undefined) {
                          • J-{{ p.input['leadDays'] }}
                        }
                      </span>
                    </div>

                    <div class="pred-kpis">
                      <span class="kpi-pill">
                        Participation : <strong>{{ p.output.predictedAttendance ?? '—' }}</strong>
                        @if (p.input['capacity']) {
                          / {{ p.input['capacity'] }}
                        }
                      </span>
                      @if (p.output.fillRate !== undefined) {
                        <span class="kpi-pill">
                          Remplissage : <strong>{{ p.output.fillRate | percent: '1.0-1' }}</strong>
                        </span>
                      }
                      @if (p.output.confidence !== undefined) {
                        <span class="kpi-pill">
                          Confiance : <strong>{{ p.output.confidence | percent: '1.0-0' }}</strong>
                        </span>
                      }
                      @if (p.output.topCategory) {
                        <span class="kpi-pill accent">
                          Top reco : <strong>{{ p.output.topCategory }}</strong>
                        </span>
                      }
                    </div>

                    @if (p.output.recommendedCategories?.length) {
                      <div class="muted" style="margin-top: 4px">
                        Catégories recommandées : {{ p.output.recommendedCategories!.join(' → ') }}
                      </div>
                    }
                  </div>

                  <button
                    mat-icon-button
                    class="ce-fa-icon-btn"
                    color="warn"
                    aria-label="Supprimer prédiction"
                    (click)="deletePrediction(p.id)"
                  >
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <div class="two-cols">
          <!-- Modèles ML -->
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
                  <mat-label>Algorithme scikit-learn</mat-label>
                  <mat-select formControlName="algorithm">
                    @for (algo of algorithms; track algo) {
                      <mat-option [value]="algo">{{ algo }}</mat-option>
                    }
                  </mat-select>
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
                <mat-label>Artifact path (.pkl)</mat-label>
                <input matInput formControlName="artifactPath" />
              </mat-form-field>
              <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="modelForm.invalid">
                Enregistrer modèle
              </button>
            </form>

            <mat-divider style="margin: 16px 0" />

            @for (m of models(); track m.id) {
              <div class="list-row">
                <div>
                  <strong>{{ m.algorithm }}</strong> v{{ m.version }} ({{ m.type }})
                  <div class="muted">
                    R²={{ m.metrics['R2'] !== undefined ? (m.metrics['R2'] | number: '1.2-3') : '—' }}
                    • MAE={{ m.metrics['MAE'] !== undefined ? (m.metrics['MAE'] | number: '1.1-3') : '—' }}
                    • RMSE={{ m.metrics['RMSE'] !== undefined ? (m.metrics['RMSE'] | number: '1.1-3') : '—' }}
                  </div>
                  <div class="muted">{{ m.artifactPath }}</div>
                </div>
                <div class="btn-row">
                  <app-status-badge [status]="m.status" />
                  @if (m.status !== 'ACTIVE') {
                    <button mat-button color="primary" (click)="activateModel(m.id)">Activer</button>
                  }
                  <button mat-icon-button class="ce-fa-icon-btn" color="warn" (click)="deleteModel(m.id)">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
              <mat-divider />
            }
          </div>

          <!-- Training Jobs -->
          <div class="ce-card panel">
            <h3>Training Jobs ({{ jobs().length }})</h3>
            <p class="muted" style="margin: 0 0 12px">
              Entraîne un vrai modèle scikit-learn (800 échantillons), calcule MAE/RMSE/R² et active le nouveau .pkl.
            </p>
            <form [formGroup]="jobForm" (ngSubmit)="createJob()" class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Type d'entraînement</mat-label>
                <mat-select formControlName="type">
                  <mat-option value="ATTENDANCE">ATTENDANCE</mat-option>
                  <mat-option value="RECOMMENDATION">RECOMMENDATION</mat-option>
                </mat-select>
              </mat-form-field>
              <button
                mat-flat-button
                class="ce-btn-gradient"
                type="submit"
                [disabled]="jobForm.invalid || training()"
                style="height: 54px"
              >
                <i class="fa-solid fa-play"></i>
                {{ training() ? 'Entraînement...' : 'Lancer entraînement' }}
              </button>
            </form>

            <mat-divider style="margin: 16px 0" />

            @for (j of jobs(); track j.id) {
              <div class="list-row">
                <div>
                  <strong>Job #{{ j.id }} — {{ j.type }}</strong>
                  <div class="muted">
                    Démarré : {{ j.startedAt | date: 'short' }}
                    @if (j.finishedAt) {
                      • Terminé : {{ j.finishedAt | date: 'short' }}
                    }
                  </div>
                  @if (j.error) {
                    <div class="err-text">{{ j.error }}</div>
                  }
                </div>
                <div class="btn-row">
                  <app-status-badge [status]="j.status" />
                  <button mat-icon-button class="ce-fa-icon-btn" color="warn" (click)="deleteJob(j.id)">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
              <mat-divider />
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .stat-sub {
        font-size: 0.8rem;
        color: #64748b;
        margin-top: 4px;
      }
      .pred-panel {
        margin-bottom: 20px;
      }
      .panel-head h3,
      .panel h3 {
        margin: 0 0 8px;
        font-size: 1.15rem;
      }
      .pred-form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
        gap: 12px;
        align-items: start;
        margin-top: 12px;
      }
      .pred-submit {
        height: 54px;
      }
      .two-cols {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
        gap: 20px;
      }
      .panel {
        padding: 22px;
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
        color: var(--ce-muted);
      }
      .err-text {
        font-size: 0.8rem;
        color: #f87171;
        margin-top: 2px;
      }
      .pred-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .pred-box {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        background: var(--ce-surface-soft);
        border: 1px solid var(--ce-border);
        border-radius: 12px;
        font-size: 0.85rem;
      }
      .pred-title {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .chip-soft {
        background: rgba(168, 85, 247, 0.22);
        color: #e9d5ff;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 0.75rem;
      }
      .pred-kpis {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 6px;
      }
      .kpi-pill {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid var(--ce-border);
        color: var(--ce-ink-soft);
        padding: 4px 10px;
        border-radius: 8px;
        font-size: 0.82rem;
      }
      .kpi-pill.accent {
        border-color: rgba(249, 115, 22, 0.45);
        background: rgba(249, 115, 22, 0.16);
        color: #fed7aa;
      }
    `,
  ],
})
export class MlDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly mlService = inject(MlService);
  private readonly notifications = inject(NotificationService);

  readonly algorithms: MLAlgorithm[] = ['RandomForestRegressor', 'GradientBoostingRegressor'];
  readonly categories: MLCategory[] = ['TECH', 'SPORT', 'CULTURE', 'ART', 'MUSIC', 'ECOLOGY'];
  readonly weekDays = [
    { code: 'MON', label: 'Lundi (MON)' },
    { code: 'TUE', label: 'Mardi (TUE)' },
    { code: 'WED', label: 'Mercredi (WED)' },
    { code: 'THU', label: 'Jeudi (THU)' },
    { code: 'FRI', label: 'Vendredi (FRI)' },
    { code: 'SAT', label: 'Samedi (SAT)' },
    { code: 'SUN', label: 'Dimanche (SUN)' },
  ];

  readonly loading = signal(true);
  readonly training = signal(false);
  readonly predicting = signal(false);
  readonly models = signal<MLModel[]>([]);
  readonly jobs = signal<TrainingJob[]>([]);
  readonly predictions = signal<Prediction[]>([]);

  readonly activeModelsCount = computed(
    () => this.models().filter((m) => m.status === 'ACTIVE').length
  );
  readonly succeededJobsCount = computed(
    () => this.jobs().filter((j) => j.status === 'SUCCEEDED').length
  );

  readonly predictionForm = this.fb.nonNullable.group({
    modelVersion: ['1.0.0', Validators.required],
    category: ['TECH' as MLCategory, Validators.required],
    capacity: [250, [Validators.required, Validators.min(10), Validators.max(5000)]],
    dayOfWeek: ['FRI', Validators.required],
    leadDays: [14, [Validators.required, Validators.min(0), Validators.max(365)]],
  });

  readonly modelForm = this.fb.nonNullable.group({
    type: ['ATTENDANCE', Validators.required],
    version: ['1.3.0', Validators.required],
    algorithm: ['RandomForestRegressor' as MLAlgorithm, Validators.required],
    status: ['ACTIVE', Validators.required],
    artifactPath: ['models/attendance_v1_3.pkl', Validators.required],
  });

  readonly jobForm = this.fb.nonNullable.group({
    type: ['ATTENDANCE', Validators.required],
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
        this.predictions.set([...predictions].reverse());

        const currentVersion = this.predictionForm.controls.modelVersion.value;
        if (models.length > 0 && !models.some((m) => m.version === currentVersion)) {
          const preferred =
            models.find((m) => m.status === 'ACTIVE' && m.type === 'ATTENDANCE') ??
            models.find((m) => m.status === 'ACTIVE') ??
            models[0];
          this.predictionForm.patchValue({ modelVersion: preferred.version });
        }

        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  createModel(): void {
    if (this.modelForm.invalid) return;
    const raw = this.modelForm.getRawValue();
    this.mlService
      .createModel({ ...raw, metrics: { MAE: 0, RMSE: 0, R2: 0 } })
      .subscribe(() => {
        this.notifications.success('Modèle ML enregistré.');
        this.loadAll();
      });
  }

  activateModel(id: number): void {
    this.mlService.activateModel(id).subscribe((activated) => {
      this.predictionForm.patchValue({ modelVersion: activated.version });
      this.notifications.success(`Modèle v${activated.version} activé.`);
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
    if (this.jobForm.invalid || this.training()) return;
    this.training.set(true);
    const { type } = this.jobForm.getRawValue();
    this.mlService.createTrainingJob({ type, status: 'QUEUED' }).subscribe({
      next: (job) => {
        this.training.set(false);
        this.notifications.success(`Training job #${job.id} terminé (${job.status}).`);
        this.loadAll();
      },
      error: () => this.training.set(false),
    });
  }

  deleteJob(id: number): void {
    this.mlService.deleteTrainingJob(id).subscribe(() => {
      this.notifications.success('Training job supprimé.');
      this.loadAll();
    });
  }

  runPrediction(): void {
    if (this.predictionForm.invalid || this.predicting()) return;
    this.predicting.set(true);
    const { modelVersion, category, capacity, dayOfWeek, leadDays } =
      this.predictionForm.getRawValue();
    const requestedBy = this.auth.currentUser()?.id ?? 'admin';

    this.mlService
      .createPrediction({
        modelVersion,
        requestedBy,
        input: {
          capacity: Number(capacity),
          category,
          dayOfWeek,
          leadDays: Number(leadDays),
        },
      })
      .subscribe({
        next: () => {
          this.predicting.set(false);
          this.notifications.success('Prédiction calculée.');
          this.loadAll();
        },
        error: () => this.predicting.set(false),
      });
  }

  deletePrediction(id: number): void {
    this.mlService.deletePrediction(id).subscribe(() => {
      this.notifications.success('Prédiction supprimée.');
      this.loadAll();
    });
  }
}
