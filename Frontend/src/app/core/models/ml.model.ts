export type MLType = 'RECOMMENDATION' | 'ATTENDANCE';
export type MLModelStatus = 'TRAINING' | 'ACTIVE' | 'ARCHIVED' | 'FAILED';
export type TrainingJobStatus = 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';

export interface MLModelCreate {
  type: MLType | string;
  version: string;
  algorithm: string;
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

export interface PredictionCreate {
  modelVersion: string;
  requestedBy: string;
  input: Record<string, unknown>;
}

export interface Prediction extends PredictionCreate {
  id: number;
  output: Record<string, unknown>;
  createdAt: string;
}
