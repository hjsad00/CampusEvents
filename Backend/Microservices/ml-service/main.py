import json
import os
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Any, Dict, List, Optional

import joblib
import jwt
import numpy as np
import py_eureka_client.eureka_client as eureka_client
from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

PORT = int(os.getenv("PORT", "8086"))
EUREKA_SERVER = os.getenv("EUREKA_SERVER", "http://localhost:8761/eureka")
INSTANCE_IP = os.getenv("INSTANCE_IP", "127.0.0.1")

MODELS_DIR = os.getenv("MODELS_DIR", "models")
DATA_DIR = os.getenv("DATA_DIR", "data")
STATE_FILE = os.path.join(DATA_DIR, "state.json")

KEYCLOAK_JWKS_URL = os.getenv(
    "KEYCLOAK_JWKS_URL",
    "http://keycloak:8080/realms/CampusEvents/protocol/openid-connect/certs",
)
JWT_AUTH_ENABLED = os.getenv("JWT_AUTH_ENABLED", "true").strip().lower() in ("1", "true", "yes")

security_scheme = HTTPBearer(auto_error=False)
jwks_client = jwt.PyJWKClient(KEYCLOAK_JWKS_URL, cache_keys=True)

CATEGORIES = ["TECH", "SPORT", "CULTURE", "ART", "MUSIC", "ECOLOGY"]

CATEGORY_PROFILES: Dict[str, Dict[str, float]] = {
    "TECH": {"base_fill": 0.78, "weekend_delta": -0.05},
    "MUSIC": {"base_fill": 0.82, "weekend_delta": 0.08},
    "SPORT": {"base_fill": 0.74, "weekend_delta": 0.07},
    "CULTURE": {"base_fill": 0.65, "weekend_delta": 0.04},
    "ECOLOGY": {"base_fill": 0.58, "weekend_delta": -0.02},
    "ART": {"base_fill": 0.52, "weekend_delta": 0.05},
}

DAY_NAME_MAP: Dict[str, int] = {
    "MON": 0, "MONDAY": 0,
    "TUE": 1, "TUESDAY": 1,
    "WED": 2, "WEDNESDAY": 2,
    "THU": 3, "THURSDAY": 3,
    "FRI": 4, "FRIDAY": 4,
    "SAT": 5, "SATURDAY": 5,
    "SUN": 6, "SUNDAY": 6,
}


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
    algorithm: str = "RandomForestRegressor"
    status: str = Field(default="ACTIVE", description="TRAINING | ACTIVE | ARCHIVED | FAILED")
    metrics: Dict[str, float] = Field(default_factory=lambda: {"MAE": 0.0, "RMSE": 0.0, "R2": 0.0})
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


training_jobs_db: Dict[int, TrainingJob] = {}
models_db: Dict[int, MLModel] = {}
predictions_db: Dict[int, Prediction] = {}

job_seq = 0
model_seq = 0
pred_seq = 0


def _ensure_dirs() -> None:
    os.makedirs(MODELS_DIR, exist_ok=True)
    os.makedirs(DATA_DIR, exist_ok=True)


def _save_state() -> None:
    try:
        _ensure_dirs()
        payload = {
            "job_seq": job_seq,
            "model_seq": model_seq,
            "pred_seq": pred_seq,
            "training_jobs": [j.model_dump(mode="json") for j in training_jobs_db.values()],
            "models": [m.model_dump(mode="json") for m in models_db.values()],
            "predictions": [p.model_dump(mode="json") for p in predictions_db.values()],
        }
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
    except Exception:
        # Persistence is optional; do not fail API requests if disk is read-only.
        pass


def _load_state() -> bool:
    global job_seq, model_seq, pred_seq
    if not os.path.exists(STATE_FILE):
        return False
    try:
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        training_jobs_db.clear()
        models_db.clear()
        predictions_db.clear()
        for item in data.get("training_jobs", []):
            job = TrainingJob(**item)
            training_jobs_db[job.id] = job
        for item in data.get("models", []):
            model = MLModel(**item)
            models_db[model.id] = model
        for item in data.get("predictions", []):
            pred = Prediction(**item)
            predictions_db[pred.id] = pred
        job_seq = int(data.get("job_seq", max(training_jobs_db.keys(), default=0)))
        model_seq = int(data.get("model_seq", max(models_db.keys(), default=0)))
        pred_seq = int(data.get("pred_seq", max(predictions_db.keys(), default=0)))
        return len(models_db) > 0
    except Exception:
        return False


