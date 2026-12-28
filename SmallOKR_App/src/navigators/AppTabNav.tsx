import { MobileStages, createMobileStages } from '../service/mobileStages';
import { UserContext } from '../state/UserContext';
import WorkspaceNav from './WorkspaceNav';
import { useLayout } from '../hooks/useLayout';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import TargetStackScreen from '../screens/TargetStackScreen';
import TodoStackScreen from '../screens/TodoStackScreen';
import MeStackScreen from '../screens/MeStackScreen';
import React, { useContext } from 'react';
import Dashboard from '../components/Dashboard';
import { ThemeContext } from '../state/ThemeContext';
import { TargetContextProvider } from '../state/TargetContext';
import { TodoContextProvider } from '../state/TodoContext';
import { MyStackParamList } from '../common/NativeScreenTypes';

const Tab = createBottomTabNavigator<MyStackParamList>();

export const AppTabNav = () => {
  const { sidebar, web } = useLayout();
  const { token, tenantId, namespaceUrl } = useContext(UserContext).userInfo;
  const stages = React.useMemo(
    createMobileStages,
    [token, tenantId, namespaceUrl],
  );
  const themeContext = useContext(ThemeContext);
  return (
    <MobileStages.Provider value={stages}>
      <TargetContextProvider>
        <TodoContextProvider>
          <Tab.Navigator
            tabBar={sidebar ? props => <WorkspaceNav {...props} /> : undefined}
            screenOptions={() => ({
              tabBarPosition: sidebar ? 'left' : 'bottom',
              tabBarLabelPosition: 'below-icon',
              tabBarActiveTintColor: themeContext?.theme.colors.primary,
              tabBarInactiveTintColor: themeContext?.theme.colors.text,
              headerShown: false,
              tabBarStyle: {
                backgroundColor: themeContext?.theme.colors.background,
              },
            })}
          >
            <Tab.Screen
              name="Dashboard"
              options={{
                title: sidebar ? '工作台' : '面板',
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="home" color={color} size={size} />
                ),
              }}
              component={Dashboard}
            />
            <Tab.Screen
              name="TargetTab"
              options={{
                title: '目标',
                lazy: web,
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="flag-outline" color={color} size={size} />
                ),
              }}
              component={TargetStackScreen}
            />
            <Tab.Screen
              name="TodoTab"
              options={{
                title: '待办',
                lazy: web,
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="checkbox-outline" color={color} size={size} />
                ),
              }}
              component={TodoStackScreen}
            />
            <Tab.Screen
              name="MeTab"
              options={{
                title: sidebar ? '个人设置' : '我',
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="settings" color={color} size={size} />
                ),
              }}
              component={MeStackScreen}
            />
          </Tab.Navigator>
        </TodoContextProvider>
      </TargetContextProvider>
    </MobileStages.Provider>
  );
};
