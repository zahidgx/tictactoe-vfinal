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
  getBestMove,
  getGameResult,
  getRandomMove,
  getSeriesResult,
  getTacticalMove,
} from '../utils/gameLogic';

const MODES = [
  { key: 'easy', label: 'Facil' },
  { key: 'medium', label: 'Medio' },
  { key: 'hard', label: 'Pro' },
];

export default function BotScreen() {
  const router = useRouter();

  const [board, setBoard] = useState(createEmptyBoard());
  const [scorePlayer, setScorePlayer] = useState(0);
  const [scoreBot, setScoreBot] = useState(0);
  const [games, setGames] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [mode, setMode] = useState('hard');
  const [botThinking, setBotThinking] = useState(false);
  const [winningLine, setWinningLine] = useState([]);
  const [resultDialog, setResultDialog] = useState(null);

  function restartGame() {
    setBoard(createEmptyBoard());
    setGames(1);
    setScorePlayer(0);
    setScoreBot(0);
    setGameOver(false);
    setBotThinking(false);
    setWinningLine([]);
    setResultDialog(null);
  }

  function continueAfterRound() {
    setBoard(createEmptyBoard());
    setGameOver(false);
    setBotThinking(false);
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
    const nextScorePlayer = scorePlayer + (result.winner === 'X' ? 1 : 0);
    const nextScoreBot = scoreBot + (result.winner === 'O' ? 1 : 0);
    const seriesResult = getSeriesResult(
      {
        X: nextScorePlayer,
        O: nextScoreBot,
      },
      games
    );
    const isSeriesEnd = seriesResult.status === 'finished';

    setScorePlayer(nextScorePlayer);
    setScoreBot(nextScoreBot);
    setGameOver(true);
    setBotThinking(false);
    setWinningLine(result.winningLine);

    const title = isSeriesEnd
      ? 'Fin de la partida'
      : result.winner === 'draw'
      ? 'Empate'
      : result.winner === 'X'
        ? 'Ganaste'
        : 'Perdiste';

    const message = result.winner === 'draw'
      ? 'Nadie suma victoria en esta ronda'
      : result.winner === 'X'
        ? 'Le ganaste al bot'
        : 'El bot gano esta ronda';

    setResultDialog({
      title,
      message: isSeriesEnd
        ? getSeriesMessage(nextScorePlayer, nextScoreBot)
        : message,
      primaryLabel: isSeriesEnd ? 'Nueva partida' : 'Siguiente ronda',
      isSeriesEnd,
      scorePlayer: nextScorePlayer,
      scoreBot: nextScoreBot,
    });
  }

  function pickBotMove(nextBoard) {
    if (mode === 'easy') {
      return getRandomMove(nextBoard);
    }

    if (mode === 'medium') {
      return Math.random() < 0.25
        ? getRandomMove(nextBoard)
        : getTacticalMove(nextBoard, 'O', 'X');
    }

    return getBestMove(nextBoard, 'O', 'X');
  }

  function botMove(boardAfterPlayer) {
    const move = pickBotMove(boardAfterPlayer);

    if (move === null) {
      setBotThinking(false);
      return;
    }

    const nextBoard = [...boardAfterPlayer];
    nextBoard[move] = 'O';

    setBoard(nextBoard);

    const result = getGameResult(nextBoard);

    if (result.status !== 'playing') {
      finishRound(result);
      return;
    }

    setBotThinking(false);
  }

  function handlePress(index) {
    if (gameOver || botThinking || board[index]) {
      return;
    }

    const nextBoard = [...board];
    nextBoard[index] = 'X';

    setBoard(nextBoard);

    const result = getGameResult(nextBoard);

    if (result.status !== 'playing') {
      finishRound(result);
      return;
    }

    setBotThinking(true);

    setTimeout(() => {
      botMove(nextBoard);
    }, 450);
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

      <Text style={styles.title}>Contra Bot</Text>

      <View style={styles.scoreRow}>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Partida</Text>
          <Text style={styles.scoreValue}>{games}/{MAX_SERIES_ROUNDS}</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Tu</Text>
          <Text style={styles.scoreValue}>{scorePlayer}</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.scoreLabel}>Bot</Text>
          <Text style={styles.scoreValue}>{scoreBot}</Text>
        </View>
      </View>

      <View style={styles.modeContainer}>
        {MODES.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.modeButton,
              mode === item.key && styles.activeModeButton,
            ]}
            onPress={() => setMode(item.key)}
          >
            <Text
              style={[
                styles.modeText,
                mode === item.key && styles.activeModeText,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.turn}>
        {botThinking ? 'Turno del bot' : 'Tu turno'}
      </Text>

      <View style={styles.boardContainer}>
        <Board
          board={board}
          disabled={gameOver || botThinking}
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
              <Text style={styles.resultScoreText}>
                Tu: {resultDialog?.scorePlayer ?? scorePlayer}
              </Text>
              <Text style={styles.resultScoreText}>
                Bot: {resultDialog?.scoreBot ?? scoreBot}
              </Text>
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

function getSeriesMessage(scorePlayer, scoreBot) {
  if (scorePlayer > scoreBot) {
    return 'Ganaste la partida';
  }

  if (scoreBot > scorePlayer) {
    return 'El bot gano la partida';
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

  modeContainer: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    gap: 8,
  },

  modeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#32343A',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#191B20',
  },

  activeModeButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },

  modeText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },

  activeModeText: {
    color: '#111318',
  },

  turn: {
    color: '#5DD8FF',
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
