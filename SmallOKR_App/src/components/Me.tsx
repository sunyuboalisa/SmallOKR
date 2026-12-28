import React, { useContext } from 'react';
import { useLayout } from '../hooks/useLayout';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import { UserContext, UserDispatchContext } from '../state/UserContext';
import { ProfileSpaceButton } from './TenantGate';
import Avatar from './Avatar';
import { ThemeContext } from '../state/ThemeContext';
import IconMenuItem from './IconMenuItem';
import { MyStackScreenProps } from '../common/NativeScreenTypes';

const Me = ({ navigation }: MyStackScreenProps<'Me'>) => {
  const { compact, sidebar } = useLayout();
  const dispatch = useContext(UserDispatchContext);
  const userContext = useContext(UserContext);
  const themeContext = useContext(ThemeContext);

  const handleLogout = () =>
    dispatch({
      type: 'Logout',
    });
  const handleToggleTheme = () => themeContext?.toggleTheme();

  return (
    <ScrollView
      contentContainerStyle={[
        !sidebar &&
          !compact && {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 44,
          },
        styles.page,
        { backgroundColor: themeContext?.theme.colors.background },
        sidebar && {
          paddingHorizontal: 32,
          paddingTop: 32,
          backgroundColor: themeContext?.theme.dark ? '#101626' : '#f6f8fc',
        },
      ]}
    >
      {sidebar && (
        <Text
          style={{
            fontSize: 24,
            fontWeight: '700',
            color: themeContext?.theme.colors.text,
          }}
        >
          个人设置
        </Text>
      )}
      <View
        style={[
          styles.container,
          sidebar && {
            flexDirection: 'row',
            gap: 16,
            alignSelf: 'flex-start',
            paddingHorizontal: 0,
            paddingVertical: 24,
            maxWidth: '100%',
          },
        ]}
      >
        <Avatar username={userContext?.userInfo?.username} />
        <Text
          style={{
            color: themeContext?.theme.colors.text,
            textAlign: 'center',
            fontWeight: '600',
            marginTop: sidebar ? 0 : 12,
            fontSize: sidebar ? 18 : 14,
            flexShrink: 1,
          }}
        >
          {userContext.userInfo.username}
        </Text>
        {!sidebar && <ProfileSpaceButton />}
      </View>

      <View
        style={[
          styles.menuContainer,
          !sidebar && !compact && { width: '58%', maxWidth: 520 },
          sidebar && {
            alignSelf: 'flex-start',
            width: '100%',
            maxWidth: 680,
            marginTop: 0,
            shadowOpacity: 0.04,
          },
          {
            backgroundColor: themeContext?.theme.colors.card,
            // shadowColor: themeContext?.theme.colors.shadow,
          },
        ]}
      >
        <IconMenuItem
          title="个人信息"
          icon="person-outline"
          onPress={() => navigation.navigate('PersonalInfo')}
        />
        <IconMenuItem
          title="行为分析报告"
          icon="analytics-outline"
          onPress={() => navigation.navigate('BehaviorAnalysis')}
        />
        <IconMenuItem
          title="主题切换"
          icon="theme" // 特殊关键字会自动处理
          onPress={handleToggleTheme}
        />
        <IconMenuItem
          title="退出登录"
          icon="log-out-outline"
          onPress={handleLogout}
          isLastItem
          iconColor="#FF3B30" // 红色强调色
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    paddingTop: 24,
  },
  container: {
    alignSelf: 'center',
    alignItems: 'center',
    padding: 20,
    maxWidth: 300,
  },
  menuContainer: {
    alignSelf: 'center',
    width: '90%',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
});

export default Me;
