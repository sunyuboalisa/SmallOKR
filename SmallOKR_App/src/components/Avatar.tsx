import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../state/ThemeContext';

export default function Avatar({ username }: { username?: string }) {
  const { theme } = useTheme();
  const initial = Array.from(username?.trim() || '?')[0].toUpperCase();
  return (
    <View
      style={[
        styles.avatar,
        { backgroundColor: theme.dark ? '#35458d' : '#4054dc' },
      ]}
    >
      <Text style={styles.initial}>{initial}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  initial: { fontSize: 32, fontWeight: '600', color: '#fff' },
});
