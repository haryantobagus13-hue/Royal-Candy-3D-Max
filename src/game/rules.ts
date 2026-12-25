import {BOARD_SIZE, CANDY_COLORS} from '../data/levels';
import {
  CandyColor,
  CandyPiece,
  CellState,
  Coord,
  LevelDef,
  LevelObjective,
  MatchGroup,
  ObjectiveProgress,
  SpecialType,
} from '../types/candy';

let nextPieceId = 1;

export function resetPieceIdCounter(start = 1) {
  nextPieceId = start;
}

export function allocPiece(
  color: CandyColor,
  special: SpecialType = 'none',
  opts?: {isIngredient?: boolean; locked?: boolean},
): CandyPiece {
  return {
    id: nextPieceId++,
    color,
    special,
    isIngredient: opts?.isIngredient ?? false,
    locked: opts?.locked ?? false,
  };
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

export function areAdjacent(a: Coord, b: Coord): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function pickRandomColor(colorCount: number, rng: () => number = Math.random): CandyColor {
  const n = Math.max(4, Math.min(CANDY_COLORS.length, colorCount));
  return CANDY_COLORS[Math.floor(rng() * n)];
}

export interface RunCounters {
  score: number;
  jellyRemaining: number;
  frostingRemaining: number;
  ingredientsDropped: number;
  ingredientsSpawned: number;
  collectedColors: Record<CandyColor, number>;
}

export function createInitialCounters(board: CellState[][]): RunCounters {
  let jellyRemaining = 0;
  let frostingRemaining = 0;
  let ingredientsSpawned = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      jellyRemaining += board[r][c].jelly;
      if (board[r][c].frosting > 0) frostingRemaining += 1;
      if (board[r][c].piece?.isIngredient) ingredientsSpawned += 1;
    }
  }
  return {
    score: 0,
    jellyRemaining,
    frostingRemaining,
    ingredientsDropped: 0,
    ingredientsSpawned,
    collectedColors: {
      ruby: 0,
      amber: 0,
      emerald: 0,
      sapphire: 0,
      amethyst: 0,
      coral: 0,
    },
  };
}

export function countJellyLayers(board: CellState[][]): number {
  let sum = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) sum += board[r][c].jelly;
  }
  return sum;
}

export function countFrostingCells(board: CellState[][]): number {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].frosting > 0) count += 1;
    }
  }
  return count;
}

export function computeInitialObjectiveTargets(board: CellState[][], level: LevelDef) {
  const initialJelly = countJellyLayers(board);
  const initialFrosting = countFrostingCells(board);
  return {initialJelly, initialFrosting};
}

export function evaluateObjectives(
  level: LevelDef,
  counters: RunCounters,
  initialJelly: number,
  initialFrosting: number,
): ObjectiveProgress[] {
  return level.objectives.map((objective: LevelObjective) => {
    if (objective.kind === 'score') {
      const current = Math.min(objective.target, counters.score);
      return {objective, current, target: objective.target, completed: counters.score >= objective.target};
    }
    if (objective.kind === 'jelly') {
      const cleared = Math.max(0, initialJelly - counters.jellyRemaining);
      const target = initialJelly > 0 ? initialJelly : objective.target;
      return {objective, current: Math.min(target, cleared), target, completed: cleared >= target};
    }
    if (objective.kind === 'frosting') {
      const cleared = Math.max(0, initialFrosting - counters.frostingRemaining);
      const target = initialFrosting > 0 ? initialFrosting : objective.target;
      return {objective, current: Math.min(target, cleared), target, completed: cleared >= target};
    }
    if (objective.kind === 'ingredient') {
      const target = level.ingredientsToSpawn ?? objective.target;
      const current = Math.min(target, counters.ingredientsDropped);
      return {objective, current, target, completed: counters.ingredientsDropped >= target};
    }
    const count = counters.collectedColors[objective.color] ?? 0;
    return {
      objective,
      current: Math.min(objective.target, count),
      target: objective.target,
      completed: count >= objective.target,
    };
  });
}

