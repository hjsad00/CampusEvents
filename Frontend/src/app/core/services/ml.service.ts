import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { GatewayFallbackResponse } from '../models/gateway.model';
import {
  MLModel,
  MLModelCreate,
  Prediction,
  PredictionCreate,
  TrainingJob,
  TrainingJobCreate,
} from '../models/ml.model';
import { API_BASE_URL } from './api-base';

@Injectable({ providedIn: 'root' })
export class MlService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/ml`;

  // --- Models ---
  getAllModels(): Observable<MLModel[]> {
    return this.http
      .get<MLModel[] | GatewayFallbackResponse>(`${this.baseUrl}/models`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createModel(payload: MLModelCreate): Observable<MLModel> {
    return this.http.post<MLModel>(`${this.baseUrl}/models`, payload);
  }

  updateModel(id: number, payload: MLModelCreate): Observable<MLModel> {
    return this.http.put<MLModel>(`${this.baseUrl}/models/${id}`, payload);
  }

  activateModel(id: number): Observable<MLModel> {
    return this.http.put<MLModel>(`${this.baseUrl}/models/${id}/activate`, {});
  }

  deleteModel(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/models/${id}`);
  }

  // --- Training Jobs ---
  getAllTrainingJobs(): Observable<TrainingJob[]> {
    return this.http
      .get<TrainingJob[] | GatewayFallbackResponse>(`${this.baseUrl}/training-jobs`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createTrainingJob(payload: TrainingJobCreate): Observable<TrainingJob> {
    return this.http.post<TrainingJob>(`${this.baseUrl}/training-jobs`, payload);
  }

  updateTrainingJob(id: number, payload: TrainingJobCreate): Observable<TrainingJob> {
    return this.http.put<TrainingJob>(`${this.baseUrl}/training-jobs/${id}`, payload);
  }

  deleteTrainingJob(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/training-jobs/${id}`);
  }

  // --- Predictions ---
  getAllPredictions(): Observable<Prediction[]> {
    return this.http
      .get<Prediction[] | GatewayFallbackResponse>(`${this.baseUrl}/predictions`)
      .pipe(map((res) => (Array.isArray(res) ? res : [])));
  }

  createPrediction(payload: PredictionCreate): Observable<Prediction> {
    return this.http.post<Prediction>(`${this.baseUrl}/predictions`, payload);
  }

  deletePrediction(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/predictions/${id}`);
  }
}
