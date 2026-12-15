const N = 16;
const C = 10;
const PAL = { bg: '#9bbc0f', grid: '#8fb30e', body: '#306230', head: '#0f380f', food: '#0f380f' };
const KEY = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
const KEY_STORE = 'garden-hs-snake';

function readBest() {
  try { return +localStorage.getItem(KEY_STORE) || 0; } catch (e) { return 0; }
}

export function createSnake({ canvas, scoreEl, reduced }) {
  const g = canvas.getContext('2d');
  const step = reduced ? 200 : 120;
  let started, snake, dir, queue, food, score, over, raf = 0, last = 0, acc = 0, paused = false, best = readBest();

  const text = () => {
    scoreEl.textContent = over
      ? `Game over, press Enter/tap to restart. Score ${score}, best ${best}.`
      : `Score ${score}, best ${best}${started ? '' : '. Press an arrow key to start.'}`;
  };
  function place() {
    do food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)];
    while (snake.some(([x, y]) => x === food[0] && y === food[1]));
  }
  function reset() {
    snake = [[8, 8], [7, 8], [6, 8]];
    dir = [1, 0];
    queue = [];
    score = 0;
    over = false;
    started = false;
    place();
    text();
    draw();
  }
  function steer(d) {
    if (over) return;
    if (!started) {
      started = true;
      text();
    }
    const ref = queue.length ? queue[queue.length - 1] : dir;
    if (d[0] === -ref[0] && d[1] === -ref[1]) return;
    if (d[0] === ref[0] && d[1] === ref[1]) return;
    if (queue.length < 2) queue.push(d);
  }
  function tick() {
    if (queue.length) dir = queue.shift();
    const h = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
    const eat = h[0] === food[0] && h[1] === food[1];
    const body = eat ? snake : snake.slice(0, -1);
    if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || body.some(([x, y]) => x === h[0] && y === h[1])) {
      over = true;
      if (score > best) {
        best = score;
        try { localStorage.setItem(KEY_STORE, String(best)); } catch (e) {}
      }
      text();
      draw();
      return;
    }
    snake.unshift(h);
    if (eat) {
      score++;
      place();
      text();
    } else snake.pop();
    draw();
  }
  function draw() {
    g.fillStyle = PAL.bg;
    g.fillRect(0, 0, N * C, N * C);
    g.fillStyle = PAL.grid;
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) g.fillRect(x * C, y * C, C, C);
    g.fillStyle = PAL.food;
    g.fillRect(food[0] * C + 3, food[1] * C + 1, 4, 8);
    g.fillRect(food[0] * C + 1, food[1] * C + 3, 8, 4);
    snake.forEach(([x, y], i) => {
      g.fillStyle = i ? PAL.body : PAL.head;
      g.fillRect(x * C + 1, y * C + 1, C - 2, C - 2);
    });
    if (over) {
      g.fillStyle = 'rgba(15,56,15,.75)';
      g.fillRect(0, 56, N * C, 48);
      g.fillStyle = PAL.bg;
      g.font = 'bold 14px monospace';
      g.textAlign = 'center';
      g.fillText('GAME OVER', 80, 85);
      g.font = '9px monospace';
      g.fillText('Enter / tap', 80, 98);
    }
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    acc += Math.min(250, t - last);
    last = t;
    while (acc >= step) {
      acc -= step;
      if (!over && started) tick();
    }
  }
  function run() {
    if (raf || paused) return;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  }
  function halt() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function restart() {
    if (over) reset();
  }
  const onKey = (e) => {
    const d = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (d) {
      e.preventDefault();
      steer(d);
    } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) {
      e.preventDefault();
      restart();
    }
  };
  const onVis = () => {
    paused = document.hidden;
    if (paused) halt();
    else run();
  };
  let t0 = null;
  const onTouchStart = (e) => { t0 = [e.touches[0].clientX, e.touches[0].clientY]; };
  const onTouchEnd = (e) => {
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1];
    t0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) restart();
    else steer(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  };
  const onClick = () => restart();
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchend', onTouchEnd, { passive: true });
  canvas.addEventListener('click', onClick);
  reset();
  return {
    start: run,
    steer: (name) => steer({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[name]),
    destroy() {
      halt();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('click', onClick);
    },
  };
}