export function allObjectivesComplete(progress: ObjectiveProgress[]): boolean {
  return progress.every((p) => p.completed);
}

export function computeStars(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

export function createBoardForLevel(level: LevelDef, rng: () => number = Math.random): CellState[][] {
  const board: CellState[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: CellState[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      row.push({row: r, col: c, jelly: 0, frosting: 0, piece: null});
    }
    board.push(row);
  }

  for (const [r, c, layers] of level.jellyMap ?? []) {
    if (inBounds(r, c)) board[r][c].jelly = layers;
  }
  for (const [r, c, layers] of level.frostingMap ?? []) {
    if (inBounds(r, c)) board[r][c].frosting = layers;
  }

  // Fill non-frosting cells avoiding immediate 3-in-a-row matches
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].frosting > 0) continue;
      let color = pickRandomColor(level.colors, rng);
      for (let attempt = 0; attempt < 24; attempt++) {
        const matchH =
          c >= 2 &&
          board[r][c - 1].piece &&
          board[r][c - 2].piece &&
          !board[r][c - 1].piece!.isIngredient &&
          !board[r][c - 2].piece!.isIngredient &&
          board[r][c - 1].piece!.color === color &&
          board[r][c - 2].piece!.color === color;
        const matchV =
          r >= 2 &&
          board[r - 1][c].piece &&
          board[r - 2][c].piece &&
          !board[r - 1][c].piece!.isIngredient &&
          !board[r - 2][c].piece!.isIngredient &&
          board[r - 1][c].piece!.color === color &&
          board[r - 2][c].piece!.color === color;
        if (!matchH && !matchV) break;
        color = pickRandomColor(level.colors, rng);
      }
      board[r][c].piece = allocPiece(color);
    }
  }

  // Apply locks
  for (const [r, c] of level.lockMap ?? []) {
    if (inBounds(r, c) && board[r][c].piece) {
      board[r][c].piece!.locked = true;
    }
  }

  // Place initial ingredient(s) in top rows for drop levels
  if (level.ingredientsToSpawn && level.ingredientsToSpawn > 0) {
    const candidateCols = [2, 5, 3, 4, 1, 6];
    const spawnCount = Math.min(level.ingredientsToSpawn, 2);
    for (let i = 0; i < spawnCount; i++) {
      const col = candidateCols[i % candidateCols.length];
      for (let r = 0; r < 3; r++) {
        if (board[r][col].frosting === 0 && board[r][col].piece && !board[r][col].piece!.locked) {
          board[r][col].piece = allocPiece('amber', 'none', {isIngredient: true});
          break;
        }
      }
    }
  }

  // Ensure at least one valid move exists at start
  if (findValidMoves(board).length === 0) {
    shuffleBoardInPlace(board, rng);
  }
  return board;
}

function matchableColor(cell: CellState): CandyColor | null {
  const p = cell.piece;
  if (!p || cell.frosting > 0 || p.isIngredient || p.special === 'color-bomb') return null;
  return p.color;
}

interface RawRun {
  orientation: 'h' | 'v';
  color: CandyColor;
  cells: Coord[];
}