def encode_features(
    capacity: float,
    category: str,
    day_of_week: int,
    is_weekend: int,
    lead_days: float,
) -> np.ndarray:
    cat_upper = category.strip().upper()
    one_hot = [1.0 if cat_upper == c else 0.0 for c in CATEGORIES]
    return np.array(
        [float(capacity), float(is_weekend), float(day_of_week), float(lead_days), *one_hot],
        dtype=np.float64,
    )


def generate_attendance_dataset(n_samples: int = 800, seed: int = 42) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    X_rows: List[np.ndarray] = []
    y_rows: List[float] = []

    for _ in range(n_samples):
        capacity = int(rng.integers(30, 601))
        category = str(rng.choice(CATEGORIES))
        day_of_week = int(rng.integers(0, 7))
        is_weekend = 1 if day_of_week >= 5 else 0
        lead_days = int(rng.integers(1, 61))

        profile = CATEGORY_PROFILES[category]
        fill_rate = profile["base_fill"]
        if is_weekend:
            fill_rate += profile["weekend_delta"]
        fill_rate += 0.12 * (1.0 - np.exp(-lead_days / 15.0)) - 0.06
        fill_rate -= 0.04 * (capacity / 600.0)
        fill_rate += float(rng.normal(0.0, 0.045))
        fill_rate = float(np.clip(fill_rate, 0.10, 0.98))

        attendance = float(np.clip(round(capacity * fill_rate), 0, capacity))
        X_rows.append(encode_features(capacity, category, day_of_week, is_weekend, lead_days))
        y_rows.append(attendance)

    return np.vstack(X_rows), np.array(y_rows, dtype=np.float64)


def train_and_save_model(
    artifact_path: str,
    model_type: str = "ATTENDANCE",
    algorithm: str = "RandomForestRegressor",
    seed: int = 42,
) -> Dict[str, float]:
    parent = os.path.dirname(artifact_path)
    if parent:
        os.makedirs(parent, exist_ok=True)

    X, y = generate_attendance_dataset(n_samples=800, seed=seed)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=seed)

    if algorithm == "GradientBoostingRegressor":
        estimator = GradientBoostingRegressor(n_estimators=120, max_depth=4, random_state=seed)
    else:
        estimator = RandomForestRegressor(n_estimators=100, max_depth=12, random_state=seed)

    estimator.fit(X_train, y_train)
    y_pred = estimator.predict(X_test)

    metrics = {
        "MAE": round(float(mean_absolute_error(y_test, y_pred)), 3),
        "RMSE": round(float(np.sqrt(mean_squared_error(y_test, y_pred))), 3),
        "R2": round(float(r2_score(y_test, y_pred)), 3),
    }

    bundle = {
        "model": estimator,
        "type": model_type,
        "algorithm": algorithm,
        "categories": CATEGORIES,
        "metrics": metrics,
    }
    joblib.dump(bundle, artifact_path)
    return metrics


def _initialize_ml_state() -> None:
    global job_seq, model_seq
    _ensure_dirs()
    loaded = _load_state()

    if not loaded:
        default_artifact = os.path.join(MODELS_DIR, "attendance_v1.pkl")
        metrics = train_and_save_model(
            artifact_path=default_artifact,
            model_type="ATTENDANCE",
            algorithm="RandomForestRegressor",
            seed=42,
        )
        now = datetime.utcnow()
        job_seq = 1
        model_seq = 1
        training_jobs_db[1] = TrainingJob(
            id=1,
            type="ATTENDANCE",
            status="SUCCEEDED",
            startedAt=now,
            finishedAt=now,
        )
        models_db[1] = MLModel(
            id=1,
            type="ATTENDANCE",
            version="1.0.0",
            algorithm="RandomForestRegressor",
            status="ACTIVE",
            metrics=metrics,
            artifactPath=default_artifact.replace("\\", "/"),
        )
        _save_state()
        return

    # Ensure every persisted model's artifact exists on disk (e.g. fresh container)
    for m in models_db.values():
        if not os.path.exists(m.artifactPath):
            m.metrics = train_and_save_model(
                artifact_path=m.artifactPath,
                model_type=m.type,
                algorithm=m.algorithm,
                seed=42 + m.id,
            )
    _save_state()


