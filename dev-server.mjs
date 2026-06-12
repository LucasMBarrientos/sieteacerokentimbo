import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const dataPath = join(root, "data", "teams.json");
const frontendRoot = join(root, "frontend");
const port = Number(process.env.PORT || 8000);

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

async function loadTeams() {
  const raw = await readFile(dataPath, "utf8");
  return JSON.parse(raw).teams;
}

function teamAverageRating(team) {
  const players = team.players || [];
  if (players.length === 0) return 0;
  return players.reduce((sum, player) => sum + player.rating, 0) / players.length;
}

function nextPowerOfTwoGte(n) {
  return 1 << Math.ceil(Math.log2(n));
}

function adjustTeamsForCup(allTeams) {
  const target = nextPowerOfTwoGte(allTeams.length);
  if (target === allTeams.length) return allTeams;
  const byes = Array.from({ length: target - allTeams.length }, (_, index) => ({
    name: `Descanso ${index + 1}`,
    players: [],
    bye: true,
  }));
  return [...allTeams, ...byes];
}

function simulateMatch(a, b) {
  if (a.bye) return { winner: b, ra: 0, rb: teamAverageRating(b), p: 0 };
  if (b.bye) return { winner: a, ra: teamAverageRating(a), rb: 0, p: 1 };
  const ra = teamAverageRating(a);
  const rb = teamAverageRating(b);
  const p = 1 / (1 + 10 ** ((rb - ra) / 10));
  const winner = Math.random() < p ? a : b;
  return { winner, ra, rb, p };
}

function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": contentTypes[".json"] });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const requested = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = normalize(join(frontendRoot, decodeURIComponent(requested)));

  if (!filePath.startsWith(frontendRoot)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    let resolvedPath = filePath;
    let content;
    try {
      content = await readFile(resolvedPath);
    } catch {
      resolvedPath = join(filePath, "index.html");
      content = await readFile(resolvedPath);
    }
    res.writeHead(200, { "content-type": contentTypes[extname(resolvedPath)] || "application/octet-stream" });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/health") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === "GET" && req.url === "/teams") {
      sendJson(res, 200, { teams: await loadTeams() });
      return;
    }

    if (req.method === "POST" && req.url === "/simulate") {
      const body = await readJsonBody(req);
      const userTeam = { name: "Tu Equipo", players: body.players || [] };
      let current = adjustTeamsForCup([...(await loadTeams()), userTeam]);
      const rounds = [];

      while (current.length > 1) {
        current = shuffle(current);
        const matches = [];
        const winners = [];
        for (let i = 0; i < current.length; i += 2) {
          const a = current[i];
          const b = current[i + 1];
          const { winner, ra, rb, p } = simulateMatch(a, b);
          matches.push({
            a: a.name,
            a_rating: ra,
            b: b.name,
            b_rating: rb,
            winner: winner.name,
            win_prob: p,
          });
          winners.push(winner);
        }
        rounds.push({ matches });
        current = winners;
      }

      sendJson(res, 200, { rounds, champion: current[0].name });
      return;
    }

    await serveStatic(req, res);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(port, () => {
  console.log(`Servidor listo en puerto ${port}`);
});