export function findMatches(board: CellState[][], preferredSpawns: Coord[] = []): MatchGroup[] {
  const runs: RawRun[] = [];

  // Horizontal runs
  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const col = matchableColor(board[r][c]);
      if (!col) {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < BOARD_SIZE && matchableColor(board[r][end]) === col) end++;
      if (end - c >= 3) {
        const cells: Coord[] = [];
        for (let k = c; k < end; k++) cells.push({row: r, col: k});
        runs.push({orientation: 'h', color: col, cells});
      }
      c = end;
    }
  }

  // Vertical runs
  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const col = matchableColor(board[r][c]);
      if (!col) {
        r++;
        continue;
      }
      let end = r + 1;
      while (end < BOARD_SIZE && matchableColor(board[end][c]) === col) end++;
      if (end - r >= 3) {
        const cells: Coord[] = [];
        for (let k = r; k < end; k++) cells.push({row: k, col: c});
        runs.push({orientation: 'v', color: col, cells});
      }
      r = end;
    }
  }

  if (runs.length === 0) return [];

  // Merge intersecting runs of the same color (detect L/T wrapped matches)
  const used = new Array<boolean>(runs.length).fill(false);
  const groups: MatchGroup[] = [];

  const cellKey = (p: Coord) => `${p.row},${p.col}`;

  for (let i = 0; i < runs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const cluster: RawRun[] = [runs[i]];
    const keys = new Set(runs[i].cells.map(cellKey));
    let expanded = true;

    while (expanded) {
      expanded = false;
      for (let j = 0; j < runs.length; j++) {
        if (used[j] || runs[j].color !== runs[i].color) continue;
        if (runs[j].cells.some((c) => keys.has(cellKey(c)))) {
          used[j] = true;
          cluster.push(runs[j]);
          for (const c of runs[j].cells) keys.add(cellKey(c));
          expanded = true;
        }
      }
    }

    const uniqueCells: Coord[] = [];
    const seen = new Set<string>();
    for (const run of cluster) {
      for (const c of run.cells) {
        const k = cellKey(c);
        if (!seen.has(k)) {
          seen.add(k);
          uniqueCells.push(c);
        }
      }
    }

    const hasH = cluster.some((r) => r.orientation === 'h');
    const hasV = cluster.some((r) => r.orientation === 'v');
    const maxRunLen = Math.max(...cluster.map((r) => r.cells.length));

    let spawnSpecial: SpecialType = 'none';
    if (maxRunLen >= 5) {
      spawnSpecial = 'color-bomb';
    } else if (hasH && hasV) {
      spawnSpecial = 'wrapped';
    } else if (maxRunLen === 4) {
      // Match-4 horizontal creates vertical stripe or horizontal? Classic Candy Crush: swap direction / run orientation
      spawnSpecial = cluster[0].orientation === 'h' ? 'striped-v' : 'striped-h';
    }

    let spawnAt = uniqueCells[Math.floor(uniqueCells.length / 2)];
    for (const pref of preferredSpawns) {
      if (uniqueCells.some((c) => c.row === pref.row && c.col === pref.col)) {
        spawnAt = pref;
        break;
      }
    }

    groups.push({
      cells: uniqueCells,
      color: runs[i].color,
      orientation: hasH && hasV ? 'lt' : cluster[0].orientation,
      spawnSpecial,
      spawnAt,
    });
  }

  return groups;
}

export function canSwapCells(board: CellState[][], a: Coord, b: Coord): boolean {
  if (!inBounds(a.row, a.col) || !inBounds(b.row, b.col)) return false;
  if (!areAdjacent(a, b)) return false;
  const ca = board[a.row][a.col];
  const cb = board[b.row][b.col];
  if (ca.frosting > 0 || cb.frosting > 0) return false;
  if (!ca.piece || !cb.piece) return false;
  if (ca.piece.locked || cb.piece.locked) return false;
  return true;
}

export function isSpecialComboSwap(board: CellState[][], a: Coord, b: Coord): boolean {
  if (!canSwapCells(board, a, b)) return false;
  const pa = board[a.row][a.col].piece!;
  const pb = board[b.row][b.col].piece!;
  if (pa.isIngredient || pb.isIngredient) return false;
  if (pa.special === 'color-bomb' || pb.special === 'color-bomb') return true;
  if (pa.special !== 'none' && pb.special !== 'none') return true;
  return false;
}

export function swapPiecesInPlace(board: CellState[][], a: Coord, b: Coord): void {
  const temp = board[a.row][a.col].piece;
  board[a.row][a.col].piece = board[b.row][b.col].piece;
  board[b.row][b.col].piece = temp;
}