def _parse_day_and_weekend(input_data: Dict[str, Any]) -> tuple[int, int]:
    raw_day = input_data.get("dayOfWeek")
    day_of_week = 2  # Default: Wednesday
    if isinstance(raw_day, (int, float)):
        day_of_week = int(raw_day) % 7
    elif isinstance(raw_day, str):
        stripped = raw_day.strip().upper()
        if stripped.isdigit():
            day_of_week = int(stripped) % 7
        elif stripped in DAY_NAME_MAP:
            day_of_week = DAY_NAME_MAP[stripped]

    if "isWeekend" in input_data:
        raw_wknd = input_data["isWeekend"]
        if isinstance(raw_wknd, bool):
            is_weekend = 1 if raw_wknd else 0
        elif isinstance(raw_wknd, (int, float)):
            is_weekend = 1 if raw_wknd > 0 else 0
        elif isinstance(raw_wknd, str):
            is_weekend = 1 if raw_wknd.strip().lower() in ("1", "true", "yes") else 0
        else:
            is_weekend = 1 if day_of_week >= 5 else 0
    else:
        is_weekend = 1 if day_of_week >= 5 else 0

    return day_of_week, is_weekend


def _resolve_model(model_version: str) -> MLModel:
    # 1. Exact version match with existing artifact
    for m in models_db.values():
        if m.version == model_version and m.status != "FAILED":
            return m
    # 2. Active model (prefer ATTENDANCE)
    for m in models_db.values():
        if m.status == "ACTIVE" and m.type == "ATTENDANCE":
            return m
    for m in models_db.values():
        if m.status == "ACTIVE":
            return m
    # 3. Any available model
    if models_db:
        return next(iter(models_db.values()))
    raise HTTPException(status_code=503, detail="Aucun modèle ML disponible")


def _compute_confidence(estimator: Any, X_input: np.ndarray, capacity: float, metrics: Dict[str, float]) -> float:
    if isinstance(estimator, RandomForestRegressor) and len(estimator.estimators_) > 0:
        tree_preds = np.array([float(tree.predict(X_input)[0]) for tree in estimator.estimators_])
        std = float(np.std(tree_preds))
        scale = max(capacity * 0.4, 1.0)
        return round(float(np.clip(1.0 - (std / scale), 0.55, 0.98)), 2)
    if isinstance(estimator, GradientBoostingRegressor):
        staged = list(estimator.staged_predict(X_input))
        if len(staged) >= 10:
            tail_preds = np.array([float(p[0]) for p in staged[-10:]])
            std = float(np.std(tail_preds))
            scale = max(capacity * 0.4, 1.0)
            r2 = float(metrics.get("R2", 0.85))
            return round(float(np.clip(0.5 * r2 + 0.5 * (1.0 - std / scale), 0.55, 0.98)), 2)
    r2 = float(metrics.get("R2", 0.85))
    return round(float(np.clip(r2, 0.55, 0.98)), 2)


def require_authenticated_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
) -> Dict[str, Any]:
    if not JWT_AUTH_ENABLED:
        return {"sub": "test-bypass", "roles": ["admin"]}
    if credentials is None or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Jeton Bearer requis")
    token = credentials.credentials
    try:
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
    except Exception as exc:
        raise HTTPException(status_code=401, detail=f"Jeton JWT invalide ou expiré : {exc}") from exc

    realm_access = claims.get("realm_access") or {}
    roles = realm_access.get("roles") if isinstance(realm_access, dict) else []
    if not isinstance(roles, list):
        roles = []
    return {"sub": claims.get("sub"), "roles": roles, "claims": claims}


def require_ml_writer(
    user: Dict[str, Any] = Depends(require_authenticated_user),
) -> Dict[str, Any]:
    roles = {str(r).removeprefix("ROLE_") for r in user.get("roles", [])}
    if not roles.intersection({"admin", "club_manager"}):
        raise HTTPException(status_code=403, detail="Accès refusé : rôle admin ou club_manager requis")
    return user


@asynccontextmanager
async def lifespan(app: FastAPI):
    _initialize_ml_state()
    await eureka_client.init_async(
        eureka_server=EUREKA_SERVER,
        app_name="ml-service",
        instance_port=PORT,
        instance_ip=INSTANCE_IP,
    )
    yield
    await eureka_client.stop_async()


app = FastAPI(title="ML Service - CampusEvents", version="1.0.0", lifespan=lifespan)


@app.get("/health")
def health():
    return {"status": "UP"}


