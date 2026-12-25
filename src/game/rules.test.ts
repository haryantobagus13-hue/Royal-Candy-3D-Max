import test from 'node:test';
import assert from 'node:assert/strict';
import {BOARD_SIZE, getLevelDef} from '../data/levels';
import {
  allObjectivesComplete,
  allocPiece,
  applyGravityAndRefill,
  applyHammerBooster,
  computeInitialObjectiveTargets,
  computeStars,
  createBoardForLevel,
  createInitialCounters,
  evaluateObjectives,
  findMatches,
  findValidMoves,
  resetPieceIdCounter,
  resolveMatchGroups,
  resolveSpecialCombo,
} from './rules';
import {CellState} from '../types/candy';

function emptyBoard(): CellState[][] {
  const board: CellState[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: CellState[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      row.push({row: r, col: c, jelly: 0, frosting: 0, piece: null});
    }
    board.push(row);
  }
  return board;
}

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('createBoardForLevel produces zero initial matches and at least one valid move', () => {
  resetPieceIdCounter();
  const rng = seededRng(42);
  for (const levelId of [1, 2, 5, 7, 12]) {
    const level = getLevelDef(levelId);
    const board = createBoardForLevel(level, rng);
    assert.equal(findMatches(board).length, 0, `Level ${levelId} should start with no matches`);
    assert.ok(findValidMoves(board).length > 0, `Level ${levelId} should start with valid moves`);
  }
});

test('findMatches detects horizontal 4-match as striped and 5-match as color-bomb', () => {
  resetPieceIdCounter();
  const board = emptyBoard();
  for (let c = 0; c < 4; c++) board[2][c].piece = allocPiece('ruby');
  const m4 = findMatches(board);
  assert.equal(m4.length, 1);
  assert.equal(m4[0].spawnSpecial, 'striped-v');

  board[2][4].piece = allocPiece('ruby');
  const m5 = findMatches(board);
  assert.equal(m5.length, 1);
  assert.equal(m5[0].spawnSpecial, 'color-bomb');
});

test('findMatches detects L/T intersection as wrapped special', () => {
  resetPieceIdCounter();
  const board = emptyBoard();
  board[3][2].piece = allocPiece('emerald');
  board[3][3].piece = allocPiece('emerald');
  board[3][4].piece = allocPiece('emerald');
  board[2][3].piece = allocPiece('emerald');
  board[4][3].piece = allocPiece('emerald');
  const matches = findMatches(board);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].orientation, 'lt');
  assert.equal(matches[0].spawnSpecial, 'wrapped');
});

test('resolveSpecialCombo supernova clears entire 8x8 board', () => {
  resetPieceIdCounter();
  const board = emptyBoard();
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      board[r][c].piece = allocPiece('sapphire');
    }
  }
  board[3][3].piece = allocPiece('ruby', 'color-bomb');
  board[3][4].piece = allocPiece('amber', 'color-bomb');
  const counters = createInitialCounters(board);
  const res = resolveSpecialCombo(board, {row: 3, col: 3}, {row: 3, col: 4}, counters, 1);
  assert.equal(res.clearedCells.length, BOARD_SIZE * BOARD_SIZE);
  assert.equal(res.comboLabel, 'SUPERNOVA!');
  assert.ok(counters.score > 3000);
});

test('resolveMatchGroups damages adjacent frosting and unlocks syrup lock before clearing', () => {
  resetPieceIdCounter();
  const board = emptyBoard();
  board[2][1].piece = allocPiece('ruby', 'none', {locked: true});
  board[2][2].piece = allocPiece('ruby');
  board[2][3].piece = allocPiece('ruby');
  board[2][4].frosting = 1;
  board[2][2].jelly = 1;
  const counters = createInitialCounters(board);
  const groups = findMatches(board);
  const res = resolveMatchGroups(board, groups, counters, 1);

  assert.equal(res.unlockedCells.length, 1);
  assert.equal(board[2][1].piece?.locked, false);
  assert.ok(board[2][1].piece !== null, 'Locked candy stays on board after unlock');
  assert.equal(board[2][4].frosting, 0, 'Adjacent frosting cracked');
  assert.equal(board[2][2].jelly, 0, 'Jelly cleared under match');
});

test('gravity drops ingredient to bottom row and records objective progress', () => {
  resetPieceIdCounter();
  const level = getLevelDef(6);
  const board = emptyBoard();
  board[6][3].piece = allocPiece('amber', 'none', {isIngredient: true});
  board[7][3].piece = null;
  const counters = createInitialCounters(board);
  const {droppedIngredients} = applyGravityAndRefill(board, level, counters, seededRng(9));
  assert.equal(droppedIngredients.length, 1);
  assert.equal(counters.ingredientsDropped, 1);
  assert.ok(counters.score >= 500);
});

test('applyHammerBooster destroys frosting or candy cleanly', () => {
  resetPieceIdCounter();
  const board = emptyBoard();
  board[1][1].frosting = 1;
  board[1][2].piece = allocPiece('coral');
  const counters = createInitialCounters(board);
  const hitFrost = applyHammerBooster(board, {row: 1, col: 1}, counters);
  assert.ok(hitFrost);
  assert.equal(board[1][1].frosting, 0);

  const hitCandy = applyHammerBooster(board, {row: 1, col: 2}, counters);
  assert.ok(hitCandy);
  assert.equal(board[1][2].piece, null);
});

test('star calculation and objective completion evaluate accurately', () => {
  const level = getLevelDef(1);
  assert.equal(computeStars(1000, level.starThresholds), 0);
  assert.equal(computeStars(level.starThresholds[0], level.starThresholds), 1);
  assert.equal(computeStars(level.starThresholds[1], level.starThresholds), 2);
  assert.equal(computeStars(level.starThresholds[2], level.starThresholds), 3);

  const board = createBoardForLevel(level, seededRng(7));
  const counters = createInitialCounters(board);
  const {initialJelly, initialFrosting} = computeInitialObjectiveTargets(board, level);
  assert.equal(allObjectivesComplete(evaluateObjectives(level, counters, initialJelly, initialFrosting)), false);
  counters.score = level.starThresholds[0];
  assert.equal(allObjectivesComplete(evaluateObjectives(level, counters, initialJelly, initialFrosting)), true);
});
