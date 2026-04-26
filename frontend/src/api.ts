const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export type Exercise = {
  id: string;
  name: string;
  muscle_group: string;
  description?: string;
  is_custom: boolean;
  created_at: string;
};

export type RoutineExercise = {
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  target_sets: number;
  target_reps: string;
  rest_seconds: number;
};

export type Routine = {
  id: string;
  name: string;
  description?: string;
  exercises: RoutineExercise[];
  created_at: string;
};

export type CompletedSet = {
  weight: number;
  reps: number;
  completed: boolean;
};

export type CompletedExercise = {
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  sets: CompletedSet[];
  notes?: string;
};

export type WorkoutSession = {
  id: string;
  routine_id?: string | null;
  routine_name: string;
  exercises: CompletedExercise[];
  duration_seconds: number;
  started_at: string;
  completed_at: string;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

export const api = {
  // Exercises
  listExercises: (muscleGroup?: string) =>
    request<Exercise[]>(`/exercises${muscleGroup ? `?muscle_group=${muscleGroup}` : ""}`),
  createExercise: (data: { name: string; muscle_group: string; description?: string }) =>
    request<Exercise>(`/exercises`, { method: "POST", body: JSON.stringify(data) }),
  deleteExercise: (id: string) =>
    request<{ success: boolean }>(`/exercises/${id}`, { method: "DELETE" }),

  // Routines
  listRoutines: () => request<Routine[]>(`/routines`),
  getRoutine: (id: string) => request<Routine>(`/routines/${id}`),
  createRoutine: (data: { name: string; description?: string; exercises: RoutineExercise[] }) =>
    request<Routine>(`/routines`, { method: "POST", body: JSON.stringify(data) }),
  updateRoutine: (id: string, data: Partial<{ name: string; description: string; exercises: RoutineExercise[] }>) =>
    request<Routine>(`/routines/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteRoutine: (id: string) =>
    request<{ success: boolean }>(`/routines/${id}`, { method: "DELETE" }),

  // Workouts
  listWorkouts: () => request<WorkoutSession[]>(`/workouts`),
  getWorkout: (id: string) => request<WorkoutSession>(`/workouts/${id}`),
  createWorkout: (data: {
    routine_id?: string;
    routine_name: string;
    exercises: CompletedExercise[];
    duration_seconds: number;
    started_at?: string;
  }) => request<WorkoutSession>(`/workouts`, { method: "POST", body: JSON.stringify(data) }),
  deleteWorkout: (id: string) =>
    request<{ success: boolean }>(`/workouts/${id}`, { method: "DELETE" }),
};