export function findValidMoves(board: CellState[][]): Array<[Coord, Coord]> {
  const moves: Array<[Coord, Coord]> = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const a = {row: r, col: c};
      const neighbors: Coord[] = [
        {row: r, col: c + 1},
        {row: r + 1, col: c},
      ];
      for (const b of neighbors) {
        if (!canSwapCells(board, a, b)) continue;
        if (isSpecialComboSwap(board, a, b)) {
          moves.push([a, b]);
          continue;
        }
        swapPiecesInPlace(board, a, b);
        const matches = findMatches(board);
        swapPiecesInPlace(board, a, b);
        if (matches.length > 0) moves.push([a, b]);
      }
    }
  }
  return moves;
}

export function findHintMove(board: CellState[][]): [Coord, Coord] | null {
  const moves = findValidMoves(board);
  if (moves.length === 0) return null;
  // Prefer special combos first, otherwise return the first valid move
  for (const [a, b] of moves) {
    if (isSpecialComboSwap(board, a, b)) return [a, b];
  }
  return moves[0];
}

export interface BeamEvent {
  kind: 'row' | 'col' | 'bomb' | 'lightning' | 'supernova';
  row: number;
  col: number;
  targetRow?: number;
  targetCol?: number;
  color: CandyColor;
}

export interface ClearStepResult {
  clearedCells: Coord[];
  unlockedCells: Coord[];
  frostingHitCells: Coord[];
  jellyHitCells: Coord[];
  spawnedSpecials: Array<{coord: Coord; piece: CandyPiece}>;
  beams: BeamEvent[];
  pointsEarned: number;
  comboLabel: string | null;
  heavyBlast: boolean;
}

function addCoordSet(set: Set<string>, out: Coord[], r: number, c: number) {
  if (!inBounds(r, c)) return;
  const k = `${r},${c}`;
  if (!set.has(k)) {
    set.add(k);
    out.push({row: r, col: c});
  }
}

export function expandSpecialBlast(
  board: CellState[][],
  initial: Coord[],
  targetColorOverride?: CandyColor,
): {allCells: Coord[]; beams: BeamEvent[]; heavyBlast: boolean} {
  const visited = new Set<string>();
  const triggeredSpecials = new Set<string>();
  const queue: Coord[] = [...initial];
  const allCells: Coord[] = [];
  const beams: BeamEvent[] = [];
  let heavyBlast = false;

  for (const c of initial) {
    addCoordSet(visited, allCells, c.row, c.col);
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const key = `${cur.row},${cur.col}`;
    if (triggeredSpecials.has(key)) continue;
    const cell = board[cur.row][cur.col];
    const p = cell.piece;
    if (!p || p.special === 'none' || p.isIngredient) continue;

    triggeredSpecials.add(key);
    heavyBlast = true;

    if (p.special === 'striped-h') {
      beams.push({kind: 'row', row: cur.row, col: cur.col, color: p.color});
      for (let c = 0; c < BOARD_SIZE; c++) {
        const nk = `${cur.row},${c}`;
        if (!visited.has(nk)) {
          visited.add(nk);
          allCells.push({row: cur.row, col: c});
          queue.push({row: cur.row, col: c});
        }
      }
    } else if (p.special === 'striped-v') {
      beams.push({kind: 'col', row: cur.row, col: cur.col, color: p.color});
      for (let r = 0; r < BOARD_SIZE; r++) {
        const nk = `${r},${cur.col}`;
        if (!visited.has(nk)) {
          visited.add(nk);
          allCells.push({row: r, col: cur.col});
          queue.push({row: r, col: cur.col});
        }
      }
    } else if (p.special === 'wrapped') {
      beams.push({kind: 'bomb', row: cur.row, col: cur.col, color: p.color});
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = cur.row + dr;
          const nc = cur.col + dc;
          if (!inBounds(nr, nc)) continue;
          const nk = `${nr},${nc}`;
          if (!visited.has(nk)) {
            visited.add(nk);
            allCells.push({row: nr, col: nc});
            queue.push({row: nr, col: nc});
          }
        }
      }
    } else if (p.special === 'color-bomb') {
      const targetColor = targetColorOverride ?? findMostCommonColor(board);
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const target = board[r][c].piece;
          if (target && !target.isIngredient && target.color === targetColor) {
            beams.push({
              kind: 'lightning',
              row: cur.row,
              col: cur.col,
              targetRow: r,
              targetCol: c,
              color: targetColor,
            });
            const nk = `${r},${c}`;
            if (!visited.has(nk)) {
              visited.add(nk);
              allCells.push({row: r, col: c});
              queue.push({row: r, col: c});
            }
          }
        }
      }
    }
  }

  return {allCells, beams, heavyBlast};
}

