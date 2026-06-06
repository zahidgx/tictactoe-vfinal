import { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import Board from '../components/Board';
import {
  MAX_SERIES_ROUNDS,
  createEmptyBoard,
  getGameResult,
  getSeriesResult,
} from '../utils/gameLogic';

export default function GameScreen() {
  const router = useRouter();

  const [board, setBoard] = useState(createEmptyBoard());
  const [turn, setTurn] = useState('X');
  const [scoreX, setScoreX] = useState(0);
  const [scoreO, setScoreO] = useState(0);
  const [games, setGames] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [winningLine, setWinningLine] = useState([]);
  const [resultDialog, setResultDialog] = useState(null);

  function restartGame() {
    setBoard(createEmptyBoard());
    setTurn('X');
    setGames(1);
    setScoreX(0);
    setScoreO(0);
    setGameOver(false);
    setWinningLine([]);
    setResultDialog(null);
  }

  function continueAfterRound() {
    setBoard(createEmptyBoard());
    setTurn('X');
    setGameOver(false);
    setWinningLine([]);
    setResultDialog(null);
    setGames((prev) => prev + 1);
  }

  function handleResultAction() {
    if (resultDialog?.isSeriesEnd) {
      restartGame();
      return;
    }

    continueAfterRound();
  }

  function finishRound(result) {
    const nextScoreX = scoreX + (result.winner === 'X' ? 1 : 0);
    const nextScoreO = scoreO + (result.winner === 'O' ? 1 : 0);
    const seriesResult = getSeriesResult(
      {
        X: nextScoreX,
        O: nextScoreO,
      },
      games
    );
    const isSeriesEnd = seriesResult.status === 'finished';

    setScoreX(nextScoreX);
    setScoreO(nextScoreO);
    setGameOver(true);
    setWinningLine(result.winningLine);

    const title = isSeriesEnd
      ? 'Fin de la partida'
      : result.winner === 'draw'
        ? 'Empate'
        : `Gano jugador ${result.winner}`;
    const message = result.winner === 'draw'
      ? 'Nadie suma victoria en esta ronda'
      : `Punto para jugador ${result.winner}`;

    setResultDialog({
      title,
      message: isSeriesEnd ? getSeriesMessage(nextScoreX, nextScoreO) : message,
      primaryLabel: isSeriesEnd ? 'Nueva partida' : 'Siguiente ronda',
      isSeriesEnd,
      scoreX: nextScoreX,
      scoreO: nextScoreO,
    });
  }

  function handlePress(index) {
    if (gameOver || board[index]) {
      return;
    }

    const nextBoard = [...board];
    nextBoard[index] = turn;

    setBoard(nextBoard);

    const result = getGameResult(nextBoard);

    if (result.status !== 'playing') {
      finishRound(result);
      return;
    }

    setTurn(turn === 'X' ? 'O' : 'X');
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}>
          <Text style={styles.backButtonText}>Regresar</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Dos Jugadores</Text>

      <View style={styles.scoreRow}>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Partida</Text>
          <Text style={styles.scoreValue}>{games}/{MAX_SERIES_ROUNDS}</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>X</Text>
          <Text style={styles.scoreValue}>{scoreX}</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>O</Text>
          <Text style={styles.scoreValue}>{scoreO}</Text>
        </View>
      </View>

      <Text style={styles.turn}>Turno: {turn}</Text>

      <View style={styles.boardContainer}>
        <Board
          board={board}
          disabled={gameOver}
          onPress={handlePress}
          winningLine={winningLine}
        />
      </View>

      <TouchableOpacity style={styles.button} onPress={restartGame}>
        <Text style={styles.buttonText}>Reiniciar juego</Text>
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent
        visible={Boolean(resultDialog)}
        onRequestClose={handleResultAction}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.resultModal}>
            <Text style={styles.resultTitle}>{resultDialog?.title}</Text>
            <Text style={styles.resultMessage}>{resultDialog?.message}</Text>

            <View style={styles.resultScore}>
              <Text style={styles.resultScoreText}>X: {resultDialog?.scoreX ?? scoreX}</Text>
              <Text style={styles.resultScoreText}>O: {resultDialog?.scoreO ?? scoreO}</Text>
            </View>

            <TouchableOpacity style={styles.button} onPress={handleResultAction}>
              <Text style={styles.buttonText}>{resultDialog?.primaryLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.ghostButton} onPress={restartGame}>
              <Text style={styles.ghostButtonText}>Reiniciar juego</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function getSeriesMessage(scoreX, scoreO) {
  if (scoreX > scoreO) {
    return 'Jugador X gano la partida';
  }

  if (scoreO > scoreX) {
    return 'Jugador O gano la partida';
  }

  return 'La partida termino empatada';
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#101114',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 16,
  },

  topBar: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'flex-start',
  },

  backButton: {
    borderWidth: 1,
    borderColor: '#2D3036',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  backButtonText: {
    color: '#F3F4F6',
    fontWeight: '700',
  },

  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
  },

  scoreRow: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    gap: 10,
  },

  scoreBox: {
    flex: 1,
    backgroundColor: '#191B20',
    borderWidth: 1,
    borderColor: '#32343A',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },

  scoreLabel: {
    color: '#8F96A3',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },

  scoreValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },

  turn: {
    color: '#FF5A67',
    fontSize: 20,
    fontWeight: '900',
  },

  boardContainer: {
    alignItems: 'center',
  },

  button: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#E83A4A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },

  ghostButton: {
    borderWidth: 1,
    borderColor: '#3A3D46',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '100%',
  },

  ghostButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },

  resultModal: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#191B20',
    borderColor: '#32343A',
    borderWidth: 1,
    borderRadius: 18,
    padding: 22,
    gap: 14,
  },

  resultTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
  },

  resultMessage: {
    color: '#B6BDCA',
    fontSize: 15,
    textAlign: 'center',
  },

  resultScore: {
    backgroundColor: '#101114',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },

  resultScoreText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
