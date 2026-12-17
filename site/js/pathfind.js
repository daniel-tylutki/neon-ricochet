// Enemy pathfinding. A coarse grid over the playfield holds, for every open cell, how many steps it is
// from the player (a flow field, rebuilt when the player moves to another cell). An enemy that can't see
// the player walks that field downhill and heads for the farthest cell along it that it can reach in a
// straight line, so it rounds walls instead of pushing into them.

/* ---------- pathfinding ---------- */
const NAV_CELL = 32,
  NAV_CLEAR = 20, // a cell is open if its centre is at least this far from every wall
  NAV_LOOK = 12, // how many cells ahead an enemy looks for a waypoint
  NAV_FAR = 1e9;
let navObs = null,
  navW = 0,
  navH = 0,
  navOpen = null,
  navDist = null,
  navQ = null,
  navPC = -1;

const navCellOf = (x, y) =>
  clamp(Math.floor(y / NAV_CELL), 0, navH - 1) * navW + clamp(Math.floor(x / NAV_CELL), 0, navW - 1);
const navCX = c => (c % navW) * NAV_CELL + NAV_CELL / 2;
const navCY = c => Math.floor(c / navW) * NAV_CELL + NAV_CELL / 2;

// mark open cells for the geometry that is loaded now
function buildNavGrid() {
  navObs = obstacles;
  navW = Math.ceil(WW / NAV_CELL);
  navH = Math.ceil(WH / NAV_CELL);
  navOpen = new Uint8Array(navW * navH);
  navDist = new Float64Array(navW * navH);
  navQ = new Int32Array(navW * navH);
  navPC = -1;
  for (let c = 0; c < navOpen.length; c++) {
    const x = navCX(c),
      y = navCY(c);
    if (x < A.x0 + NAV_CLEAR || x > A.x1 - NAV_CLEAR || y < A.y0 + NAV_CLEAR || y > A.y1 - NAV_CLEAR)
      continue;
    let open = 1;
    for (const R of nearObs(x, y))
      if (
        x > R.x - NAV_CLEAR &&
        x < R.x + R.w + NAV_CLEAR &&
        y > R.y - NAV_CLEAR &&
        y < R.y + R.h + NAV_CLEAR
      ) {
        open = 0;
        break;
      }
    navOpen[c] = open;
  }
}

// breadth-first fill outward from the player's cell (or the open cells around it, when the player
// is pressed against a wall)
function buildNavField() {
  navDist.fill(NAV_FAR);
  const pc = navCellOf(P.x, P.y);
  navPC = pc;
  let head = 0,
    tail = 0;
  const seed = c => {
    if (navOpen[c] && navDist[c] === NAV_FAR) {
      navDist[c] = 0;
      navQ[tail++] = c;
    }
  };
  seed(pc);
  if (!tail) {
    const px = pc % navW,
      py = Math.floor(pc / navW);
    for (let oy = -2; oy <= 2; oy++)
      for (let ox = -2; ox <= 2; ox++) {
        const x = px + ox,
          y = py + oy;
        if (x >= 0 && y >= 0 && x < navW && y < navH) seed(y * navW + x);
      }
  }
  while (head < tail) {
    const c = navQ[head++],
      x = c % navW,
      nd = navDist[c] + 1;
    const visit = n => {
      if (navOpen[n] && navDist[n] > nd) {
        navDist[n] = nd;
        navQ[tail++] = n;
      }
    };
    if (x > 0) visit(c - 1);
    if (x < navW - 1) visit(c + 1);
    if (c >= navW) visit(c - navW);
    if (c < navOpen.length - navW) visit(c + navW);
  }
}

// keep the grid and field current; called once a frame while playing
function updNav() {
  if (navObs !== obstacles) buildNavGrid();
  if (navCellOf(P.x, P.y) !== navPC) buildNavField();
}

// the neighbour of cell c that is closest to the player (diagonals only when both sides are open)
function navNext(c) {
  const x = c % navW,
    y = Math.floor(c / navW);
  let best = -1,
    bd = navDist[c];
  for (let oy = -1; oy <= 1; oy++)
    for (let ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue;
      const nx = x + ox,
        ny = y + oy;
      if (nx < 0 || ny < 0 || nx >= navW || ny >= navH) continue;
      const n = ny * navW + nx;
      if (!navOpen[n]) continue;
      if (ox && oy && !(navOpen[y * navW + nx] && navOpen[ny * navW + x])) continue;
      const d = navDist[n] + (ox && oy ? 0.4 : 0);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
  return best;
}

// Where enemy e should head for to reach the player: the player itself when the way is clear,
// otherwise a waypoint along the flow field. Re-planned a few times a second, not every frame.
// Sets e.navX/e.navY and e.navSee (true when it is heading straight for the player).
function navTarget(e, dt) {
  e.navT = (e.navT || 0) - dt;
  if (e.navT > 0 && e.navX !== undefined) {
    if (e.navSee) {
      e.navX = P.x;
      e.navY = P.y;
    }
    return;
  }
  e.navT = rnd(0.12, 0.22);
  if (clearPath(e.x, e.y, P.x, P.y, e.r * 0.8)) {
    e.navSee = true;
    e.navX = P.x;
    e.navY = P.y;
    return;
  }
  e.navSee = false;
  let c = navCellOf(e.x, e.y);
  // pushed up against a wall: start from the best open cell next to it
  if (!navOpen[c] || navDist[c] === NAV_FAR) {
    const n = navNext(c);
    if (n < 0 || navDist[n] === NAV_FAR) {
      e.navX = P.x;
      e.navY = P.y;
      return;
    }
    c = n;
  }
  // walk the field and keep the farthest cell still in a straight, wide-enough line
  const path = [c];
  for (let i = 0; i < NAV_LOOK && navDist[c] > 0; i++) {
    c = navNext(c);
    if (c < 0) break;
    path.push(c);
  }
  let pick = path[Math.min(1, path.length - 1)];
  for (let i = path.length - 1; i > 0; i--)
    if (clearPath(e.x, e.y, navCX(path[i]), navCY(path[i]), e.r * 0.9)) {
      pick = path[i];
      break;
    }
  e.navX = navCX(pick);
  e.navY = navCY(pick);
}
