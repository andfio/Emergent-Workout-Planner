from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ============= MODELS =============

class Exercise(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    muscle_group: str  # petto, schiena, gambe, spalle, braccia, core
    description: Optional[str] = ""
    is_custom: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class ExerciseCreate(BaseModel):
    name: str
    muscle_group: str
    description: Optional[str] = ""


class RoutineExercise(BaseModel):
    exercise_id: str
    exercise_name: str
    muscle_group: str
    target_sets: int = 3
    target_reps: str = "10"
    rest_seconds: int = 90


class Routine(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = ""
    exercises: List[RoutineExercise] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class RoutineCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    exercises: List[RoutineExercise] = []


class RoutineUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    exercises: Optional[List[RoutineExercise]] = None


class CompletedSet(BaseModel):
    weight: float = 0
    reps: int = 0
    completed: bool = True


class CompletedExercise(BaseModel):
    exercise_id: str
    exercise_name: str
    muscle_group: str
    sets: List[CompletedSet] = []
    notes: Optional[str] = ""


class WorkoutSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    routine_id: Optional[str] = None
    routine_name: str
    exercises: List[CompletedExercise] = []
    duration_seconds: int = 0
    started_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    completed_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class WorkoutSessionCreate(BaseModel):
    routine_id: Optional[str] = None
    routine_name: str
    exercises: List[CompletedExercise] = []
    duration_seconds: int = 0
    started_at: Optional[str] = None


# ============= PREDEFINED EXERCISES =============

PREDEFINED_EXERCISES = [
    # Petto
    {"name": "Panca Piana", "muscle_group": "petto", "description": "Esercizio fondamentale per il petto con bilanciere"},
    {"name": "Panca Inclinata Manubri", "muscle_group": "petto", "description": "Mira alla parte alta del petto"},
    {"name": "Panca Declinata", "muscle_group": "petto", "description": "Mira alla parte bassa del petto"},
    {"name": "Croci ai Cavi", "muscle_group": "petto", "description": "Esercizio di isolamento per il petto"},
    {"name": "Croci con Manubri", "muscle_group": "petto", "description": "Apertura su panca piana"},
    {"name": "Dips alle Parallele", "muscle_group": "petto", "description": "Esercizio a corpo libero per petto e tricipiti"},
    {"name": "Push-up", "muscle_group": "petto", "description": "Piegamenti sulle braccia"},
    {"name": "Chest Press Macchina", "muscle_group": "petto", "description": "Spinta su macchina"},
    # Schiena
    {"name": "Stacco da Terra", "muscle_group": "schiena", "description": "Esercizio composto totale"},
    {"name": "Trazioni alla Sbarra", "muscle_group": "schiena", "description": "Pull-up a presa prona"},
    {"name": "Lat Machine", "muscle_group": "schiena", "description": "Tirate al petto a presa larga"},
    {"name": "Rematore Bilanciere", "muscle_group": "schiena", "description": "Tirate orizzontali con bilanciere"},
    {"name": "Pulley Basso", "muscle_group": "schiena", "description": "Tirate orizzontali al cavo"},
    {"name": "Pullover", "muscle_group": "schiena", "description": "Esercizio per dorsali e gran dentato"},
    {"name": "Rematore con Manubrio", "muscle_group": "schiena", "description": "Single arm row"},
    # Gambe
    {"name": "Squat con Bilanciere", "muscle_group": "gambe", "description": "Re degli esercizi per le gambe"},
    {"name": "Leg Press", "muscle_group": "gambe", "description": "Pressa per gambe"},
    {"name": "Affondi con Manubri", "muscle_group": "gambe", "description": "Lunges per quadricipiti e glutei"},
    {"name": "Leg Extension", "muscle_group": "gambe", "description": "Isolamento quadricipiti"},
    {"name": "Leg Curl", "muscle_group": "gambe", "description": "Isolamento femorali"},
    {"name": "Stacchi Rumeni", "muscle_group": "gambe", "description": "Mira a femorali e glutei"},
    {"name": "Calf Raises", "muscle_group": "gambe", "description": "Sollevamenti per polpacci"},
    {"name": "Hip Thrust", "muscle_group": "gambe", "description": "Esercizio per glutei"},
    # Spalle
    {"name": "Military Press", "muscle_group": "spalle", "description": "Lento avanti con bilanciere"},
    {"name": "Alzate Laterali", "muscle_group": "spalle", "description": "Isolamento deltoide laterale"},
    {"name": "Alzate Frontali", "muscle_group": "spalle", "description": "Isolamento deltoide anteriore"},
    {"name": "Alzate Posteriori", "muscle_group": "spalle", "description": "Isolamento deltoide posteriore"},
    {"name": "Arnold Press", "muscle_group": "spalle", "description": "Spinta con rotazione"},
    {"name": "Shrug", "muscle_group": "spalle", "description": "Scrollate per trapezio"},
    # Braccia
    {"name": "Curl Bilanciere", "muscle_group": "braccia", "description": "Esercizio principale per bicipiti"},
    {"name": "Curl Manubri", "muscle_group": "braccia", "description": "Curl alternati"},
    {"name": "Hammer Curl", "muscle_group": "braccia", "description": "Curl a martello"},
    {"name": "French Press", "muscle_group": "braccia", "description": "Estensioni per tricipiti"},
    {"name": "Push Down ai Cavi", "muscle_group": "braccia", "description": "Estensioni tricipiti al cavo"},
    {"name": "Curl ai Cavi", "muscle_group": "braccia", "description": "Curl al cavo basso"},
    {"name": "Dips per Tricipiti", "muscle_group": "braccia", "description": "Dips a panca"},
    # Core
    {"name": "Crunch", "muscle_group": "core", "description": "Addominali classici"},
    {"name": "Plank", "moiscle_group": "core", "muscle_group": "core", "description": "Tenuta isometrica"},
    {"name": "Russian Twist", "muscle_group": "core", "description": "Rotazioni del busto"},
    {"name": "Leg Raises", "muscle_group": "core", "description": "Sollevamento gambe"},
    {"name": "Mountain Climbers", "muscle_group": "core", "description": "Esercizio dinamico"},
    {"name": "Sit-up", "muscle_group": "core", "description": "Addominali completi"},
]


async def seed_exercises():
    """Seed predefined exercises if not present."""
    count = await db.exercises.count_documents({"is_custom": False})
    if count == 0:
        for ex_data in PREDEFINED_EXERCISES:
            # filter out invalid keys
            clean = {k: v for k, v in ex_data.items() if k in ("name", "muscle_group", "description")}
            ex = Exercise(**clean, is_custom=False)
            await db.exercises.insert_one(ex.dict())
        logging.info(f"Seeded {len(PREDEFINED_EXERCISES)} predefined exercises")


# ============= ROUTES =============

@api_router.get("/")
async def root():
    return {"message": "GymRoutine API"}


# Exercises
@api_router.get("/exercises", response_model=List[Exercise])
async def list_exercises(muscle_group: Optional[str] = None):
    query = {}
    if muscle_group:
        query["muscle_group"] = muscle_group
    exercises = await db.exercises.find(query, {"_id": 0}).to_list(1000)
    # Sort: custom first, then by name
    exercises.sort(key=lambda x: (not x.get("is_custom", False), x.get("name", "")))
    return [Exercise(**e) for e in exercises]


@api_router.post("/exercises", response_model=Exercise)
async def create_exercise(payload: ExerciseCreate):
    ex = Exercise(**payload.dict(), is_custom=True)
    await db.exercises.insert_one(ex.dict())
    return ex


@api_router.delete("/exercises/{exercise_id}")
async def delete_exercise(exercise_id: str):
    result = await db.exercises.delete_one({"id": exercise_id, "is_custom": True})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Esercizio personalizzato non trovato")
    return {"success": True}


@api_router.post("/exercises/seed")
async def trigger_seed():
    await seed_exercises()
    return {"success": True}


# Routines
@api_router.get("/routines", response_model=List[Routine])
async def list_routines():
    routines = await db.routines.find({}, {"_id": 0}).to_list(1000)
    routines.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return [Routine(**r) for r in routines]


@api_router.post("/routines", response_model=Routine)
async def create_routine(payload: RoutineCreate):
    r = Routine(**payload.dict())
    await db.routines.insert_one(r.dict())
    return r


@api_router.get("/routines/{routine_id}", response_model=Routine)
async def get_routine(routine_id: str):
    r = await db.routines.find_one({"id": routine_id}, {"_id": 0})
    if not r:
        raise HTTPException(status_code=404, detail="Scheda non trovata")
    return Routine(**r)


@api_router.put("/routines/{routine_id}", response_model=Routine)
async def update_routine(routine_id: str, payload: RoutineUpdate):
    update = {k: v for k, v in payload.dict().items() if v is not None}
    if "exercises" in update:
        update["exercises"] = [e if isinstance(e, dict) else e.dict() for e in update["exercises"]]
    if not update:
        raise HTTPException(status_code=400, detail="Nessun campo da aggiornare")
    result = await db.routines.update_one({"id": routine_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Scheda non trovata")
    r = await db.routines.find_one({"id": routine_id}, {"_id": 0})
    return Routine(**r)


@api_router.delete("/routines/{routine_id}")
async def delete_routine(routine_id: str):
    result = await db.routines.delete_one({"id": routine_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Scheda non trovata")
    return {"success": True}


# Workouts (history)
@api_router.get("/workouts", response_model=List[WorkoutSession])
async def list_workouts():
    workouts = await db.workouts.find({}, {"_id": 0}).to_list(1000)
    workouts.sort(key=lambda x: x.get("completed_at", ""), reverse=True)
    return [WorkoutSession(**w) for w in workouts]


@api_router.post("/workouts", response_model=WorkoutSession)
async def create_workout(payload: WorkoutSessionCreate):
    data = payload.dict()
    if not data.get("started_at"):
        data["started_at"] = datetime.now(timezone.utc).isoformat()
    w = WorkoutSession(**data)
    await db.workouts.insert_one(w.dict())
    return w


@api_router.get("/workouts/{workout_id}", response_model=WorkoutSession)
async def get_workout(workout_id: str):
    w = await db.workouts.find_one({"id": workout_id}, {"_id": 0})
    if not w:
        raise HTTPException(status_code=404, detail="Allenamento non trovato")
    return WorkoutSession(**w)


@api_router.delete("/workouts/{workout_id}")
async def delete_workout(workout_id: str):
    result = await db.workouts.delete_one({"id": workout_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Allenamento non trovato")
    return {"success": True}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def startup_event():
    await seed_exercises()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
