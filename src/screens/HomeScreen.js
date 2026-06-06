import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

const GAME_MODES = [
  {
    label: 'Contra Bot',
    route: '/bot',
    description: 'Entrena contra una maquina mas lista.',
  },
  {
    label: 'Dos Jugadores',
    route: '/game',
    description: 'Jueguen en el mismo telefono.',
  },
  {
    label: 'Multijugador',
    route: '/multiplayer',
    description: 'Crea una sala online.',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const [showModes, setShowModes] = useState(false);

  function openMode(route) {
    setShowModes(false);
    router.push(route);
  }

  return (
    <View style={styles.container}>
      <View style={styles.logoWrap}>
        <Image
          source={require('../assets/logo.png')}
          resizeMode="contain"
          style={styles.logo}
        />
      </View>

      <Text style={styles.title}>TIC TAC TOE</Text>
      <Text style={styles.subtitle}>Juego classic</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.primaryButton}
        onPress={() => setShowModes(true)}
      >
        <Text style={styles.primaryButtonText}>Jugar ahora</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>Presiona jugar y selecciona el modo de juego</Text>

      <Modal
        animationType="slide"
        transparent
        visible={showModes}
        onRequestClose={() => setShowModes(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowModes(false)}>
          <Pressable style={styles.modalPanel}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Modo de juego</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowModes(false)}
              >
                <Text style={styles.closeButtonText}>Cerrar</Text>
              </TouchableOpacity>
            </View>

            {GAME_MODES.map((mode) => (
              <TouchableOpacity
                key={mode.route}
                activeOpacity={0.85}
                style={styles.modeButton}
                onPress={() => openMode(mode.route)}
              >
                <Text style={styles.modeTitle}>{mode.label}</Text>
                <Text style={styles.modeDescription}>{mode.description}</Text>
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101114',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
    gap: 16,
  },

  logoWrap: {
    width: 150,
    height: 150,
    borderRadius: 28,
    backgroundColor: '#191B20',
    borderWidth: 1,
    borderColor: '#32343A',
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    width: 118,
    height: 118,
  },

  title: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: '900',
    textAlign: 'center',
  },

  subtitle: {
    color: '#A5ACB8',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 10,
  },

  primaryButton: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#E83A4A',
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },

  footer: {
    color: '#7E8490',
    marginTop: 24,
    fontWeight: '700',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
    padding: 16,
  },

  modalPanel: {
    width: '100%',
    backgroundColor: '#191B20',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#32343A',
    padding: 16,
    gap: 12,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 4,
  },

  modalTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },

  closeButton: {
    borderWidth: 1,
    borderColor: '#3A3D46',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },

  closeButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  modeButton: {
    backgroundColor: '#101114',
    borderWidth: 1,
    borderColor: '#32343A',
    borderRadius: 14,
    padding: 16,
    gap: 4,
  },

  modeTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },

  modeDescription: {
    color: '#A5ACB8',
    fontSize: 14,
  },
});