export function findMostCommonColor(board: CellState[][]): CandyColor {
  const counts: Record<CandyColor, number> = {
    ruby: 0, amber: 0, emerald: 0, sapphire: 0, amethyst: 0, coral: 0,
  };
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const p = board[r][c].piece;
      if (p && !p.isIngredient && p.special !== 'color-bomb') {
        counts[p.color] += 1;
      }
    }
  }
  let best: CandyColor = 'ruby';
  for (const col of CANDY_COLORS) {
    if (counts[col] > counts[best]) best = col;
  }
  return best;
}

export function resolveSpecialCombo(
  board: CellState[][],
  a: Coord,
  b: Coord,
  counters: RunCounters,
  comboMultiplier: number,
): ClearStepResult {
  const pa = board[a.row][a.col].piece!;
  const pb = board[b.row][b.col].piece!;
  const targetSet = new Set<string>();
  const targetList: Coord[] = [];
  const beams: BeamEvent[] = [];
  let comboLabel = 'Kombo Spesial!';
  let targetColor: CandyColor | undefined;

  const isStriped = (s: SpecialType) => s === 'striped-h' || s === 'striped-v';

  if (pa.special === 'color-bomb' && pb.special === 'color-bomb') {
    comboLabel = 'SUPERNOVA!';
    beams.push({kind: 'supernova', row: b.row, col: b.col, color: 'amber'});
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) addCoordSet(targetSet, targetList, r, c);
    }
  } else if (pa.special === 'color-bomb' || pb.special === 'color-bomb') {
    const other = pa.special === 'color-bomb' ? pb : pa;
    targetColor = other.color;
    addCoordSet(targetSet, targetList, a.row, a.col);
    addCoordSet(targetSet, targetList, b.row, b.col);

    if (isStriped(other.special)) {
      comboLabel = 'Badai Pelangi!';
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const p = board[r][c].piece;
          if (p && !p.isIngredient && p.color === targetColor) {
            p.special = (r + c) % 2 === 0 ? 'striped-h' : 'striped-v';
            addCoordSet(targetSet, targetList, r, c);
          }
        }
      }
    } else if (other.special === 'wrapped') {
      comboLabel = 'Ledakan Pelangi!';
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const p = board[r][c].piece;
          if (p && !p.isIngredient && p.color === targetColor) {
            p.special = 'wrapped';
            addCoordSet(targetSet, targetList, r, c);
          }
        }
      }
    } else {
      comboLabel = 'Bom Pelangi!';
    }
  } else if (isStriped(pa.special) && isStriped(pb.special)) {
    comboLabel = 'Silang Kilat!';
    beams.push({kind: 'row', row: b.row, col: b.col, color: pb.color});
    beams.push({kind: 'col', row: b.row, col: b.col, color: pa.color});
    for (let i = 0; i < BOARD_SIZE; i++) {
      addCoordSet(targetSet, targetList, b.row, i);
      addCoordSet(targetSet, targetList, i, b.col);
    }
  } else if ((isStriped(pa.special) && pb.special === 'wrapped') || (pa.special === 'wrapped' && isStriped(pb.special))) {
    comboLabel = 'Silang Raksasa!';
    for (let d = -1; d <= 1; d++) {
      const rr = b.row + d;
      const cc = b.col + d;
      if (rr >= 0 && rr < BOARD_SIZE) {
        beams.push({kind: 'row', row: rr, col: b.col, color: pb.color});
        for (let c = 0; c < BOARD_SIZE; c++) addCoordSet(targetSet, targetList, rr, c);
      }
      if (cc >= 0 && cc < BOARD_SIZE) {
        beams.push({kind: 'col', row: b.row, col: cc, color: pa.color});
        for (let r = 0; r < BOARD_SIZE; r++) addCoordSet(targetSet, targetList, r, cc);
      }
    }
  } else if (pa.special === 'wrapped' && pb.special === 'wrapped') {
    comboLabel = 'Bom Ganda 5×5!';
    beams.push({kind: 'bomb', row: b.row, col: b.col, color: pb.color});
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        addCoordSet(targetSet, targetList, b.row + dr, b.col + dc);
      }
    }
  }

  const expanded = expandSpecialBlast(board, targetList, targetColor);
  const res = applyClearToBoard(board, expanded.allCells, [], counters, comboMultiplier, true);
  return {
    ...res,
    beams: [...beams, ...expanded.beams],
    comboLabel,
    heavyBlast: true,
  };
}

