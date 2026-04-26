"""Backend API tests for GymRoutine app."""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://workout-tracker-app-88.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ============ Health ============
class TestHealth:
    def test_root(self, api_client):
        r = api_client.get(f"{API}/")
        assert r.status_code == 200
        assert "message" in r.json()


# ============ Exercises ============
class TestExercises:
    def test_list_exercises_seeded_42(self, api_client):
        r = api_client.get(f"{API}/exercises")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        # at least 42 predefined seeded
        predefined = [e for e in data if not e.get("is_custom", False)]
        assert len(predefined) >= 42, f"Expected >=42 predefined, got {len(predefined)}"
        # _id excluded
        for e in data[:5]:
            assert "_id" not in e
            assert "id" in e and "name" in e and "muscle_group" in e

    def test_filter_by_muscle_group(self, api_client):
        r = api_client.get(f"{API}/exercises", params={"muscle_group": "petto"})
        assert r.status_code == 200
        data = r.json()
        assert len(data) > 0
        for e in data:
            assert e["muscle_group"] == "petto"

    def test_create_and_delete_custom_exercise(self, api_client):
        payload = {"name": "TEST_Custom Ex", "muscle_group": "petto", "description": "test desc"}
        r = api_client.post(f"{API}/exercises", json=payload)
        assert r.status_code == 200, r.text
        ex = r.json()
        assert ex["is_custom"] is True
        assert ex["name"] == payload["name"]
        ex_id = ex["id"]

        # verify present in list
        r2 = api_client.get(f"{API}/exercises")
        assert any(e["id"] == ex_id for e in r2.json())

        # delete
        rd = api_client.delete(f"{API}/exercises/{ex_id}")
        assert rd.status_code == 200

        # verify gone
        r3 = api_client.get(f"{API}/exercises")
        assert not any(e["id"] == ex_id for e in r3.json())

    def test_delete_predefined_exercise_not_allowed(self, api_client):
        r = api_client.get(f"{API}/exercises")
        predefined = next(e for e in r.json() if not e["is_custom"])
        rd = api_client.delete(f"{API}/exercises/{predefined['id']}")
        assert rd.status_code == 404


# ============ Routines ============
class TestRoutines:
    @pytest.fixture(scope="class")
    def routine_payload(self, api_client):
        ex_resp = api_client.get(f"{API}/exercises", params={"muscle_group": "petto"})
        ex = ex_resp.json()[0]
        return {
            "name": "TEST_Push Day",
            "description": "test routine",
            "exercises": [
                {
                    "exercise_id": ex["id"],
                    "exercise_name": ex["name"],
                    "muscle_group": ex["muscle_group"],
                    "target_sets": 3,
                    "target_reps": "10",
                    "rest_seconds": 90,
                }
            ],
        }

    def test_routine_full_crud(self, api_client, routine_payload):
        # CREATE
        r = api_client.post(f"{API}/routines", json=routine_payload)
        assert r.status_code == 200, r.text
        routine = r.json()
        assert routine["name"] == "TEST_Push Day"
        assert "_id" not in routine
        assert len(routine["exercises"]) == 1
        rid = routine["id"]

        # GET single
        rg = api_client.get(f"{API}/routines/{rid}")
        assert rg.status_code == 200
        assert rg.json()["id"] == rid
        assert "_id" not in rg.json()

        # LIST
        rl = api_client.get(f"{API}/routines")
        assert rl.status_code == 200
        assert any(x["id"] == rid for x in rl.json())

        # UPDATE
        upd = {"name": "TEST_Push Day Updated", "description": "updated"}
        ru = api_client.put(f"{API}/routines/{rid}", json=upd)
        assert ru.status_code == 200
        assert ru.json()["name"] == "TEST_Push Day Updated"

        # GET to verify update persisted
        rg2 = api_client.get(f"{API}/routines/{rid}")
        assert rg2.json()["name"] == "TEST_Push Day Updated"
        assert rg2.json()["description"] == "updated"

        # DELETE
        rd = api_client.delete(f"{API}/routines/{rid}")
        assert rd.status_code == 200

        # verify gone
        rg3 = api_client.get(f"{API}/routines/{rid}")
        assert rg3.status_code == 404

    def test_get_nonexistent_routine_404(self, api_client):
        r = api_client.get(f"{API}/routines/nonexistent-id")
        assert r.status_code == 404


# ============ Workouts (history) ============
class TestWorkouts:
    def test_workout_full_crud(self, api_client):
        # get an exercise
        ex = api_client.get(f"{API}/exercises").json()[0]
        payload = {
            "routine_name": "TEST_Workout Session",
            "duration_seconds": 1800,
            "exercises": [
                {
                    "exercise_id": ex["id"],
                    "exercise_name": ex["name"],
                    "muscle_group": ex["muscle_group"],
                    "sets": [
                        {"weight": 60.0, "reps": 10, "completed": True},
                        {"weight": 60.0, "reps": 8, "completed": True},
                    ],
                    "notes": "Felt good",
                }
            ],
        }
        # CREATE
        r = api_client.post(f"{API}/workouts", json=payload)
        assert r.status_code == 200, r.text
        w = r.json()
        assert w["routine_name"] == "TEST_Workout Session"
        assert w["duration_seconds"] == 1800
        assert len(w["exercises"]) == 1
        assert len(w["exercises"][0]["sets"]) == 2
        assert "_id" not in w
        assert "started_at" in w and "completed_at" in w
        wid = w["id"]

        # GET single
        rg = api_client.get(f"{API}/workouts/{wid}")
        assert rg.status_code == 200
        assert rg.json()["id"] == wid
        assert rg.json()["exercises"][0]["sets"][0]["weight"] == 60.0

        # LIST
        rl = api_client.get(f"{API}/workouts")
        assert rl.status_code == 200
        assert any(x["id"] == wid for x in rl.json())

        # DELETE
        rd = api_client.delete(f"{API}/workouts/{wid}")
        assert rd.status_code == 200

        # verify gone
        rg2 = api_client.get(f"{API}/workouts/{wid}")
        assert rg2.status_code == 404

    def test_delete_nonexistent_workout_404(self, api_client):
        r = api_client.delete(f"{API}/workouts/nonexistent-id")
        assert r.status_code == 404
