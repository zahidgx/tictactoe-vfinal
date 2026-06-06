export const WINNING_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const MAX_SERIES_ROUNDS = 5;
export const SERIES_WINS_TO_WIN = 3;

const MOVE_PRIORITY = [4, 0, 2, 6, 8, 1, 3, 5, 7];

export function createEmptyBoard() {
  return Array(9).fill('');
}

export function normalizeBoard(board = []) {
  return Array.from({ length: 9 }, (_, index) => {
    const value = Array.isArray(board) ? board[index] : '';
    return value === 'X' || value === 'O' ? value : '';
  });
}

export function getOpponent(player) {
  return player === 'X' ? 'O' : 'X';
}

export function getGameResult(board) {
  const cells = normalizeBoard(board);

  for (const line of WINNING_LINES) {
    const [a, b, c] = line;

    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
      return {
        status: 'win',
        winner: cells[a],
        winningLine: line,
      };
    }
  }

  if (cells.every(Boolean)) {
    return {
      status: 'draw',
      winner: 'draw',
      winningLine: [],
    };
  }

  return {
    status: 'playing',
    winner: null,
    winningLine: [],
  };
}

export function getSeriesResult(score, completedRounds) {
  const winsX = score?.X ?? 0;
  const winsO = score?.O ?? 0;

  if (winsX >= SERIES_WINS_TO_WIN) {
    return {
      status: 'finished',
      winner: 'X',
      reason: 'wins',
    };
  }

  if (winsO >= SERIES_WINS_TO_WIN) {
    return {
      status: 'finished',
      winner: 'O',
      reason: 'wins',
    };
  }

  if (completedRounds >= MAX_SERIES_ROUNDS) {
    if (winsX > winsO) {
      return {
        status: 'finished',
        winner: 'X',
        reason: 'maxRounds',
      };
    }

    if (winsO > winsX) {
      return {
        status: 'finished',
        winner: 'O',
        reason: 'maxRounds',
      };
    }

    return {
      status: 'finished',
      winner: 'draw',
      reason: 'maxRounds',
    };
  }

  return {
    status: 'playing',
    winner: null,
    reason: null,
  };
}

export function getRandomMove(board) {
  const cells = normalizeBoard(board);
  const empty = getEmptyCells(cells);

  if (empty.length === 0) {
    return null;
  }

  return empty[Math.floor(Math.random() * empty.length)];
}

export function getTacticalMove(board, bot = 'O', human = 'X') {
  const cells = normalizeBoard(board);
  const empty = getEmptyCells(cells);

  if (empty.length === 0) {
    return null;
  }

  return (
    findWinningMove(cells, empty, bot) ??
    findWinningMove(cells, empty, human) ??
    firstAvailableByPriority(empty) ??
    getRandomMove(cells)
  );
}

export function getBestMove(board, bot = 'O', human = 'X') {
  const cells = normalizeBoard(board);
  const empty = getEmptyCells(cells);

  if (empty.length === 0) {
    return null;
  }

  let bestScore = -Infinity;
  let bestMoves = [];

  for (const move of empty) {
    const nextBoard = [...cells];
    nextBoard[move] = bot;
    const score = minimax(nextBoard, false, bot, human, 0);

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return firstAvailableByPriority(bestMoves);
}

function minimax(board, isBotTurn, bot, human, depth) {
  const result = getGameResult(board);

  if (result.status === 'win') {
    return result.winner === bot ? 10 - depth : depth - 10;
  }

  if (result.status === 'draw') {
    return 0;
  }

  const empty = getEmptyCells(board);

  if (isBotTurn) {
    let bestScore = -Infinity;

    for (const move of empty) {
      const nextBoard = [...board];
      nextBoard[move] = bot;
      bestScore = Math.max(
        bestScore,
        minimax(nextBoard, false, bot, human, depth + 1)
      );
    }

    return bestScore;
  }

  let bestScore = Infinity;

  for (const move of empty) {
    const nextBoard = [...board];
    nextBoard[move] = human;
    bestScore = Math.min(
      bestScore,
      minimax(nextBoard, true, bot, human, depth + 1)
    );
  }

  return bestScore;
}

function getEmptyCells(board) {
  return board
    .map((value, index) => (value ? null : index))
    .filter((index) => index !== null);
}

function findWinningMove(board, empty, player) {
  for (const move of empty) {
    const nextBoard = [...board];
    nextBoard[move] = player;

    if (getGameResult(nextBoard).status === 'win') {
      return move;
    }
  }

  return null;
}

function firstAvailableByPriority(moves) {
  return MOVE_PRIORITY.find((move) => moves.includes(move)) ?? null;
}
