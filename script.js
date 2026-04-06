// ==========================
// Configuración y estado base
// ==========================
const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`
  <svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'>
    <defs>
      <linearGradient id='g1' x1='0' x2='1' y1='0' y2='1'>
        <stop offset='0%' stop-color='#ffd7ea'/>
        <stop offset='100%' stop-color='#e5dcff'/>
      </linearGradient>
    </defs>
    <rect width='120' height='120' rx='60' fill='url(#g1)'/>
    <circle cx='60' cy='45' r='20' fill='#fff'/>
    <rect x='34' y='70' width='52' height='30' rx='15' fill='#fff'/>
    <text x='60' y='110' text-anchor='middle' font-size='16'>💖</text>
  </svg>
`);

const LOVE_PROJECTILES = ["💖", "🌸", "🤗", "💋", "✨"];
const LOVE_MESSAGES = [
  "¡Lo conquistaste! 💘",
  "¡Amor infinito! 🌈",
  "¡Qué ternura! 🥰",
  "¡Abrazo mágico! 🤗",
];

const state = {
  running: false,
  score: 0,
  lives: 5,
  playerImage: DEFAULT_AVATAR,
  enemyImages: [],
  keys: {},
  player: { x: 80, y: 240, size: 62, speed: 4 },
  projectiles: [],
  enemies: [],
  lastSpawn: 0,
  maxEnemies: 6,
};

// ==========================
// Referencias del DOM
// ==========================
const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const playBtn = document.getElementById("playBtn");
const restartBtn = document.getElementById("restartBtn");

const playerInput = document.getElementById("playerInput");
const enemyInput = document.getElementById("enemyInput");
const playerPreview = document.getElementById("playerPreview");
const enemyPreviewList = document.getElementById("enemyPreviewList");

const arena = document.getElementById("arena");
const playerEl = document.getElementById("player");
const livesDisplay = document.getElementById("livesDisplay");
const scoreDisplay = document.getElementById("scoreDisplay");
const messageEl = document.getElementById("message");

// Vista previa inicial
playerPreview.src = DEFAULT_AVATAR;

// ==========================
// Carga de imágenes locales
// ==========================
playerInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    state.playerImage = String(reader.result || DEFAULT_AVATAR);
    playerPreview.src = state.playerImage;
  };
  reader.onerror = () => {
    state.playerImage = DEFAULT_AVATAR;
    playerPreview.src = DEFAULT_AVATAR;
  };
  reader.readAsDataURL(file);
});

enemyInput.addEventListener("change", (event) => {
  const files = Array.from(event.target.files || []);
  state.enemyImages = [];
  enemyPreviewList.innerHTML = "";

  if (files.length === 0) return;

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || DEFAULT_AVATAR);
      state.enemyImages.push(src);

      const img = document.createElement("img");
      img.src = src;
      img.alt = "Vista previa oponente";
      enemyPreviewList.appendChild(img);
    };
    reader.onerror = () => {
      state.enemyImages.push(DEFAULT_AVATAR);
    };
    reader.readAsDataURL(file);
  });
});

// ==========================
// Inicio y reinicio
// ==========================
playBtn.addEventListener("click", () => {
  startScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  startGame();
});

restartBtn.addEventListener("click", resetGame);

function startGame() {
  state.running = true;
  state.score = 0;
  state.lives = 5;
  state.projectiles = [];
  state.enemies = [];
  state.lastSpawn = 0;
  state.player.x = 80;
  state.player.y = arena.clientHeight / 2 - state.player.size / 2;

  // Limpiamos elementos anteriores de arena
  arena.querySelectorAll(".enemy, .projectile, .floating").forEach((n) => n.remove());

  updateHUD();
  renderPlayer();
  gameLoop(performance.now());
}

function resetGame() {
  state.running = false;
  startGame();
}

// ==========================
// Controles de teclado
// ==========================
window.addEventListener("keydown", (e) => {
  state.keys[e.key] = true;

  // Disparo amoroso con espacio
  if (e.code === "Space") {
    e.preventDefault();
    shootLove();
  }
});

window.addEventListener("keyup", (e) => {
  state.keys[e.key] = false;
});

function movePlayer() {
  const { speed } = state.player;
  if (state.keys.ArrowUp || state.keys.w) state.player.y -= speed;
  if (state.keys.ArrowDown || state.keys.s) state.player.y += speed;
  if (state.keys.ArrowLeft || state.keys.a) state.player.x -= speed;
  if (state.keys.ArrowRight || state.keys.d) state.player.x += speed;

  // Limitar al área de juego
  state.player.x = clamp(state.player.x, 0, arena.clientWidth - state.player.size);
  state.player.y = clamp(state.player.y, 0, arena.clientHeight - state.player.size);
}

function shootLove() {
  if (!state.running) return;

  const icon = LOVE_PROJECTILES[Math.floor(Math.random() * LOVE_PROJECTILES.length)];
  const projectile = {
    id: crypto.randomUUID(),
    x: state.player.x + state.player.size - 10,
    y: state.player.y + state.player.size / 2 - 12,
    size: 28,
    speed: 8,
    icon,
  };

  state.projectiles.push(projectile);

  const el = document.createElement("div");
  el.className = "projectile";
  el.textContent = icon;
  el.dataset.id = projectile.id;
  arena.appendChild(el);
}