@app.get("/api/ml/hello")
def hello(_user: Dict[str, Any] = Depends(require_authenticated_user)):
    return {"message": "Hello from ml-service"}


# --- TrainingJobs CRUD ---
@app.get("/api/ml/training-jobs", response_model=List[TrainingJob])
def list_training_jobs(_user: Dict[str, Any] = Depends(require_authenticated_user)):
    return list(training_jobs_db.values())


@app.get("/api/ml/training-jobs/{job_id}", response_model=TrainingJob)
def get_training_job(job_id: int, _user: Dict[str, Any] = Depends(require_authenticated_user)):
    if job_id not in training_jobs_db:
        raise HTTPException(status_code=404, detail="TrainingJob introuvable")
    return training_jobs_db[job_id]


@app.post("/api/ml/training-jobs", response_model=TrainingJob, status_code=201)
def create_training_job(payload: TrainingJobCreate, _user: Dict[str, Any] = Depends(require_ml_writer)):
    global job_seq, model_seq
    job_seq += 1
    started_at = datetime.utcnow()
    job_type = (payload.type or "ATTENDANCE").upper()

    try:
        model_seq += 1
        algorithm = "RandomForestRegressor" if job_seq % 2 == 1 else "GradientBoostingRegressor"
        prefix = "attendance" if job_type == "ATTENDANCE" else "recommendation"
        version = f"1.{job_seq}.0"
        artifact_path = os.path.join(MODELS_DIR, f"{prefix}_v1_{job_seq}.pkl").replace("\\", "/")

        metrics = train_and_save_model(
            artifact_path=artifact_path,
            model_type=job_type,
            algorithm=algorithm,
            seed=42 + job_seq,
        )

        # Archive previous ACTIVE models of the same type
        for existing in models_db.values():
            if existing.type == job_type and existing.status == "ACTIVE":
                existing.status = "ARCHIVED"

        models_db[model_seq] = MLModel(
            id=model_seq,
            type=job_type,
            version=version,
            algorithm=algorithm,
            status="ACTIVE",
            metrics=metrics,
            artifactPath=artifact_path,
        )

        job = TrainingJob(
            id=job_seq,
            type=job_type,
            status="SUCCEEDED",
            error=None,
            startedAt=started_at,
            finishedAt=datetime.utcnow(),
        )
    except Exception as exc:
        job = TrainingJob(
            id=job_seq,
            type=job_type,
            status="FAILED",
            error=str(exc),
            startedAt=started_at,
            finishedAt=datetime.utcnow(),
        )

    training_jobs_db[job_seq] = job
    _save_state()
    return job


@app.put("/api/ml/training-jobs/{job_id}", response_model=TrainingJob)
def update_training_job(
    job_id: int,
    payload: TrainingJobCreate,
    _user: Dict[str, Any] = Depends(require_ml_writer),
):
    if job_id not in training_jobs_db:
        raise HTTPException(status_code=404, detail="TrainingJob introuvable")
    existing = training_jobs_db[job_id]
    finished = datetime.utcnow() if payload.status in ("SUCCEEDED", "FAILED") else existing.finishedAt
    updated = TrainingJob(id=job_id, startedAt=existing.startedAt, finishedAt=finished, **payload.model_dump())
    training_jobs_db[job_id] = updated
    _save_state()
    return updated


@app.delete("/api/ml/training-jobs/{job_id}", status_code=204)
def delete_training_job(job_id: int, _user: Dict[str, Any] = Depends(require_ml_writer)):
    if job_id not in training_jobs_db:
        raise HTTPException(status_code=404, detail="TrainingJob introuvable")
    del training_jobs_db[job_id]
    _save_state()


# --- MLModels CRUD ---
@app.get("/api/ml/models", response_model=List[MLModel])
def list_models(_user: Dict[str, Any] = Depends(require_authenticated_user)):
    return list(models_db.values())


@app.get("/api/ml/models/{model_id}", response_model=MLModel)
def get_model(model_id: int, _user: Dict[str, Any] = Depends(require_authenticated_user)):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    return models_db[model_id]


@app.post("/api/ml/models", response_model=MLModel, status_code=201)
def create_model(payload: MLModelCreate, _user: Dict[str, Any] = Depends(require_ml_writer)):
    global model_seq
    model_seq += 1
    model = MLModel(id=model_seq, **payload.model_dump())
    models_db[model_seq] = model
    _save_state()
    return model


