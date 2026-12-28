import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { UserContext } from '../state/UserContext';
import { MyStackScreenProps } from '../common/NativeScreenTypes';
import { useTheme } from '../state/ThemeContext';
import { ProfileContext } from '../state/ProfileContext';
import { AccountPage, accountStyles } from './AccountPage';
import { CurrentSpace, SwitchSpace } from './TenantGate';

function masked(email: string) {
  const at = email.lastIndexOf('@');
  if (at < 1) return '••••';
  return (at > 1 ? email[0] : '') + '•••' + email.slice(at);
}

const PersonalInfo = ({ navigation }: MyStackScreenProps<'PersonalInfo'>) => {
  const { userInfo } = useContext(UserContext);
  const space = useContext(CurrentSpace);
  const switchSpace = useContext(SwitchSpace);
  const {
    theme: { colors, dark },
  } = useTheme();
  const { profile, failed, retry } = useContext(ProfileContext);
  const focused = useIsFocused();
  const [revealed, reveal] = useState(false);
  useEffect(() => {
    reveal(false);
  }, [focused, profile]);
  const email = profile?.email;
  const ink = { color: colors.text };
  const muted = { color: colors.placeholder };
  const card = { backgroundColor: colors.card };
  const accent = { color: colors.primary };
  const visible = focused && revealed;
  return (
    <AccountPage>
      <Text style={[styles.title, muted]}>账号资料</Text>
      <View style={[styles.panel, card]}>
        <View style={styles.row}>
          <Icon name="mail-outline" size={21} color={colors.primary} />
          <View style={styles.details}>
            <Text style={[styles.label, muted]}>邮箱</Text>
            <Text selectable={visible} style={[styles.value, ink]}>
              {failed
                ? '加载失败'
                : !profile
                ? '正在读取…'
                : !email
                ? '未绑定邮箱'
                : visible
                ? email
                : masked(email)}
            </Text>
          </View>
          {failed ? (
            <Pressable
              accessibilityRole="button"
              style={styles.action}
              onPress={retry}
            >
              <Text style={accent}>重试</Text>
            </Pressable>
          ) : email ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={visible ? '隐藏邮箱' : '显示邮箱'}
              style={styles.action}
              onPress={() => reveal(!visible)}
            >
              <Icon
                name={visible ? 'eye-off-outline' : 'eye-outline'}
                size={21}
                color={colors.placeholder}
              />
            </Pressable>
          ) : null}
        </View>
        {!!(space || userInfo.tenantName || switchSpace) && (
          <>
            <View
              style={[
                styles.line,
                { backgroundColor: dark ? '#39435a' : '#dce2f0' },
              ]}
            />
            <View style={styles.row}>
              <Icon name="business-outline" size={21} color={colors.primary} />
              <View style={styles.details}>
                <Text style={[styles.label, muted]}>当前工作空间</Text>
                <Text style={[styles.value, ink]}>
                  {space?.name || userInfo.tenantName || '当前空间'}
                </Text>
              </View>
              {switchSpace && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="切换工作空间"
                  onPress={switchSpace}
                  style={styles.action}
                >
                  <Text style={[styles.link, accent]}>切换</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </View>
      <Text style={[styles.title, muted]}>账号安全</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('ChangePassword')}
        style={({ pressed }) => [
          styles.panel,
          styles.row,
          card,
          pressed && styles.pressed,
        ]}
      >
        <Icon name="lock-closed-outline" size={21} color={colors.primary} />
        <Text style={[styles.value, styles.details, ink]}>修改密码</Text>
        <Icon name="chevron-forward" size={18} color={colors.placeholder} />
      </Pressable>
    </AccountPage>
  );
};
const styles = StyleSheet.create({
  ...accountStyles,
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 62,
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  details: { flex: 1, minWidth: 0, gap: 5 },
  value: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  link: { fontWeight: '600', fontSize: 14 },
  line: { height: StyleSheet.hairlineWidth, marginLeft: 53, marginRight: 18 },
});
export default PersonalInfo;
