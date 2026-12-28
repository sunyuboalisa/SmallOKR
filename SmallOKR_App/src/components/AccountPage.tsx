import React, { useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useTheme } from '../state/ThemeContext';
import { UserContext } from '../state/UserContext';
import { ProfileContext } from '../state/ProfileContext';
import { CurrentSpace } from './TenantGate';
import Avatar from './Avatar';

const roles: Record<string, string> = {
  OWNER: '所有者',
  ADMIN: '管理员',
  MEMBER: '成员',
};
export function AccountPage({ children }: { children: React.ReactNode }) {
  const {
    theme: { colors, dark },
  } = useTheme();
  const { profile } = useContext(ProfileContext);
  const { userInfo } = useContext(UserContext);
  const space = useContext(CurrentSpace);
  const username = profile?.username || userInfo.username;
  const role = space?.role && roles[space.role];
  const { width } = useWindowDimensions();
  const wide = width >= (Platform.OS === 'web' ? 960 : 1024);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.page, wide && styles.wide]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={[styles.hero, wide && styles.side]}>
        <Avatar username={username} />
        <Text style={[styles.name, { color: colors.text }]} selectable>
          {username}
        </Text>
        {!!role && (
          <Text
            style={[
              styles.badge,
              {
                color: colors.primary,
                backgroundColor: dark ? '#313e64' : '#edf1ff',
              },
            ]}
          >
            {role}
          </Text>
        )}
      </View>
      <View style={wide ? styles.body : undefined}>{children}</View>
    </ScrollView>
  );
}
export const accountStyles = StyleSheet.create({
  title: {
    fontWeight: '600',
    fontSize: 14,
    marginTop: 24,
    marginBottom: 10,
    marginLeft: 4,
  },
  panel: { borderRadius: 16, overflow: 'hidden' },
  label: { fontSize: 13 },
  action: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  pressed: { opacity: 0.7 },
});
const styles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 44,
  },
  wide: {
    flexDirection: 'row',
    gap: 40,
    alignItems: 'flex-start',
    maxWidth: 820,
    paddingTop: 32,
    paddingHorizontal: 28,
  },
  side: { width: 190 },
  body: { flex: 1, minWidth: 0 },
  hero: { alignItems: 'center', paddingTop: 24, paddingBottom: 4, gap: 10 },
  name: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  badge: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
  },
});
