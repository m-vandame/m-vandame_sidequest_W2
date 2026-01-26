// =====================================
// EMOTIONAL BLOB PLATFORMER — MORE UNCONTROLLED
// =====================================

// ---------- GLOBAL STATE ----------
let blob;
let platforms = [];
let gravity = 0.65;
let baseSpeed = 5;
let jumpStrength = -12.5;
let gameState = "intro"; // intro | play | win
let introStart;
let topPlatformY;

// ---------- SETUP ----------
function setup() {
  createCanvas(600, 800);
  resetGame();
}

// ---------- RESET ----------
function resetGame() {
  blob = {
    x: width / 2,
    y: height - 60,
    r: 26,
    vx: 0,
    vy: 0,
    onGround: false,

    // blob shape
    points: 32,
    wobble: 6,
    wobbleFreq: 0.9,
    t: random(1000),

    // emotion
    frustration: 0, // 0–5
    maxFrustration: 5,
    calmTimer: millis(),
    lastPlatformY: height - 20,

    // DRUNK MOVEMENT
    driftTimer: 0,
    driftAmount: 0,
  };

  platforms = [];
  generatePlatforms();

  gameState = "intro";
  introStart = millis();
}

// ---------- PLATFORM GENERATION ----------
function generatePlatforms() {
  platforms.push({ x: 0, y: height - 20, w: width, h: 20 });

  let y = height - 120;
  let dir = 1;

  for (let i = 0; i < 10; i++) {
    let x = width / 2 + dir * random(90, 150);

    platforms.push({ x, y, w: 100, h: 14 });
    platforms.push({ x: x - dir * 150, y: y + 45, w: 90, h: 14 });

    y -= 75;
    dir *= -1;
  }

  topPlatformY = y + 75;
}

// ---------- DRAW ----------
function draw() {
  background(245);

  if (gameState === "intro") drawIntro();
  if (gameState === "play") drawGame();
  if (gameState === "win") drawWin();
}

// ---------- INTRO (FADE OUT) ----------
function drawIntro() {
  let elapsed = millis() - introStart;
  let alpha = map(elapsed, 0, 5000, 255, 0);
  alpha = constrain(alpha, 0, 255);

  fill(30, alpha);
  textAlign(CENTER);
  textSize(18);
  text("EMOTIONAL BLOB PLATFORMER", width / 2, height / 2 - 60);

  textSize(14);
  text(
    "Move: A / D or ← →\nJump: W / Space / ↑\n\nFalling lowers progress.\nLosing progress builds frustration.\nRegulate emotions to climb calmly.",
    width / 2,
    height / 2 + 10,
  );

  if (elapsed > 5000) gameState = "play";
}

// ---------- GAME ----------
function drawGame() {
  updateEmotion();
  updatePhysics();
  drawPlatforms();
  drawBlob();
  drawUI();
  checkWin();
}

// ---------- PHYSICS ----------
function updatePhysics() {
  let speed = baseSpeed;

  // MORE SENSITIVE movement penalty
  if (blob.frustration >= 4) speed = 3.2;
  else if (blob.frustration >= 3) speed = 3.8;

  // DRUNK / UNREGULATED MOVEMENT
  if (blob.frustration > 0) {
    let drift = map(blob.frustration, 0, blob.maxFrustration, 0, 1.8);
    blob.driftAmount = drift;

    if (millis() - blob.driftTimer > 60) {
      blob.vx += random(-drift, drift);
      blob.driftTimer = millis();
    }
  } else {
    blob.driftAmount = 0;
  }

  // PLAYER CONTROL (slippery)
  if (keyIsDown(65) || keyIsDown(LEFT_ARROW)) blob.vx -= speed * 0.2;
  if (keyIsDown(68) || keyIsDown(RIGHT_ARROW)) blob.vx += speed * 0.2;

  // natural friction
  blob.vx *= 0.88;

  blob.vy += gravity;
  blob.x += blob.vx;
  blob.y += blob.vy;

  // keep blob on screen horizontally
  blob.x = constrain(blob.x, blob.r, width - blob.r);

  blob.onGround = false;

  for (let p of platforms) {
    if (
      blob.x > p.x &&
      blob.x < p.x + p.w &&
      blob.y + blob.r > p.y &&
      blob.y + blob.r < p.y + p.h &&
      blob.vy > 0
    ) {
      blob.y = p.y - blob.r;
      blob.vy = 0;
      blob.onGround = true;

      // landing lower than before → frustration
      let dropDistance = p.y - blob.lastPlatformY;

      if (dropDistance > 5) {
        if (dropDistance < 40) increaseFrustration(1);
        else if (dropDistance < 80) increaseFrustration(2);
        else increaseFrustration(3);
      }

      blob.lastPlatformY = p.y;
    }
  }

  // FALL SAFETY — prevent offscreen
  if (blob.y > height + 50) {
    blob.y = height - 60;
    blob.vy = 0;
    blob.lastPlatformY = height - 20;
    increaseFrustration(2);
  }
}

