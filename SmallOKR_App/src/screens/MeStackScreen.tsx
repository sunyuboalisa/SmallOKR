import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Me from '../components/Me';
import React from 'react';
import { Platform } from 'react-native';
import { ProfileProvider } from '../state/ProfileContext';
import PersonalInfo from '../components/PersonalInfo';
import BehaviorAnalysis from '../components/BehaviorAnalysis';
import ChangePasswordScreen from '../components/ChangePassword';
import { useTheme } from '../state/ThemeContext';

const MeStack = createNativeStackNavigator<MyReactNavigation.ParamList>();

const MeStackScreen = () => {
  const theme = useTheme();
  return (
    <ProfileProvider>
      <MeStack.Navigator
        screenOptions={{
          headerShown: false,
          headerShadowVisible: false,
          headerTitleAlign: 'center',
          animation: 'none',
          headerStyle: {
            backgroundColor: theme.theme.colors.background,
          },
          headerTintColor: theme.theme.colors.text,
        }}
      >
        <MeStack.Screen
          name="Me"
          component={Me}
          options={{ title: Platform.OS === 'web' ? '个人设置' : '我' }}
        />
        <MeStack.Screen
          name="PersonalInfo"
          component={PersonalInfo}
          options={{
            headerShown: true,
            title: '个人信息',
          }}
        />
        <MeStack.Screen
          name="BehaviorAnalysis"
          component={BehaviorAnalysis}
          options={{
            headerShown: true,
            title: '行为分析报告',
          }}
        />
        <MeStack.Screen
          name="ChangePassword"
          component={ChangePasswordScreen}
          options={{
            headerShown: true,
            title: '修改密码',
          }}
        />
      </MeStack.Navigator>
    </ProfileProvider>
  );
};

export default MeStackScreen;
