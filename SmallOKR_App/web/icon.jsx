import React from 'react';
import { Text } from 'react-native';
export function createIcon(fontFamily, glyphs) {
  return function Icon({ name, size = 12, color, style, ...props }) {
    return (
      <Text
        {...props}
        style={[{ color, fontSize: size }, style, { fontFamily }]}
      >
        {String.fromCodePoint(glyphs[name] ?? 63)}
      </Text>
    );
  };
}
