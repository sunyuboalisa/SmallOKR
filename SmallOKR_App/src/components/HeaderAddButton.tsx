import { useLayout } from '../hooks/useLayout';
import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../state/ThemeContext';

type Props = { label: string; onPress: () => void };

export default function HeaderAddButton({ label, onPress }: Props) {
  const { floatingAdd } = useLayout();
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={[styles.button, floatingAdd && styles.floating]}
    >
      <Ionicons
        name={floatingAdd ? 'add' : 'add-circle'}
        size={28}
        color={floatingAdd ? 'white' : theme.colors.primary}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  floating: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    marginRight: 0,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4054dc',
    shadowColor: '#2237a8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 5,
  },
  button: {
    width: 44,
    height: 44,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
