import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import Board from '../components/Board';
import {
  MAX_SERIES_ROUNDS,
  createEmptyBoard,
  normalizeBoard,
} from '../utils/gameLogic';

import {
  createRoom,
  joinRoom,
  listenRoom,
  makeMove,
  resetMatch,
  resetRoom,
} from '../firebase/gameService';

const INITIAL_SCORE = {
  X: 0,
  O: 0,
  draws: 0,
};

export default function MultiplayerScreen() {
  const router = useRouter();

  const [board, setBoard] = useState(createEmptyBoard());
  const [turn, setTurn] = useState('X');
  const [roomId, setRoomId] = useState('');
  const [inputRoom, setInputRoom] = useState('');
  const [player, setPlayer] = useState('X');
  const [status, setStatus] = useState('idle');
  const [winner, setWinner] = useState(null);
  const [winningLine, setWinningLine] = useState([]);
  const [score, setScore] = useState(INITIAL_SCORE);
  const [round, setRound] = useState(1);
  const [seriesStatus, setSeriesStatus] = useState('playing');
  const [seriesWinner, setSeriesWinner] = useState(null);
  const [playerCount, setPlayerCount] = useState(0);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!roomId) {
      return undefined;
    }

    const unsubscribe = listenRoom(roomId, (data) => {
      if (!data) {
        Alert.alert('Sala cerrada', 'Ya no se encontro esta sala');
        leaveRoom();
        return;
      }

      setBoard(normalizeBoard(data.board));
      setTurn(data.turn ?? 'X');
      setStatus(data.status ?? 'waiting');
      setWinner(data.winner ?? null);
      setWinningLine(Array.isArray(data.winningLine) ? data.winningLine : []);
      setScore(data.score ?? INITIAL_SCORE);
      setRound(data.round ?? 1);
      setSeriesStatus(data.seriesStatus ?? 'playing');
      setSeriesWinner(data.seriesWinner ?? null);
      setPlayerCount(data.playerCount ?? 1);
    });

    return () => unsubscribe();
  }, [roomId]);

  const isMyTurn = status === 'playing' && turn === player;
  const canPlay = isMyTurn && !isBusy;
  const roomCode = roomId || inputRoom.trim().toUpperCase();

  const resultCopy = useMemo(() => {
    if (seriesStatus === 'finished') {
      if (seriesWinner === 'draw') {
        return {
          title: 'Empate',
          message: 'Se jugaron las 5 rondas y nadie logro ventaja. Malos',
          primaryLabel: 'Nueva partida',
        };
      }

      if (seriesWinner === player) {
        return {
          title: 'Ganaste la partida',
          message: 'Eres muy bueno',
          primaryLabel: 'Nueva partida',
        };
      }

      return {
        title: 'Perdiste la partida',
        message: 'Eres malisimo',
        primaryLabel: 'Nueva partida',
      };
    }

    if (winner === 'draw') {
      return {
        title: 'Empate',
        message: 'Nadie suma victoria en esta ronda.',
        primaryLabel: 'Jugar otra ronda',
      };
    }

    if (winner === player) {
      return {
        title: 'Ganaste',
        message: 'Buena ronda, eres bueno',
        primaryLabel: 'Jugar otra ronda',
      };
    }

    return {
      title: 'Perdiste',
      message: 'Te ganaron la ronda. Puedes pedir revancha al instante.',
      primaryLabel: 'Jugar otra ronda',
    };
  }, [player, seriesStatus, seriesWinner, winner]);

  async function handleCreateRoom() {
    const nextRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();

    try {
      setIsBusy(true);
      const id = await createRoom(nextRoomId);
      setRoomId(id);
      setInputRoom(id);
      setPlayer('X');
      setStatus('waiting');
      Alert.alert('Sala creada', `Codigo: ${id}`);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleJoinRoom() {
    const nextRoomId = inputRoom.trim().toUpperCase();

    if (!nextRoomId) {
      Alert.alert('Falta codigo', 'Escribe el codigo de la sala');
      return;
    }

    try {
      setIsBusy(true);
      const id = await joinRoom(nextRoomId);
      setRoomId(id);
      setInputRoom(id);
      setPlayer('O');
      Alert.alert('Conectado', 'Te uniste a la sala');
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handlePress(index) {
    if (!canPlay || board[index]) {
      return;
    }

    try {
      setIsBusy(true);
      await makeMove(roomId, index, player);
    } catch (error) {
      Alert.alert('Movimiento invalido', error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleResetRound() {
    if (!roomId) {
      return;
    }

    try {
      setIsBusy(true);
      await resetRoom(roomId);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleResetMatch() {
    if (!roomId) {
      return;
    }

    try {
      setIsBusy(true);
      await resetMatch(roomId);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setIsBusy(false);
    }
  }

  function leaveRoom() {
    setBoard(createEmptyBoard());
    setTurn('X');
    setRoomId('');
    setInputRoom('');
    setPlayer('X');
    setStatus('idle');
    setWinner(null);
      setWinningLine([]);
      setScore(INITIAL_SCORE);
      setRound(1);
      setSeriesStatus('playing');
      setSeriesWinner(null);
      setPlayerCount(0);
  }

  function goHome() {
    leaveRoom();
    router.replace('/');
  }

  function handleResultPrimaryAction() {
    if (seriesStatus === 'finished') {
      handleResetMatch();
      return;
    }

    handleResetRound();
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={goHome}>
          <Text style={styles.backButtonText}>Regresar</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Online</Text>
      <Text style={styles.subtitle}>
        Crea una sala o entra con el codigo de tu rival.
      </Text>

      {!roomId ? (
        <View style={styles.panel}>
          <TextInput
            autoCapitalize="characters"
            maxLength={8}
            placeholder="CODIGO"
            placeholderTextColor="#747883"
            value={inputRoom}
            onChangeText={(value) => setInputRoom(value.toUpperCase())}
            style={styles.input}
          />

          <TouchableOpacity
            disabled={isBusy}
            style={[styles.button, isBusy && styles.disabledButton]}
            onPress={handleJoinRoom}
          >
            <Text style={styles.buttonText}>Unirse a sala</Text>
          </TouchableOpacity>

          <TouchableOpacity
            disabled={isBusy}
            style={[styles.secondaryButton, isBusy && styles.disabledButton]}
            onPress={handleCreateRoom}
          >
            <Text style={styles.secondaryButtonText}>Crear sala</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.roomHeader}>
            <View>
              <Text style={styles.label}>Sala</Text>
              <Text selectable style={styles.roomCode}>{roomCode}</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Jugador {player}</Text>
            </View>
          </View>

          <View style={styles.scoreRow}>
            <View style={styles.scoreBox}>
              <Text style={styles.scoreLabel}>X</Text>
              <Text style={styles.scoreValue}>{score.X ?? 0}</Text>
            </View>
            <View style={styles.scoreBox}>
              <Text style={styles.scoreLabel}>Empates</Text>
              <Text style={styles.scoreValue}>{score.draws ?? 0}</Text>
            </View>
            <View style={styles.scoreBox}>
              <Text style={styles.scoreLabel}>O</Text>
              <Text style={styles.scoreValue}>{score.O ?? 0}</Text>
            </View>
          </View>

          <View style={styles.statusBox}>
            <Text style={styles.statusText}>
              {status === 'waiting'
                ? `Ronda ${round}/${MAX_SERIES_ROUNDS}: esperando rival (${playerCount}/2)`
                : isMyTurn
                  ? `Ronda ${round}/${MAX_SERIES_ROUNDS}: tu turno`
                  : `Ronda ${round}/${MAX_SERIES_ROUNDS}: turno de ${turn}`}
            </Text>
          </View>

          <View style={styles.boardContainer}>
            <Board
              board={board}
              disabled={!canPlay}
              onPress={handlePress}
              winningLine={winningLine}
            />
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              disabled={isBusy}
              style={[styles.secondaryButton, styles.actionButton, isBusy && styles.disabledButton]}
              onPress={handleResetRound}
            >
              <Text style={styles.secondaryButtonText}>Nueva ronda</Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={isBusy}
              style={[styles.ghostButton, styles.actionButton]}
              onPress={handleResetMatch}
            >
              <Text style={styles.ghostButtonText}>Reiniciar marcador</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <Modal
        animationType="fade"
        transparent
        visible={status === 'finished' && Boolean(roomId)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.resultModal}>
            <Text style={styles.resultTitle}>{resultCopy.title}</Text>
            <Text style={styles.resultMessage}>{resultCopy.message}</Text>

            <View style={styles.resultScore}>
              <Text style={styles.resultScoreText}>X: {score.X ?? 0}</Text>
              <Text style={styles.resultScoreText}>O: {score.O ?? 0}</Text>
              <Text style={styles.resultScoreText}>Empates: {score.draws ?? 0}</Text>
            </View>

            <TouchableOpacity
              disabled={isBusy}
              style={[styles.button, isBusy && styles.disabledButton]}
              onPress={handleResultPrimaryAction}
            >
              <Text style={styles.buttonText}>{resultCopy.primaryLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.ghostButton} onPress={goHome}>
              <Text style={styles.ghostButtonText}>Salir</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#101114',
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 36,
    fontWeight: '900',
  },

  subtitle: {
    color: '#A5ACB8',
    fontSize: 15,
    textAlign: 'center',
    maxWidth: 320,
  },

  panel: {
    width: '100%',
    maxWidth: 360,
    gap: 12,
  },

  input: {
    width: '100%',
    backgroundColor: '#191B20',
    borderWidth: 1,
    borderColor: '#32343A',
    color: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0,
    textAlign: 'center',
  },

  roomHeader: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#191B20',
    borderWidth: 1,
    borderColor: '#32343A',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  label: {
    color: '#8F96A3',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },

  roomCode: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },

  badge: {
    backgroundColor: '#252832',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  badgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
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

  statusBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#2B1D20',
    borderRadius: 12,
    padding: 12,
  },

  statusText: {
    color: '#FFB5BE',
    textAlign: 'center',
    fontWeight: '800',
  },

  boardContainer: {
    alignItems: 'center',
  },

  actionsRow: {
    width: '100%',
    maxWidth: 360,
    flexDirection: 'row',
    gap: 10,
  },

  actionButton: {
    flex: 1,
  },

  button: {
    backgroundColor: '#E83A4A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '100%',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },

  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '100%',
  },

  secondaryButtonText: {
    color: '#121318',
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

  disabledButton: {
    opacity: 0.55,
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
