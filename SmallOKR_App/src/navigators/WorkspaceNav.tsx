import React, { useContext } from 'react';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SwitchSpace } from '../components/TenantGate';
import { UserContext } from '../state/UserContext';
import appIcon from '../../assets/imgs/smallokr.png';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '../state/ThemeContext';
import { useLayout } from '../hooks/useLayout';

export default function WorkspaceNav({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const {
    theme: { colors, dark },
  } = useTheme();
  const { rail, sidebarWidth } = useLayout();
  const switchSpace = useContext(SwitchSpace);
  const { userInfo } = useContext(UserContext);
  const space = userInfo.tenantName || '当前空间';
  return (
    <View
      style={{
        width: sidebarWidth,
        backgroundColor: dark ? '#191f31' : '#f1f3f8',
        borderRightWidth: 1,
        borderColor: dark ? '#30364b' : '#e4e8f2',
      }}
    >
      <ScrollView
        contentContainerStyle={{
          padding: 10,
          paddingTop: 16,
          gap: 4,
          flexGrow: 1,
        }}
      >
        <Pressable
          disabled={!switchSpace}
          onPress={switchSpace ?? undefined}
          accessibilityRole="button"
          accessibilityLabel={
            switchSpace ? '切换空间，当前为' + space : 'SmallOKR'
          }
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginBottom: 16,
            paddingVertical: 4,
            opacity: pressed ? 0.65 : 1,
          })}
        >
          <Image source={appIcon} style={{ width: 40, height: 40 }} />
          {!rail && (
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{
                  fontSize: 15,
                  fontWeight: '700',
                  color: colors.text,
                }}
              >
                SmallOKR
              </Text>
              {switchSpace && (
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 12, color: colors.placeholder }}
                >
                  {space.replace(/^SmallOKR\s*·\s*/, '') || space}
                </Text>
              )}
            </View>
          )}
          {switchSpace && !rail && (
            <Ionicons
              name="chevron-expand"
              size={16}
              color={colors.placeholder}
            />
          )}
        </Pressable>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const color = focused ? colors.primary : colors.text;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={options.title}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented)
                  navigation.navigate(route.name, route.params);
              }}
              style={({ pressed }) => ({
                flexDirection: rail ? 'column' : 'row',
                gap: 10,
                minHeight: rail ? 44 : 38,
                marginTop: route.name === 'MeTab' ? 'auto' : 0,
                paddingHorizontal: rail ? 0 : 10,
                justifyContent: rail ? 'center' : 'flex-start',
                alignItems: 'center',
                borderRadius: 8,
                backgroundColor:
                  focused || pressed
                    ? dark
                      ? '#303957'
                      : '#dfe5fc'
                    : 'transparent',
              })}
            >
              {options.tabBarIcon?.({ focused, color, size: rail ? 21 : 18 })}
              {!rail && (
                <Text
                  style={{
                    color,
                    fontSize: 14,
                    fontWeight: focused ? '700' : '500',
                  }}
                >
                  {options.title}
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
