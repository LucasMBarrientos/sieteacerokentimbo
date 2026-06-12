from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import json
import random
from pathlib import Path

DATA_PATH = Path(__file__).parent.parent / "data" / "teams.json"

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Player(BaseModel):
    name: str
    pos: str
    rating: int
    salary: int | None = None

class SimRequest(BaseModel):
    players: list[Player]

def load_teams():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)["teams"]

def team_average_rating(team):
    players = team.get("players", [])
    if not players:
        return 0
    return sum(p["rating"] for p in players) / len(players)

def next_power_of_two_gte(n):
    if n <= 1:
        return 1
    return 1 << ((n - 1).bit_length())

def adjust_teams_for_cup(all_teams):
    n = len(all_teams)
    target = next_power_of_two_gte(n)
    if target == n:
        return all_teams
    byes = [
        {"name": f"Descanso {i + 1}", "players": [], "bye": True}
        for i in range(target - n)
    ]
    return all_teams + byes

def simulate_match(a,b):
    if a.get("bye"):
        return b, 0, team_average_rating(b), 0
    if b.get("bye"):
        return a, team_average_rating(a), 0, 1
    ra = team_average_rating(a)
    rb = team_average_rating(b)
    p = 1.0/(1.0 + 10**((rb-ra)/10))
    rnd = random.random()
    winner = a if rnd < p else b
    return winner, ra, rb, p

@app.get("/teams")
def teams():
    return {"teams": load_teams()}

@app.post("/simulate")
def simulate(req: SimRequest):
    teams = load_teams()
    user_team = {"name":"Tu Equipo","players":[p.dict() for p in req.players]}
    cup_teams = teams + [user_team]
    cup_teams = adjust_teams_for_cup(cup_teams)

    rounds = []
    current = cup_teams[:]
    while len(current) > 1:
        random.shuffle(current)
        matches = []
        winners = []
        for i in range(0, len(current), 2):
            a = current[i]
            b = current[i+1]
            winner, ra, rb, p = simulate_match(a,b)
            loser = b if winner is a else a
            matches.append({
                "a": a["name"], "a_rating": ra,
                "b": b["name"], "b_rating": rb,
                "winner": winner["name"], "win_prob": p
            })
            winners.append(winner)
        rounds.append({"matches": matches})
        current = winners
    champion = current[0]["name"]
    return {"rounds": rounds, "champion": champion}


@app.get("/health")
def health():
    return {"status": "ok"}

# Servir frontend estático en /frontend
frontend_dir = Path(__file__).parent.parent / "frontend"
if frontend_dir.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")