export function resolveMatchGroups(
  board: CellState[][],
  groups: MatchGroup[],
  counters: RunCounters,
  comboMultiplier: number,
): ClearStepResult {
  const seedCells: Coord[] = [];
  const seedSet = new Set<string>();
  const spawns: Array<{coord: Coord; color: CandyColor; special: SpecialType}> = [];

  for (const g of groups) {
    for (const c of g.cells) addCoordSet(seedSet, seedCells, c.row, c.col);
    if (g.spawnSpecial !== 'none') {
      spawns.push({coord: g.spawnAt, color: g.color, special: g.spawnSpecial});
    }
  }

  const expanded = expandSpecialBlast(board, seedCells);
  const res = applyClearToBoard(
    board,
    expanded.allCells,
    spawns,
    counters,
    comboMultiplier,
    expanded.heavyBlast,
  );
  return {
    ...res,
    beams: expanded.beams,
  };
}

export function applyClearToBoard(
  board: CellState[][],
  coords: Coord[],
  spawns: Array<{coord: Coord; color: CandyColor; special: SpecialType}>,
  counters: RunCounters,
  comboMultiplier: number,
  heavyBlast: boolean,
): ClearStepResult {
  const spawnMap = new Map<string, {color: CandyColor; special: SpecialType}>();
  for (const s of spawns) spawnMap.set(`${s.coord.row},${s.coord.col}`, {color: s.color, special: s.special});

  const clearedCells: Coord[] = [];
  const unlockedCells: Coord[] = [];
  const frostingHitCells: Coord[] = [];
  const frostingHitSet = new Set<string>();
  const jellyHitCells: Coord[] = [];
  const spawnedSpecials: Array<{coord: Coord; piece: CandyPiece}> = [];

  let pointsEarned = 0;

  for (const coord of coords) {
    if (!inBounds(coord.row, coord.col)) continue;
    const cell = board[coord.row][coord.col];

    // If cell has frosting directly hit by a special blast
    if (cell.frosting > 0) {
      const fk = `${coord.row},${coord.col}`;
      if (!frostingHitSet.has(fk)) {
        frostingHitSet.add(fk);
        cell.frosting -= 1;
        frostingHitCells.push(coord);
        if (cell.frosting === 0) counters.frostingRemaining = Math.max(0, counters.frostingRemaining - 1);
        pointsEarned += 80 * comboMultiplier;
      }
      continue;
    }

    const p = cell.piece;
    if (!p || p.isIngredient) continue;

    // Damage syrup lock first (piece stays!)
    if (p.locked) {
      p.locked = false;
      unlockedCells.push(coord);
      pointsEarned += 75 * comboMultiplier;
      continue;
    }

    // Clear jelly layer under piece
    if (cell.jelly > 0) {
      cell.jelly -= 1;
      counters.jellyRemaining = Math.max(0, counters.jellyRemaining - 1);
      jellyHitCells.push(coord);
      pointsEarned += 100 * comboMultiplier;
    }

    counters.collectedColors[p.color] = (counters.collectedColors[p.color] ?? 0) + 1;
    clearedCells.push(coord);
    pointsEarned += (p.special !== 'none' ? 160 : 60) * comboMultiplier;

    const sk = `${coord.row},${coord.col}`;
    const sp = spawnMap.get(sk);
    if (sp) {
      const newSpecial = allocPiece(sp.color, sp.special);
      cell.piece = newSpecial;
      spawnedSpecials.push({coord, piece: newSpecial});
    } else {
      cell.piece = null;
    }

    // Adjacent frosting takes 1 hit from normal matches
    const dirs: Coord[] = [
      {row: coord.row - 1, col: coord.col},
      {row: coord.row + 1, col: coord.col},
      {row: coord.row, col: coord.col - 1},
      {row: coord.row, col: coord.col + 1},
    ];
    for (const d of dirs) {
      if (!inBounds(d.row, d.col)) continue;
      const nc = board[d.row][d.col];
      const fk = `${d.row},${d.col}`;
      if (nc.frosting > 0 && !frostingHitSet.has(fk)) {
        frostingHitSet.add(fk);
        nc.frosting -= 1;
        frostingHitCells.push(d);
        if (nc.frosting === 0) counters.frostingRemaining = Math.max(0, counters.frostingRemaining - 1);
        pointsEarned += 80 * comboMultiplier;
      }
    }
  }

  counters.score += Math.round(pointsEarned);

  let comboLabel: string | null = null;
  if (comboMultiplier >= 4) comboLabel = 'LUAR BIASA!';
  else if (comboMultiplier === 3) comboLabel = 'LEZAT!';
  else if (comboMultiplier === 2) comboLabel = 'MANIS!';
  else if (clearedCells.length >= 5 || heavyBlast) comboLabel = 'SEMPURNA!';

  return {
    clearedCells,
    unlockedCells,
    frostingHitCells,
    jellyHitCells,
    spawnedSpecials,
    beams: [],
    pointsEarned: Math.round(pointsEarned),
    comboLabel,
    heavyBlast: heavyBlast || clearedCells.length >= 6,
  };
}