// ==========================
// Enemigos
// ==========================
function spawnEnemy() {
  const y = Math.random() * (arena.clientHeight - 62);
  const image =
    state.enemyImages.length > 0
      ? state.enemyImages[Math.floor(Math.random() * state.enemyImages.length)]
      : DEFAULT_AVATAR;

  const enemy = {
    id: crypto.randomUUID(),
    x: arena.clientWidth - 72,
    y,
    size: 62,
    speed: 0.8 + Math.random() * 0.8,
    hits: 0,
    maxHits: 2 + Math.floor(Math.random() * 2),
    image,
    state: "normal",
  };

  state.enemies.push(enemy);

  const el = document.createElement("div");
  el.className = "enemy";
  el.dataset.id = enemy.id;
  el.style.backgroundImage = `url('${enemy.image}')`;
  arena.appendChild(el);
}

function updateEnemies() {
  state.enemies.forEach((enemy) => {
    enemy.x -= enemy.speed;

    // Si toca al jugador, resta vida (sin violencia explícita)
    if (isColliding(state.player, enemy)) {
      enemy.x = arena.clientWidth + 100;
      state.lives -= 1;
      floatingText(enemy.x, enemy.y, "💔 ¡Uy!");
      updateHUD();

      if (state.lives <= 0) {
        endGame("¡Te quedaste sin corazones! Intenta otra vez 💞");
      }
    }
  });

  // Quitar enemigos que salieron
  state.enemies = state.enemies.filter((e) => e.x > -100 && e.state !== "gone");
}

function hitEnemy(enemy) {
  enemy.hits += 1;
  const enemyEl = arena.querySelector(`.enemy[data-id='${enemy.id}']`);
  if (!enemyEl) return;

  enemyEl.classList.add("hit");
  setTimeout(() => enemyEl.classList.remove("hit"), 180);

  floatingText(enemy.x, enemy.y, "😍");

  if (enemy.hits >= enemy.maxHits) {
    enemy.state = "gone";
    enemyEl.classList.add("love-out");
    setTimeout(() => enemyEl.remove(), 350);

    state.score += 10;
    updateHUD();
    showRandomMessage();
  }
}

// ==========================
// Proyectiles y colisiones
// ==========================
function updateProjectiles() {
  state.projectiles.forEach((p) => {
    p.x += p.speed;
  });

  // Colisiones proyectil-enemigo
  state.projectiles.forEach((p) => {
    state.enemies.forEach((enemy) => {
      if (enemy.state === "gone") return;
      if (isColliding(p, enemy)) {
        p.x = arena.clientWidth + 100;
        hitEnemy(enemy);
      }
    });
  });

  // Filtrar proyectiles fuera del escenario
  state.projectiles = state.projectiles.filter((p) => p.x < arena.clientWidth + 50);
}

function isColliding(a, b) {
  const ax = a.x + a.size / 2;
  const ay = a.y + a.size / 2;
  const bx = b.x + b.size / 2;
  const by = b.y + b.size / 2;
  const distance = Math.hypot(ax - bx, ay - by);
  return distance < a.size / 2 + b.size / 2 - 8;
}

// ==========================
// Renderizado
// ==========================
function renderPlayer() {
  playerEl.style.left = `${state.player.x}px`;
  playerEl.style.top = `${state.player.y}px`;
  playerEl.style.backgroundImage = `url('${state.playerImage || DEFAULT_AVATAR}')`;
}

function renderEnemies() {
  state.enemies.forEach((enemy) => {
    const el = arena.querySelector(`.enemy[data-id='${enemy.id}']`);
    if (!el) return;
    el.style.left = `${enemy.x}px`;
    el.style.top = `${enemy.y}px`;
  });
}

function renderProjectiles() {
  state.projectiles.forEach((p) => {
    const el = arena.querySelector(`.projectile[data-id='${p.id}']`);
    if (!el) return;
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
  });

  // Limpieza extra de nodos de proyectiles que ya no existen en estado
  arena.querySelectorAll(".projectile").forEach((el) => {
    const exists = state.projectiles.some((p) => p.id === el.dataset.id);
    if (!exists) el.remove();
  });
}

function updateHUD() {
  livesDisplay.textContent = "💖".repeat(Math.max(0, state.lives));
  scoreDisplay.textContent = String(state.score);
}

function floatingText(x, y, text) {
  const span = document.createElement("span");
  span.className = "floating";
  span.textContent = text;
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;
  arena.appendChild(span);
  setTimeout(() => span.remove(), 1200);
}

function showRandomMessage() {
  messageEl.textContent = LOVE_MESSAGES[Math.floor(Math.random() * LOVE_MESSAGES.length)];
  messageEl.classList.remove("hidden");
  setTimeout(() => messageEl.classList.add("hidden"), 900);
}

function endGame(text) {
  state.running = false;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

// ==========================
// Bucle principal
// ==========================
function gameLoop(timestamp) {
  if (!state.running) return;

  movePlayer();

  if (timestamp - state.lastSpawn > 1200 && state.enemies.length < state.maxEnemies) {
    spawnEnemy();
    state.lastSpawn = timestamp;
  }

  updateEnemies();
  updateProjectiles();

  renderPlayer();
  renderEnemies();
  renderProjectiles();

  requestAnimationFrame(gameLoop);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