// ---------- EMOTION ----------
function increaseFrustration(amount) {
  blob.frustration = min(blob.frustration + amount, blob.maxFrustration);
}

function updateEmotion() {
  blob.t += 0.01;

  // IF BLOB IS STILL, CALM DOWN FASTER
  if (abs(blob.vx) < 0.2 && abs(blob.vy) < 0.2) {
    if (millis() - blob.calmTimer > 600) {
      blob.frustration = max(blob.frustration - 1, 0);
      blob.calmTimer = millis();
    }
  } else {
    if (millis() - blob.calmTimer > 1200) {
      blob.frustration = max(blob.frustration - 1, 0);
      blob.calmTimer = millis();
    }
  }
}

// ---------- INPUT ----------
function keyPressed() {
  if (
    blob.onGround &&
    (key === " " || key === "w" || key === "W" || keyCode === UP_ARROW)
  ) {
    // slightly unstable jump when frustrated
    let jitter = blob.frustration > 0 ? random(-1.2, 1.2) : 0;
    blob.vy = jumpStrength + jitter;
  }
}

// ---------- DRAW BLOB ----------
function drawBlob() {
  let calm = color(40, 140, 255);
  let angry = color(230, 60, 60);

  let t = blob.frustration / blob.maxFrustration;
  let c = lerpColor(calm, angry, t);

  fill(c);
  noStroke();
  beginShape();

  // wobble increases with frustration
  let wobbleAmt = blob.wobble + blob.frustration * 2;

  for (let i = 0; i < blob.points; i++) {
    let a = (i / blob.points) * TWO_PI;
    let n = noise(
      cos(a) * blob.wobbleFreq + 100,
      sin(a) * blob.wobbleFreq + 100,
      blob.t,
    );
    let r = blob.r + map(n, 0, 1, -wobbleAmt, wobbleAmt);
    vertex(blob.x + cos(a) * r, blob.y + sin(a) * r);
  }

  endShape(CLOSE);
}

// ---------- PLATFORMS ----------
function drawPlatforms() {
  fill(90);
  for (let p of platforms) rect(p.x, p.y, p.w, p.h);
}

// ---------- UI ----------
function drawUI() {
  fill(0);
  textAlign(LEFT);
  textSize(14);
  text("Frustration: " + blob.frustration + " / 5", 10, 20);
}

// ---------- WIN ----------
function checkWin() {
  if (blob.y < topPlatformY - 30) {
    gameState = "win";
  }
}

// ---------- WIN SCREEN ----------
function drawWin() {
  background(225, 255, 225);
  textAlign(CENTER);
  textSize(20);
  fill(0);
  text(
    "Congrats! 🎉\nYou win and know how to regulate your emotions!\nHere’s a cookie 🍪",
    width / 2,
    height / 2 - 60,
  );

  // static cookie
  fill(200, 150, 80);
  ellipse(width / 2, height / 2 + 40, 60);
  fill(120);
  ellipse(width / 2 - 10, height / 2 + 35, 6);
  ellipse(width / 2 + 12, height / 2 + 45, 6);
  ellipse(width / 2 + 5, height / 2 + 28, 6);

  textSize(14);
  text("Refresh to play again", width / 2, height / 2 + 120);
}
