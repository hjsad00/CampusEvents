import os
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Dict, List, Optional
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import py_eureka_client.eureka_client as eureka_client

PORT = int(os.getenv("PORT", "8086"))
EUREKA_SERVER = os.getenv("EUREKA_SERVER", "http://localhost:8761/eureka")
INSTANCE_IP = os.getenv("INSTANCE_IP", "127.0.0.1")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await eureka_client.init_async(
        eureka_server=EUREKA_SERVER,
        app_name="ml-service",
        instance_port=PORT,
        instance_ip=INSTANCE_IP,
    )
    yield
    await eureka_client.stop_async()


app = FastAPI(title="ML Service - CampusEvents", version="1.0.0", lifespan=lifespan)


class TrainingJobCreate(BaseModel):
    type: str = Field(default="ATTENDANCE", description="RECOMMENDATION | ATTENDANCE")
    status: str = Field(default="QUEUED", description="QUEUED | RUNNING | SUCCEEDED | FAILED")
    error: Optional[str] = None


class TrainingJob(TrainingJobCreate):
    id: int
    startedAt: datetime
    finishedAt: Optional[datetime] = None


class MLModelCreate(BaseModel):
    type: str = Field(default="ATTENDANCE", description="RECOMMENDATION | ATTENDANCE")
    version: str = "1.0.0"
    algorithm: str = "RandomForest"
    status: str = Field(default="ACTIVE", description="TRAINING | ACTIVE | ARCHIVED | FAILED")
    metrics: Dict[str, float] = Field(default_factory=lambda: {"MAE": 4.2, "RMSE": 5.8, "R2": 0.87})
    artifactPath: str = "models/attendance_v1.pkl"


class MLModel(MLModelCreate):
    id: int


class PredictionCreate(BaseModel):
    modelVersion: str = "1.0.0"
    requestedBy: str = "club-manager-1"
    input: Dict[str, object] = Field(default_factory=dict)


class Prediction(PredictionCreate):
    id: int
    output: Dict[str, object]
    createdAt: datetime


training_jobs_db: Dict[int, TrainingJob] = {
    1: TrainingJob(id=1, type="ATTENDANCE", status="SUCCEEDED", startedAt=datetime.utcnow(), finishedAt=datetime.utcnow())
}
models_db: Dict[int, MLModel] = {
    1: MLModel(id=1, type="ATTENDANCE", version="1.0.0", algorithm="RandomForest", status="ACTIVE")
}
predictions_db: Dict[int, Prediction] = {}

job_seq = 1
model_seq = 1
pred_seq = 0


@app.get("/api/ml/hello")
def hello():
    return {"message": "Hello from ml-service"}


# --- TrainingJobs CRUD ---
@app.get("/api/ml/training-jobs", response_model=List[TrainingJob])
def list_training_jobs():
    return list(training_jobs_db.values())


@app.get("/api/ml/training-jobs/{job_id}", response_model=TrainingJob)
def get_training_job(job_id: int):
    if job_id not in training_jobs_db:
        raise HTTPException(status_code=404, detail="TrainingJob introuvable")
    return training_jobs_db[job_id]


@app.post("/api/ml/training-jobs", response_model=TrainingJob, status_code=201)
def create_training_job(payload: TrainingJobCreate):
    global job_seq
    job_seq += 1
    job = TrainingJob(id=job_seq, startedAt=datetime.utcnow(), **payload.model_dump())
    training_jobs_db[job_seq] = job
    return job


@app.put("/api/ml/training-jobs/{job_id}", response_model=TrainingJob)
def update_training_job(job_id: int, payload: TrainingJobCreate):
    if job_id not in training_jobs_db:
        raise HTTPException(status_code=404, detail="TrainingJob introuvable")
    existing = training_jobs_db[job_id]
    finished = datetime.utcnow() if payload.status in ("SUCCEEDED", "FAILED") else existing.finishedAt
    updated = TrainingJob(id=job_id, startedAt=existing.startedAt, finishedAt=finished, **payload.model_dump())
    training_jobs_db[job_id] = updated
    return updated


@app.delete("/api/ml/training-jobs/{job_id}", status_code=204)
def delete_training_job(job_id: int):
    if job_id not in training_jobs_db:
        raise HTTPException(status_code=404, detail="TrainingJob introuvable")
    del training_jobs_db[job_id]


# --- MLModels CRUD ---
@app.get("/api/ml/models", response_model=List[MLModel])
def list_models():
    return list(models_db.values())


@app.get("/api/ml/models/{model_id}", response_model=MLModel)
def get_model(model_id: int):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    return models_db[model_id]


@app.post("/api/ml/models", response_model=MLModel, status_code=201)
def create_model(payload: MLModelCreate):
    global model_seq
    model_seq += 1
    model = MLModel(id=model_seq, **payload.model_dump())
    models_db[model_seq] = model
    return model


@app.put("/api/ml/models/{model_id}", response_model=MLModel)
def update_model(model_id: int, payload: MLModelCreate):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    updated = MLModel(id=model_id, **payload.model_dump())
    models_db[model_id] = updated
    return updated


@app.put("/api/ml/models/{model_id}/activate", response_model=MLModel)
def activate_model(model_id: int):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    models_db[model_id].status = "ACTIVE"
    return models_db[model_id]


@app.delete("/api/ml/models/{model_id}", status_code=204)
def delete_model(model_id: int):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    del models_db[model_id]


# --- Predictions CRUD ---
@app.get("/api/ml/predictions", response_model=List[Prediction])
def list_predictions():
    return list(predictions_db.values())


@app.get("/api/ml/predictions/{prediction_id}", response_model=Prediction)
def get_prediction(prediction_id: int):
    if prediction_id not in predictions_db:
        raise HTTPException(status_code=404, detail="Prediction introuvable")
    return predictions_db[prediction_id]


@app.post("/api/ml/predictions", response_model=Prediction, status_code=201)
def create_prediction(payload: PredictionCreate):
    global pred_seq
    pred_seq += 1
    pred = Prediction(
        id=pred_seq,
        output={"predictedAttendance": 120, "confidence": 0.88},
        createdAt=datetime.utcnow(),
        **payload.model_dump(),
    )
    predictions_db[pred_seq] = pred
    return pred


@app.delete("/api/ml/predictions/{prediction_id}", status_code=204)
def delete_prediction(prediction_id: int):
    if prediction_id not in predictions_db:
        raise HTTPException(status_code=404, detail="Prediction introuvable")
    del predictions_db[prediction_id]