export interface GravityMove {
  pieceId: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  isNew: boolean;
}

export function applyGravityAndRefill(
  board: CellState[][],
  level: LevelDef,
  counters: RunCounters,
  rng: () => number = Math.random,
): {moves: GravityMove[]; droppedIngredients: Coord[]} {
  const moves: GravityMove[] = [];
  const droppedIngredients: Coord[] = [];

  // First check if any ingredient reached bottom row
  for (let c = 0; c < BOARD_SIZE; c++) {
    const bottomPiece = board[BOARD_SIZE - 1][c].piece;
    if (bottomPiece?.isIngredient) {
      board[BOARD_SIZE - 1][c].piece = null;
      counters.ingredientsDropped += 1;
      counters.score += 500;
      droppedIngredients.push({row: BOARD_SIZE - 1, col: c});
    }
  }

  // Gravity per column; frosting blocks & locked candies act as barriers for pieces above
  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeRow = BOARD_SIZE - 1;
    while (writeRow >= 0) {
      if (board[writeRow][c].frosting > 0 || board[writeRow][c].piece?.locked) {
        writeRow--;
        continue;
      }
      if (board[writeRow][c].piece !== null) {
        writeRow--;
        continue;
      }
      // Find nearest movable piece above before hitting frosting/lock
      let readRow = writeRow - 1;
      while (readRow >= 0) {
        if (board[readRow][c].frosting > 0 || board[readRow][c].piece?.locked) {
          readRow = -1;
          break;
        }
        if (board[readRow][c].piece !== null) break;
        readRow--;
      }
      if (readRow >= 0 && board[readRow][c].piece) {
        const piece = board[readRow][c].piece!;
        board[writeRow][c].piece = piece;
        board[readRow][c].piece = null;
        moves.push({
          pieceId: piece.id,
          fromRow: readRow,
          fromCol: c,
          toRow: writeRow,
          toCol: c,
          isNew: false,
        });
      }
      writeRow--;
    }

    // Spawn new pieces for empty slots above top-most barrier
    let spawnOffset = 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      if (board[r][c].frosting > 0 || board[r][c].piece?.locked) {
        // Fill empty spaces directly reachable from top only
        continue;
      }
      if (board[r][c].piece === null) {
        let shouldSpawnIngredient = false;
        if (
          level.ingredientsToSpawn &&
          counters.ingredientsSpawned < level.ingredientsToSpawn &&
          r <= 1 &&
          rng() < 0.35
        ) {
          shouldSpawnIngredient = true;
          counters.ingredientsSpawned += 1;
        }
        const piece = shouldSpawnIngredient
          ? allocPiece('amber', 'none', {isIngredient: true})
          : allocPiece(pickRandomColor(level.colors, rng));
        board[r][c].piece = piece;
        moves.push({
          pieceId: piece.id,
          fromRow: -spawnOffset,
          fromCol: c,
          toRow: r,
          toCol: c,
          isNew: true,
        });
        spawnOffset++;
      }
    }
  }

  // Re-check if an ingredient just landed on bottom row after fall
  for (let c = 0; c < BOARD_SIZE; c++) {
    const bottomPiece = board[BOARD_SIZE - 1][c].piece;
    if (bottomPiece?.isIngredient) {
      board[BOARD_SIZE - 1][c].piece = null;
      counters.ingredientsDropped += 1;
      counters.score += 500;
      droppedIngredients.push({row: BOARD_SIZE - 1, col: c});
    }
  }

  return {moves, droppedIngredients};
}

