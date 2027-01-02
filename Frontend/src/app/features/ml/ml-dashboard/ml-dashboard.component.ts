import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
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
import { Venue } from '../../../core/models/venue.model';
import { MlService } from '../../../core/services/ml.service';
import { NotificationService } from '../../../core/services/notification.service';
import { VenueService } from '../../../core/services/venue.service';
import { PageLoaderComponent } from '../../../shared/components/page-loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';

@Component({
  selector: 'app-ml-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    PercentPipe,
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    PageLoaderComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="ml-wrap">
      @if (loading()) {
        <app-page-loader label="Initialisation du moteur IA..." />
      } @else {
        <!-- OBJECTIVE KPI STRIP -->
        <div class="adm-mini-stats" style="margin-bottom: 18px">
          <div class="adm-mini-stat">
            <span>Modèle actif</span>
            <strong>{{ activeModelLabel() }}</strong>
          </div>
          <div class="adm-mini-stat">
            <span>Précision (R²)</span>
            <strong style="color: #4ade80">{{ activeR2() !== null ? (activeR2() | number: '1.2-2') : '—' }}</strong>
          </div>
          <div class="adm-mini-stat">
            <span>Simulations réalisées</span>
            <strong>{{ predictions().length }}</strong>
          </div>
          <div class="adm-mini-stat">
            <span>Taux moyen prévu</span>
            <strong style="color: #c084fc">{{ avgFillRate() | percent: '1.0-0' }}</strong>
          </div>
        </div>

        <!-- FULL-WIDTH EVENT SCENARIO SIMULATOR -->
        <section class="adm-panel">
          <div class="panel-head">
            <div>
              <h3><i class="fa-solid fa-sliders"></i> Simulateur d'affluence &amp; Dimensionnement</h3>
              <p class="muted">Configurez un scénario et cliquez sur « Estimer » pour afficher la recommandation IA en fenêtre.</p>
            </div>
            <button type="button" class="adm-glass-btn" (click)="showEngine.set(!showEngine())">
              <i class="fa-solid fa-gear"></i>
              {{ showEngine() ? 'Masquer moteur ML' : 'Modèles & Ré-entraînement' }}
            </button>
          </div>

          <form [formGroup]="predictionForm" (ngSubmit)="runPrediction()" class="sim-form">
            <div class="sim-grid-top">
              @if (venues().length > 0) {
                <div class="ce-filter-field">
                  <label for="mlVenuePreset">Salle du campus (optionnel)</label>
                  <div class="adm-field-box">
                    <i class="fa-solid fa-building"></i>
                    <select id="mlVenuePreset" [ngModel]="selectedVenueId()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="applyVenuePreset($event)">
                      <option [ngValue]="null">Capacité personnalisée</option>
                      @for (v of venues(); track v.id) {
                        <option [ngValue]="v.id">{{ v.name }} ({{ v.type }} • {{ v.capacity }} pl.)</option>
                      }
                    </select>
                  </div>
                </div>
              }

              <div class="ce-filter-field">
                <label for="mlCap">Capacité de la salle *</label>
                <div class="adm-field-box">
                  <i class="fa-solid fa-users"></i>
                  <input id="mlCap" type="number" min="10" max="5000" formControlName="capacity" (input)="selectedVenueId.set(null)" />
                </div>
              </div>

              <div class="ce-filter-field">
                <div class="adm-lbl-row">
                  <label for="mlLead">Annonce avant événement</label>
                  <span class="lead-badge">J-{{ predictionForm.value.leadDays }}</span>
                </div>
                <div class="range-box">
                  <input id="mlLead" type="range" min="0" max="90" formControlName="leadDays" class="ce-range" />
                </div>
              </div>

              <div class="ce-filter-field">
                <label for="mlModelSel">Modèle IA *</label>
                <div class="adm-field-box">
                  <i class="fa-solid fa-brain"></i>
                  <select id="mlModelSel" formControlName="modelVersion">
                    @for (m of models(); track m.id) {
                      <option [value]="m.version">v{{ m.version }} — {{ m.algorithm }} [{{ m.status }}]</option>
                    }
                  </select>
                </div>
              </div>
            </div>

            <div class="sim-grid-choices">
              <div class="ce-filter-field" style="margin: 0">
                <label>Catégorie d'événement *</label>
                <div class="cat-choice-grid">
                  @for (cat of categoryOptions; track cat.code) {
                    <button
                      type="button"
                      class="cat-choice-btn"
                      [class.active]="predictionForm.value.category === cat.code"
                      (click)="predictionForm.patchValue({ category: cat.code })"
                    >
                      <i [class]="cat.icon"></i>
                      <span>{{ cat.label }}</span>
                    </button>
                  }
                </div>
              </div>

              <div class="ce-filter-field" style="margin: 0">
                <label>Jour ciblé *</label>
                <div class="day-choice-row">
                  @for (d of weekDays; track d.code) {
                    <button
                      type="button"
                      class="day-pill"
                      [class.active]="predictionForm.value.dayOfWeek === d.code"
                      (click)="predictionForm.patchValue({ dayOfWeek: d.code })"
                    >
                      {{ d.short }}
                    </button>
                  }
                </div>
                <button mat-flat-button class="ce-btn-gradient sim-btn" type="submit" [disabled]="predictionForm.invalid || predicting()">
                  <i [class]="predicting() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-wand-magic-sparkles'"></i>
                  {{ predicting() ? 'Analyse en cours...' : 'Estimer la fréquentation' }}
                </button>
              </div>
            </div>
          </form>
        </section>

        <!-- SCENARIO COMPARISON HISTORY -->
        @if (predictions().length > 0) {
          <section class="adm-panel" style="margin-top: 18px">
            <div class="panel-head">
              <div>
                <h3><i class="fa-solid fa-clock-rotate-left"></i> Historique des simulations ({{ predictions().length }})</h3>
                <p class="muted">Cliquez sur une ligne pour revoir sa recommandation détaillée en fenêtre.</p>
              </div>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Scénario</th>
                    <th>Capacité</th>
                    <th>Participation prévue</th>
                    <th>Remplissage</th>
                    <th>Confiance</th>
                    <th>Modèle</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of predictions().slice(0, 10); track p.id) {
                    <tr class="click-row" (click)="openResultModal(p)">
                      <td>
                        <strong>{{ p.input['category'] ?? '—' }}</strong>
                        <div class="muted">{{ p.input['dayOfWeek'] ?? '—' }} • J-{{ p.input['leadDays'] ?? 0 }}</div>
                      </td>
                      <td>{{ p.input['capacity'] ?? '—' }} pl.</td>
                      <td><strong>{{ p.output.predictedAttendance ?? '—' }}</strong> participants</td>
                      <td>
                        <div>{{ (p.output.fillRate ?? 0) | percent: '1.0-1' }}</div>
                        <div class="mini-bar"><div class="mini-fill" [style.width.%]="(p.output.fillRate ?? 0) * 100"></div></div>
                      </td>
                      <td>{{ (p.output.confidence ?? 0) | percent: '1.0-0' }}</td>
                      <td><span class="tag-mini">v{{ p.modelVersion }}</span></td>
                      <td class="btn-row">
                        <button type="button" class="icon-act" (click)="$event.stopPropagation(); openResultModal(p)" title="Voir résultat">
                          <i class="fa-regular fa-eye"></i>
                        </button>
                        <button type="button" class="icon-act danger" (click)="$event.stopPropagation(); deletePrediction(p.id)" title="Supprimer">
                          <i class="fa-solid fa-trash"></i>
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- OPTIONAL ENGINE & TRAINING CONSOLE -->
        @if (showEngine()) {
          <div class="engine-grid">
            <section class="adm-panel">
              <h3><i class="fa-solid fa-cubes"></i> Modèles scikit-learn ({{ models().length }})</h3>
              <form [formGroup]="modelForm" (ngSubmit)="createModel()" class="form-grid-2" style="margin-bottom: 12px">
                <div class="adm-field-box">
                  <i class="fa-solid fa-code-branch"></i>
                  <input formControlName="version" placeholder="Version (ex: 1.4.0)" />
                </div>
                <div class="adm-field-box">
                  <i class="fa-solid fa-microchip"></i>
                  <select formControlName="algorithm">
                    @for (algo of algorithms; track algo) {
                      <option [value]="algo">{{ algo }}</option>
                    }
                  </select>
                </div>
                <div class="adm-field-box">
                  <i class="fa-solid fa-bullseye"></i>
                  <select formControlName="type">
                    <option value="ATTENDANCE">ATTENDANCE</option>
                    <option value="RECOMMENDATION">RECOMMENDATION</option>
                  </select>
                </div>
                <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="modelForm.invalid">
                  <i class="fa-solid fa-plus"></i> Ajouter modèle
                </button>
              </form>

              @for (m of models(); track m.id) {
                <div class="eng-row">
                  <div>
                    <strong>{{ m.algorithm }}</strong> <span class="tag-mini">v{{ m.version }}</span>
                    <div class="muted">R²={{ m.metrics['R2'] | number: '1.2-3' }} • MAE={{ m.metrics['MAE'] | number: '1.1-2' }}</div>
                  </div>
                  <div class="btn-row">
                    <app-status-badge [status]="m.status" />
                    @if (m.status !== 'ACTIVE') {
                      <button mat-stroked-button class="btn-sm" (click)="activateModel(m.id)">Activer</button>
                    }
                    <button type="button" class="icon-act danger" (click)="deleteModel(m.id)"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              }
            </section>

            <section class="adm-panel">
              <h3><i class="fa-solid fa-dumbbell"></i> Ré-entraînement automatique ({{ jobs().length }})</h3>
              <form [formGroup]="jobForm" (ngSubmit)="createJob()" class="form-grid-2" style="margin-bottom: 12px">
                <div class="adm-field-box">
                  <i class="fa-solid fa-layer-group"></i>
                  <select formControlName="type">
                    <option value="ATTENDANCE">ATTENDANCE</option>
                    <option value="RECOMMENDATION">RECOMMENDATION</option>
                  </select>
                </div>
                <button mat-flat-button class="ce-btn-gradient" type="submit" [disabled]="training()">
                  <i [class]="training() ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-play'"></i>
                  {{ training() ? 'Entraînement...' : 'Ré-entraîner (.pkl)' }}
                </button>
              </form>

              @for (j of jobs().slice(0, 5); track j.id) {
                <div class="eng-row">
                  <div>
                    <strong>Job #{{ j.id }} — {{ j.type }}</strong>
                    <div class="muted">{{ j.startedAt | date: 'short' }}</div>
                  </div>
                  <div class="btn-row">
                    <app-status-badge [status]="j.status" />
                    <button type="button" class="icon-act danger" (click)="deleteJob(j.id)"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              }
            </section>
          </div>
        }
      }

      <!-- ================= PREDICTION RESULT POPUP MODAL ================= -->
      @if (activeResult(); as lp) {
        <div class="adm-modal-backdrop" (click)="closeResultModal()" (keyup.escape)="closeResultModal()">
          <div class="adm-modal result-modal" (click)="$event.stopPropagation()">
            <div class="adm-modal-head">
              <div class="adm-modal-title-group">
                <span class="modal-badge-ic"><i class="fa-solid fa-chart-pie"></i></span>
                <div>
                  <h3>Résultat de l'estimation IA</h3>
                  <p class="adm-modal-sub">{{ lp.input['category'] ?? '—' }} • {{ lp.input['dayOfWeek'] ?? '—' }} • J-{{ lp.input['leadDays'] ?? 0 }} • Modèle v{{ lp.modelVersion }}</p>
                </div>
              </div>
              <button type="button" class="adm-modal-close" (click)="closeResultModal()" aria-label="Fermer">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div class="modal-result-body">
              <div class="gauge-wrap">
                <div class="gauge-ring" [style.background]="gaugeBackground(lp)">
                  <div class="gauge-inner">
                    <strong>{{ (lp.output.fillRate ?? 0) | percent: '1.0-0' }}</strong>
                    <span>Remplissage</span>
                  </div>
                </div>

                <div class="gauge-metrics">
                  <div class="gm-row">
                    <small>Participation prévue</small>
                    <strong>{{ lp.output.predictedAttendance ?? '—' }} / {{ lp.input['capacity'] ?? '—' }}</strong>
                  </div>
                  <div class="gm-row">
                    <small>Indice de confiance</small>
                    <strong>{{ (lp.output.confidence ?? 0) | percent: '1.0-0' }}</strong>
                  </div>
                  <div class="gm-row">
                    <small>Capacité testée</small>
                    <strong>{{ lp.input['capacity'] ?? '—' }} places</strong>
                  </div>
                </div>
              </div>

              <div class="advice-box" [class]="adviceTone(lp)">
                <i [class]="adviceIcon(lp)"></i>
                <div>
                  <strong>{{ adviceTitle(lp) }}</strong>
                  <p>{{ adviceText(lp) }}</p>
                </div>
              </div>

              @if (suggestedVenuesFor(lp).length > 0) {
                <div class="venue-sug">
                  <small>Salles du campus adaptées à cette prévision :</small>
                  <div class="sug-pills">
                    @for (sv of suggestedVenuesFor(lp); track sv.id) {
                      <span class="sug-pill"><i class="fa-solid fa-door-open"></i> {{ sv.name }} ({{ sv.capacity }} pl.)</span>
                    }
                  </div>
                </div>
              }

              @if (lp.output.recommendedCategories?.length) {
                <div class="venue-sug">
                  <small>Catégories recommandées :</small>
                  <div class="sug-pills">
                    @for (rc of lp.output.recommendedCategories!; track rc) {
                      <span class="sug-pill accent">{{ rc }}</span>
                    }
                  </div>
                </div>
              }
            </div>

            <div class="modal-actions">
              <button mat-flat-button class="ce-btn-gradient" type="button" (click)="closeResultModal()">
                Fermer
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .panel-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
      .panel-head h3 { margin: 0; }
      .adm-panel h3 { display: flex; align-items: center; gap: 8px; }
      .adm-panel h3 i { color: #c084fc; }
      .muted { margin: 3px 0 0; font-size: 0.82rem; color: var(--ce-muted); }
      .sim-form { display: flex; flex-direction: column; gap: 14px; }
      .sim-grid-top { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
      .sim-grid-choices { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 16px; align-items: end; }
      .cat-choice-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; }
      .cat-choice-btn {
        height: 40px; padding: 0 12px; border-radius: 11px; border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.04); color: #cbd5e1; font-family: inherit;
        font-size: 0.8rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
        transition: all 0.16s ease;
      }
      .cat-choice-btn:hover { border-color: rgba(168, 85, 247, 0.5); color: #ffffff; }
      .cat-choice-btn.active { background: var(--ce-gradient); border-color: transparent; color: #ffffff; box-shadow: 0 6px 16px rgba(168, 85, 247, 0.34); }
      .day-choice-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 7px; margin-bottom: 12px; }
      .day-pill {
        height: 36px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.04); color: #cbd5e1; font-family: inherit;
        font-size: 0.76rem; font-weight: 700; cursor: pointer; transition: all 0.15s ease;
      }
      .day-pill.active { background: var(--ce-gradient); border-color: transparent; color: #ffffff; box-shadow: 0 4px 14px rgba(168, 85, 247, 0.35); }
      .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .range-box { height: 42px; padding: 0 12px; border-radius: 12px; background: rgba(12, 16, 29, 0.72); border: 1px solid var(--ce-border); display: flex; align-items: center; }
      .lead-badge { padding: 1px 8px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: rgba(168, 85, 247, 0.22); color: #e9d5ff; }
      .ce-range { width: 100%; accent-color: #a855f7; cursor: pointer; }
      .sim-btn { width: 100%; height: 42px; font-size: 0.92rem !important; }
      .click-row { cursor: pointer; }
      .result-modal { max-width: 560px; }
      .modal-result-body { display: flex; flex-direction: column; gap: 16px; }
      .modal-actions { display: flex; justify-content: flex-end; margin-top: 18px; }
      .gauge-wrap { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; padding: 14px; border-radius: 14px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); }
      .gauge-ring { width: 124px; height: 124px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 0 26px rgba(168, 85, 247, 0.24); }
      .gauge-inner { width: 86px; height: 86px; border-radius: 50%; background: #12182d; border: 1px solid rgba(255, 255, 255, 0.14); display: flex; flex-direction: column; align-items: center; justify-content: center; }
      .gauge-inner strong { font-size: 1.45rem; color: #ffffff; line-height: 1.1; }
      .gauge-inner span { font-size: 0.7rem; color: #94a3b8; }
      .gauge-metrics { flex: 1; min-width: 170px; display: flex; flex-direction: column; gap: 8px; }
      .gm-row { padding: 8px 12px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .gm-row small { font-size: 0.76rem; color: #94a3b8; }
      .gm-row strong { font-size: 0.88rem; color: #ffffff; }
      .advice-box { display: flex; gap: 12px; align-items: flex-start; padding: 13px 14px; border-radius: 14px; font-size: 0.84rem; }
      .advice-box strong { display: block; margin-bottom: 3px; }
      .advice-box p { margin: 0; line-height: 1.45; }
      .advice-box.good { background: rgba(34, 197, 94, 0.14); border: 1px solid rgba(74, 222, 128, 0.32); color: #bbf7d0; }
      .advice-box.warn { background: rgba(249, 115, 22, 0.14); border: 1px solid rgba(251, 146, 60, 0.35); color: #fed7aa; }
      .advice-box.info { background: rgba(96, 165, 250, 0.14); border: 1px solid rgba(147, 197, 253, 0.32); color: #bfdbfe; }
      .venue-sug small { display: block; font-size: 0.76rem; color: #94a3b8; margin-bottom: 6px; }
      .sug-pills { display: flex; flex-wrap: wrap; gap: 7px; }
      .sug-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 0.74rem; font-weight: 600; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); color: #e2e8f0; }
      .sug-pill.accent { background: rgba(168, 85, 247, 0.2); border-color: rgba(168, 85, 247, 0.4); color: #f3e8ff; }
      .mini-bar { height: 5px; width: 88px; border-radius: 999px; background: rgba(255, 255, 255, 0.1); overflow: hidden; margin-top: 4px; }
      .mini-fill { height: 100%; background: var(--ce-gradient); }
      .tag-mini { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; background: rgba(168, 85, 247, 0.2); color: #e9d5ff; }
      .icon-act { width: 30px; height: 30px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: #c084fc; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
      .icon-act.danger { color: #f87171; }
      .engine-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px; margin-top: 18px; }
      .eng-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--ce-border-soft); }
      .btn-row { display: flex; gap: 6px; align-items: center; }
      .btn-sm { height: 30px !important; font-size: 0.78rem !important; }
      @media (max-width: 960px) { .sim-grid-choices { grid-template-columns: 1fr; } }
    `,
  ],
})
export class MlDashboardComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly mlService = inject(MlService);
  private readonly venueService = inject(VenueService);
  private readonly notifications = inject(NotificationService);

  readonly algorithms: MLAlgorithm[] = ['RandomForestRegressor', 'GradientBoostingRegressor'];
  readonly categoryOptions: { code: MLCategory; label: string; icon: string }[] = [
    { code: 'TECH', label: 'Tech', icon: 'fa-solid fa-laptop-code' },
    { code: 'SPORT', label: 'Sport', icon: 'fa-solid fa-futbol' },
    { code: 'CULTURE', label: 'Culture', icon: 'fa-solid fa-masks-theater' },
    { code: 'ART', label: 'Art', icon: 'fa-solid fa-palette' },
    { code: 'MUSIC', label: 'Musique', icon: 'fa-solid fa-music' },
    { code: 'ECOLOGY', label: 'Écologie', icon: 'fa-solid fa-leaf' },
  ];
  readonly weekDays = [
    { code: 'MON', short: 'LUN' },
    { code: 'TUE', short: 'MAR' },
    { code: 'WED', short: 'MER' },
    { code: 'THU', short: 'JEU' },
    { code: 'FRI', short: 'VEN' },
    { code: 'SAT', short: 'SAM' },
    { code: 'SUN', short: 'DIM' },
  ];

  readonly loading = signal(true);
  readonly training = signal(false);
  readonly predicting = signal(false);
  readonly showEngine = signal(false);
  readonly selectedVenueId = signal<number | null>(null);
  readonly activeResult = signal<Prediction | null>(null);

  readonly models = signal<MLModel[]>([]);
  readonly jobs = signal<TrainingJob[]>([]);
  readonly predictions = signal<Prediction[]>([]);
  readonly venues = signal<Venue[]>([]);

  readonly activeModel = computed(
    () =>
      this.models().find((m) => m.status === 'ACTIVE' && m.type === 'ATTENDANCE') ??
      this.models().find((m) => m.status === 'ACTIVE') ??
      this.models()[0] ??
      null
  );
  readonly activeModelLabel = computed(() => {
    const m = this.activeModel();
    return m ? `v${m.version}` : '—';
  });
  readonly activeR2 = computed(() => this.activeModel()?.metrics?.['R2'] ?? null);

  readonly avgFillRate = computed(() => {
    const list = this.predictions().filter((p) => typeof p.output.fillRate === 'number');
    if (list.length === 0) return 0;
    return list.reduce((acc, p) => acc + (p.output.fillRate ?? 0), 0) / list.length;
  });

  readonly predictionForm = this.fb.nonNullable.group({
    modelVersion: ['1.0.0', Validators.required],
    category: ['TECH' as MLCategory, Validators.required],
    capacity: [250, [Validators.required, Validators.min(10), Validators.max(5000)]],
    dayOfWeek: ['FRI', Validators.required],
    leadDays: [14, [Validators.required, Validators.min(0), Validators.max(365)]],
  });

  readonly modelForm = this.fb.nonNullable.group({
    type: ['ATTENDANCE', Validators.required],
    version: ['1.4.0', Validators.required],
    algorithm: ['RandomForestRegressor' as MLAlgorithm, Validators.required],
    status: ['ACTIVE', Validators.required],
    artifactPath: ['models/attendance_v1_4.pkl', Validators.required],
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
      venues: this.venueService.getAllVenues().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ models, jobs, predictions, venues }) => {
        this.models.set(models);
        this.jobs.set(jobs);
        this.predictions.set([...predictions].reverse());
        this.venues.set(venues.filter((v) => (v.status ?? 'ACTIVE') === 'ACTIVE'));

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

  openResultModal(prediction: Prediction): void {
    this.activeResult.set(prediction);
  }

  closeResultModal(): void {
    this.activeResult.set(null);
  }

  applyVenuePreset(venueId: number | null): void {
    this.selectedVenueId.set(venueId);
    const v = this.venues().find((item) => item.id === venueId);
    if (v) {
      this.predictionForm.patchValue({ capacity: v.capacity });
    }
  }

  gaugeBackground(p: Prediction): string {
    const pct = Math.max(0, Math.min(100, Math.round((p.output.fillRate ?? 0) * 100)));
    return `conic-gradient(#a855f7 0% ${Math.round(pct * 0.6)}%, #f97316 ${pct}%, rgba(255,255,255,0.08) ${pct}% 100%)`;
  }

  adviceTone(p: Prediction): string {
    const r = p.output.fillRate ?? 0;
    if (r >= 0.88) return 'warn';
    if (r >= 0.58) return 'good';
    return 'info';
  }

  adviceIcon(p: Prediction): string {
    const r = p.output.fillRate ?? 0;
    if (r >= 0.88) return 'fa-solid fa-triangle-exclamation';
    if (r >= 0.58) return 'fa-solid fa-circle-check';
    return 'fa-solid fa-lightbulb';
  }

  adviceTitle(p: Prediction): string {
    const r = p.output.fillRate ?? 0;
    if (r >= 0.88) return 'Risque de saturation';
    if (r >= 0.58) return 'Dimensionnement idéal';
    return 'Marge disponible';
  }

  adviceText(p: Prediction): string {
    const r = p.output.fillRate ?? 0;
    if (r >= 0.88) return 'Forte demande prévue : envisagez un espace plus vaste ou activez la liste d’attente.';
    if (r >= 0.58) return 'La capacité sélectionnée correspond de manière optimale à l’affluence estimée.';
    return 'Envisagez une salle plus compacte ou ouvrez la communication plus tôt pour stimuler les inscriptions.';
  }

  suggestedVenuesFor(p: Prediction): Venue[] {
    const predicted = p.output.predictedAttendance;
    if (!predicted) return [];
    return this.venues()
      .filter((v) => v.capacity >= predicted && v.capacity <= predicted * 1.65)
      .slice(0, 3);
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
        this.notifications.success(`Ré-entraînement terminé (#${job.id}).`);
        this.loadAll();
      },
      error: () => this.training.set(false),
    });
  }

  deleteJob(id: number): void {
    this.mlService.deleteTrainingJob(id).subscribe(() => {
      this.notifications.success('Job supprimé.');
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
        next: (created) => {
          this.predicting.set(false);
          this.activeResult.set(created);
          this.notifications.success('Estimation IA générée avec succès.');
          this.loadAll();
        },
        error: () => this.predicting.set(false),
      });
  }

  deletePrediction(id: number): void {
    if (this.activeResult()?.id === id) {
      this.activeResult.set(null);
    }
    this.mlService.deletePrediction(id).subscribe(() => {
      this.notifications.success('Simulation supprimée.');
      this.loadAll();
    });
  }
}