@app.put("/api/ml/models/{model_id}", response_model=MLModel)
def update_model(
    model_id: int,
    payload: MLModelCreate,
    _user: Dict[str, Any] = Depends(require_ml_writer),
):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    updated = MLModel(id=model_id, **payload.model_dump())
    models_db[model_id] = updated
    _save_state()
    return updated


@app.put("/api/ml/models/{model_id}/activate", response_model=MLModel)
def activate_model(model_id: int, _user: Dict[str, Any] = Depends(require_ml_writer)):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    target = models_db[model_id]
    for m in models_db.values():
        if m.type == target.type and m.id != model_id and m.status == "ACTIVE":
            m.status = "ARCHIVED"
    target.status = "ACTIVE"
    _save_state()
    return target


@app.delete("/api/ml/models/{model_id}", status_code=204)
def delete_model(model_id: int, _user: Dict[str, Any] = Depends(require_ml_writer)):
    if model_id not in models_db:
        raise HTTPException(status_code=404, detail="MLModel introuvable")
    del models_db[model_id]
    _save_state()


# --- Predictions CRUD ---
@app.get("/api/ml/predictions", response_model=List[Prediction])
def list_predictions(_user: Dict[str, Any] = Depends(require_authenticated_user)):
    return list(predictions_db.values())


@app.get("/api/ml/predictions/{prediction_id}", response_model=Prediction)
def get_prediction(prediction_id: int, _user: Dict[str, Any] = Depends(require_authenticated_user)):
    if prediction_id not in predictions_db:
        raise HTTPException(status_code=404, detail="Prediction introuvable")
    return predictions_db[prediction_id]


@app.post("/api/ml/predictions", response_model=Prediction, status_code=201)
def create_prediction(payload: PredictionCreate, _user: Dict[str, Any] = Depends(require_ml_writer)):
    global pred_seq
    pred_seq += 1

    selected_model = _resolve_model(payload.modelVersion)
    if not os.path.exists(selected_model.artifactPath):
        selected_model.metrics = train_and_save_model(
            artifact_path=selected_model.artifactPath,
            model_type=selected_model.type,
            algorithm=selected_model.algorithm,
            seed=42 + selected_model.id,
        )

    bundle = joblib.load(selected_model.artifactPath)
    estimator = bundle["model"]
    metrics = bundle.get("metrics", selected_model.metrics)

    input_data = payload.input or {}
    try:
        capacity = float(input_data.get("capacity", 100))
    except (TypeError, ValueError):
        capacity = 100.0
    capacity = max(0.0, capacity)

    category = str(input_data.get("category", "TECH")).strip().upper()
    day_of_week, is_weekend = _parse_day_and_weekend(input_data)
    try:
        lead_days = float(input_data.get("leadDays", 14))
    except (TypeError, ValueError):
        lead_days = 14.0
    lead_days = max(0.0, lead_days)

    X_input = encode_features(capacity, category, day_of_week, is_weekend, lead_days).reshape(1, -1)
    raw_pred = float(estimator.predict(X_input)[0])
    predicted_attendance = int(round(float(np.clip(raw_pred, 0.0, capacity))))
    fill_rate = round(predicted_attendance / capacity, 4) if capacity > 0 else 0.0
    confidence = _compute_confidence(estimator, X_input, capacity, metrics)

    if selected_model.type == "RECOMMENDATION":
        ranked = sorted(
            CATEGORIES,
            key=lambda c: CATEGORY_PROFILES[c]["base_fill"] + (0.15 if c == category else 0.0),
            reverse=True,
        )
        output: Dict[str, object] = {
            "recommendedCategories": ranked[:3],
            "topCategory": ranked[0],
            "predictedAttendance": predicted_attendance,
            "fillRate": fill_rate,
            "confidence": confidence,
        }
    else:
        output = {
            "predictedAttendance": predicted_attendance,
            "confidence": confidence,
            "fillRate": fill_rate,
        }

    pred = Prediction(
        id=pred_seq,
        output=output,
        createdAt=datetime.utcnow(),
        **payload.model_dump(),
    )
    predictions_db[pred_seq] = pred
    _save_state()
    return pred


@app.delete("/api/ml/predictions/{prediction_id}", status_code=204)
def delete_prediction(prediction_id: int, _user: Dict[str, Any] = Depends(require_ml_writer)):
    if prediction_id not in predictions_db:
        raise HTTPException(status_code=404, detail="Prediction introuvable")
    del predictions_db[prediction_id]
    _save_state()
