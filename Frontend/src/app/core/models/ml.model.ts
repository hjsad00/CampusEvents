export type MLType = 'RECOMMENDATION' | 'ATTENDANCE';
export type MLAlgorithm = 'RandomForestRegressor' | 'GradientBoostingRegressor';
export type MLModelStatus = 'TRAINING' | 'ACTIVE' | 'ARCHIVED' | 'FAILED';
export type TrainingJobStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
export type MLCategory = 'TECH' | 'SPORT' | 'CULTURE' | 'ART' | 'MUSIC' | 'ECOLOGY';

export interface MLModelCreate {
  type: MLType | string;
  version: string;
  algorithm: MLAlgorithm | string;
  status: MLModelStatus | string;
  metrics: Record<string, number>;
  artifactPath: string;
}

export interface MLModel extends MLModelCreate {
  id: number;
}

export interface TrainingJobCreate {
  type: MLType | string;
  status: TrainingJobStatus | string;
  error?: string | null;
}

export interface TrainingJob extends TrainingJobCreate {
  id: number;
  startedAt: string;
  finishedAt?: string | null;
}

export interface PredictionOutput {
  predictedAttendance?: number;
  confidence?: number;
  fillRate?: number;
  recommendedCategories?: string[];
  topCategory?: string;
  [key: string]: unknown;
}

export interface PredictionCreate {
  modelVersion: string;
  requestedBy: string;
  input: Record<string, unknown>;
}

export interface Prediction extends PredictionCreate {
  id: number;
  output: PredictionOutput;
  createdAt: string;
}
