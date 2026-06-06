import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';

export default function Square({
  value,
  onPress,
  disabled = false,
  isWinning = false,
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={disabled || Boolean(value)}
      style={[
        styles.square,
        value === 'X' && styles.squareX,
        value === 'O' && styles.squareO,
        isWinning && styles.winningSquare,
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.text,
          value === 'X' && styles.textX,
          value === 'O' && styles.textO,
        ]}
      >
        {value}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  square: {
    width: 100,
    height: 100,
    borderWidth: 1,
    borderColor: '#32343A',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#191B20',
  },

  squareX: {
    backgroundColor: '#21191B',
  },

  squareO: {
    backgroundColor: '#182124',
  },

  winningSquare: {
    backgroundColor: '#2B2A16',
    borderColor: '#F6C85F',
  },

  text: {
    color: '#FFFFFF',
    fontSize: 44,
    fontWeight: 'bold',
  },

  textX: {
    color: '#FF5A67',
  },

  textO: {
    color: '#5DD8FF',
  },
});
