import appIcon from '../../assets/imgs/smallokr.png';
import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
  Ellipse,
  G,
} from 'react-native-svg';
import { useLayout } from '../hooks/useLayout';
import { useTheme } from '../state/ThemeContext';

function Orbit() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 520 440">
      <Defs>
        <LinearGradient id="orb" x1="0%" y1="0%" x2="80%" y2="90%">
          <Stop offset="0" stopColor="#e3fcff" />
          <Stop offset=".38" stopColor="#8bcdff" />
          <Stop offset="1" stopColor="#5851e6" />
        </LinearGradient>
      </Defs>
      {Array.from({ length: 58 }, (_, i) => (
        <Circle
          key={i}
          cx={(i * 113) % 515}
          cy={(i * i * 43) % 435}
          r={i % 4 === 0 ? 1.7 : 0.8}
          fill="#fff"
          opacity={0.35 + (i % 5) / 8}
        />
      ))}
      <G transform="rotate(-24 260 220)">
        {[1, 1.4, 1.86].map(n => (
          <Ellipse
            key={n}
            cx={260}
            cy={220}
            rx={147 * n}
            ry={56 * n}
            stroke="#dae7ff"
            strokeWidth={1.2}
            opacity={0.65}
            fill="none"
          />
        ))}
        <Circle cx={260} cy={220} r={106} fill="url(#orb)" />
        <Path
          d="M113 220 A147 56 0 0 0 407 220"
          stroke="#fff"
          strokeWidth={2}
          fill="none"
        />
        <Circle cx={54} cy={220} r={17} fill="#ffd08e" />
        <Circle cx={407} cy={220} r={9} fill="#fff" />
        <Circle cx={260} cy={116} r={6} fill="#82f2dc" />
      </G>
      <Path
        d="M202 206 L232 236 L296 172"
        stroke="#fff"
        strokeWidth={14}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function AuthLayout({ children }: React.PropsWithChildren) {
  const { desktop, compact, web } = useLayout();
  const { theme } = useTheme();
  const brand = (
    <View style={styles.brand}>
      {web ? (
        <Image source={appIcon} style={{ width: 46, height: 46 }} />
      ) : (
        <View
          style={[
            styles.logo,
            { backgroundColor: desktop ? 'white' : '#4054dc' },
          ]}
        >
          <Text
            style={{
              fontSize: 20,
              fontWeight: '900',
              color: desktop ? '#4054dc' : 'white',
            }}
          >
            ✓
          </Text>
        </View>
      )}
      <Text
        style={{
          fontWeight: '800',
          fontSize: 22,
          color: desktop ? 'white' : theme.colors.text,
        }}
      >
        SmallOKR
      </Text>
    </View>
  );
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.dark ? '#111626' : '#eef2fb' }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.page, { padding: compact ? 12 : 32 }]}
        >
          <View
            style={[
              styles.shell,
              {
                maxWidth: desktop ? 1080 : 480,
                backgroundColor: theme.colors.background,
              },
            ]}
          >
            {desktop && (
              <View style={styles.art}>
                {brand}
                <View style={{ marginTop: 56 }}>
                  <Text style={styles.headline}>从目标，到每一天。</Text>
                  <Text style={styles.caption}>
                    拆解目标，安排待办，回顾每一步进展。
                  </Text>
                </View>
                <View style={{ flex: 1, minHeight: 320 }}>
                  <Orbit />
                </View>
              </View>
            )}
            <View style={[styles.form, { padding: compact ? 22 : 44 }]}>
              <View
                style={{ width: '100%', maxWidth: 368, alignSelf: 'center' }}
              >
                {!desktop && <View style={{ marginBottom: 28 }}>{brand}</View>}
                {children}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  shell: {
    width: '100%',
    flexDirection: 'row',
    borderRadius: 24,
    overflow: 'hidden',
  },
  art: { flex: 1, backgroundColor: '#364bd0', padding: 38 },
  form: { flex: 1, justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: { fontSize: 34, fontWeight: '700', color: 'white' },
  caption: { marginTop: 12, fontSize: 16, color: '#dae3ff' },
});