export function shuffleBoardInPlace(board: CellState[][], rng: () => number = Math.random): void {
  const slots: Coord[] = [];
  const pieces: CandyPiece[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (cell.frosting === 0 && cell.piece && !cell.piece.locked && !cell.piece.isIngredient) {
        slots.push({row: r, col: c});
        pieces.push(cell.piece);
      }
    }
  }
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  for (let i = 0; i < slots.length; i++) {
    board[slots[i].row][slots[i].col].piece = pieces[i];
  }
}

export function applyHammerBooster(
  board: CellState[][],
  coord: Coord,
  counters: RunCounters,
): ClearStepResult | null {
  if (!inBounds(coord.row, coord.col)) return null;
  const cell = board[coord.row][coord.col];
  if (cell.frosting === 0 && (!cell.piece || cell.piece.isIngredient)) return null;
  if (cell.frosting > 0) {
    return applyClearToBoard(board, [coord], [], counters, 1, false);
  }
  const expanded = expandSpecialBlast(board, [coord]);
  return {
    ...applyClearToBoard(board, expanded.allCells, [], counters, 1, expanded.heavyBlast),
    beams: expanded.beams,
  };
}

export function applySpawnBombBooster(board: CellState[][], coord: Coord): CandyPiece | null {
  if (!inBounds(coord.row, coord.col)) return null;
  const cell = board[coord.row][coord.col];
  if (cell.frosting > 0 || !cell.piece || cell.piece.isIngredient || cell.piece.locked) return null;
  cell.piece.special = 'color-bomb';
  return cell.piece;
}
