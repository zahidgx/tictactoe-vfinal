import React from 'react';
import { StyleSheet, View } from 'react-native';
import Square from './Square';

export default function Board({
  board,
  onPress,
  disabled = false,
  winningLine = [],
}) {
  const cells = Array.from({ length: 9 }, (_, index) => board?.[index] || '');
  const winningCells = new Set(winningLine);

  return (
    <View style={styles.board}>
      {cells.map((item, index) => (
        <Square
          key={index}
          value={item}
          onPress={() => onPress(index)}
          disabled={disabled}
          isWinning={winningCells.has(index)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    width: 300,
    height: 300,
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 18,
    overflow: 'hidden',
  },
});
