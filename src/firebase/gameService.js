import { db } from './firebase';
import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import {
  createEmptyBoard,
  getGameResult,
  getOpponent,
  getSeriesResult,
  normalizeBoard,
} from '../utils/gameLogic';

export const createRoom = async (roomId) => {
  const id = cleanRoomId(roomId);

  await setDoc(doc(db, 'rooms', id), {
    board: createEmptyBoard(),
    turn: 'X',
    playerCount: 1,
    players: {
      X: true,
      O: false,
    },
    status: 'waiting',
    winner: null,
    winningLine: [],
    score: {
      X: 0,
      O: 0,
      draws: 0,
    },
    round: 1,
    seriesStatus: 'playing',
    seriesWinner: null,
    message: 'Esperando rival',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return id;
};

export const joinRoom = async (roomId) => {
  const id = cleanRoomId(roomId);
  const roomRef = doc(db, 'rooms', id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('La sala no existe');
    }

    const data = roomSnap.data();

    if (data.playerCount >= 2 || data.players?.O) {
      throw new Error('La sala esta llena');
    }

    transaction.update(roomRef, {
      playerCount: 2,
      players: {
        ...(data.players ?? {}),
        X: true,
        O: true,
      },
      status: 'playing',
      message: 'Partida lista',
      updatedAt: serverTimestamp(),
    });
  });

  return id;
};

export const listenRoom = (roomId, callback) => {
  const id = cleanRoomId(roomId);

  return onSnapshot(doc(db, 'rooms', id), (docSnap) => {
    callback(docSnap.exists() ? docSnap.data() : null);
  });
};

export const makeMove = async (roomId, index, player) => {
  const id = cleanRoomId(roomId);
  const roomRef = doc(db, 'rooms', id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('La sala no existe');
    }

    const data = roomSnap.data();
    const board = normalizeBoard(data.board);

    if ((data.playerCount ?? 1) < 2) {
      throw new Error('Espera a que entre otro jugador');
    }

    if (data.status === 'waiting') {
      throw new Error('Espera a que entre otro jugador');
    }

    if (data.status === 'finished') {
      throw new Error('La partida ya termino');
    }

    if (data.turn !== player) {
      throw new Error('No es tu turno');
    }

    if (board[index]) {
      return;
    }

    board[index] = player;

    const result = getGameResult(board);
    const score = {
      X: data.score?.X ?? 0,
      O: data.score?.O ?? 0,
      draws: data.score?.draws ?? 0,
    };

    const updates = {
      board,
      lastMoveBy: player,
      updatedAt: serverTimestamp(),
    };

    if (result.status === 'win') {
      score[player] += 1;
      const seriesResult = getSeriesResult(score, data.round ?? 1);

      transaction.update(roomRef, {
        ...updates,
        score,
        status: 'finished',
        winner: player,
        winningLine: result.winningLine,
        seriesStatus: seriesResult.status,
        seriesWinner: seriesResult.winner,
        message: `Gano ${player}`,
      });

      return;
    }

    if (result.status === 'draw') {
      score.draws += 1;
      const seriesResult = getSeriesResult(score, data.round ?? 1);

      transaction.update(roomRef, {
        ...updates,
        score,
        status: 'finished',
        winner: 'draw',
        winningLine: [],
        seriesStatus: seriesResult.status,
        seriesWinner: seriesResult.winner,
        message: 'Empate',
      });

      return;
    }

    const nextTurn = getOpponent(player);

    transaction.update(roomRef, {
      ...updates,
      turn: nextTurn,
      status: 'playing',
      winner: null,
      winningLine: [],
      seriesStatus: 'playing',
      seriesWinner: null,
      message: `Turno de ${nextTurn}`,
    });
  });
};

export const resetRoom = async (roomId) => {
  const id = cleanRoomId(roomId);
  const roomRef = doc(db, 'rooms', id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('La sala no existe');
    }

    const data = roomSnap.data();
    const playerCount = data.playerCount ?? 1;

    transaction.update(roomRef, {
      board: createEmptyBoard(),
      turn: 'X',
      status: playerCount >= 2 ? 'playing' : 'waiting',
      winner: null,
      winningLine: [],
      round: (data.round ?? 1) + 1,
      seriesStatus: 'playing',
      seriesWinner: null,
      message: playerCount >= 2 ? 'Nueva ronda' : 'Esperando rival',
      updatedAt: serverTimestamp(),
    });
  });
};

export const resetMatch = async (roomId) => {
  const id = cleanRoomId(roomId);
  const roomRef = doc(db, 'rooms', id);

  await runTransaction(db, async (transaction) => {
    const roomSnap = await transaction.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('La sala no existe');
    }

    const data = roomSnap.data();
    const playerCount = data.playerCount ?? 1;

    transaction.update(roomRef, {
      board: createEmptyBoard(),
      turn: 'X',
      status: playerCount >= 2 ? 'playing' : 'waiting',
      winner: null,
      winningLine: [],
      score: {
        X: 0,
        O: 0,
        draws: 0,
      },
      round: 1,
      seriesStatus: 'playing',
      seriesWinner: null,
      message: playerCount >= 2 ? 'Marcador reiniciado' : 'Esperando rival',
      updatedAt: serverTimestamp(),
    });
  });
};

function cleanRoomId(roomId) {
  const id = String(roomId ?? '').trim().toUpperCase();

  if (!id) {
    throw new Error('Ingresa un codigo de sala');
  }

  return id;
}
