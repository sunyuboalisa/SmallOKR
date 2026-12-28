import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { Alert } from 'react-native';
import ChangePassword from '../src/components/ChangePassword';
import { UserDispatchContext } from '../src/state/UserContext';
const mockChange = jest.fn();
jest.mock('../src/service/UserService', () => () => ({
  changePassword: mockChange,
}));
jest.mock('../src/state/UserContext', () => ({
  UserContext: require('react').createContext({
    userInfo: { username: 'alice' },
  }),
  UserDispatchContext: require('react').createContext(null),
}));
jest.mock('../src/state/ThemeContext', () => ({
  useTheme: () => ({ theme: { colors: {}, dark: true } }),
}));
jest.mock('../src/components/TenantGate', () => ({
  CurrentSpace: require('react').createContext(null),
}));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  Pressable: 'Pressable',
  useWindowDimensions: () => ({ width: 1200 }),
  Platform: { OS: 'web' },
  StyleSheet: { create: (s: any) => s, hairlineWidth: 1 },
}));
test('validates locally and logs out only after confirmed success', async () => {
  const logout = jest.fn();
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {
    tree = Renderer.create(
      <UserDispatchContext.Provider value={logout}>
        <ChangePassword />
      </UserDispatchContext.Provider>,
    );
  });
  const field = (accessibilityLabel: string) =>
    tree.root.findByProps({ accessibilityLabel }).props;
  const button = () =>
    tree.root.findByProps({ children: '确认修改' }).parent!.props;
  expect(field('当前密码').secureTextEntry).toBe(true);
  await act(async () => {
    field('显示当前密码').onPress();
  });
  expect(field('当前密码').secureTextEntry).toBe(false);
  expect(field('新密码').secureTextEntry).toBe(true);
  await act(async () => {
    field('当前密码').onChangeText('sample-old');
    field('新密码').onChangeText('sample-new');
    field('确认新密码').onChangeText('other');
  });
  await act(async () => button().onPress());
  expect(mockChange).not.toHaveBeenCalled();
  expect(JSON.stringify(tree.toJSON())).toContain('两次输入的新密码不一致');
  await act(async () => {
    field('确认新密码').onChangeText('sample-new');
  });
  mockChange.mockResolvedValueOnce({
    status: 200,
    data: { code: 200, data: false },
  });
  await act(async () => button().onPress());
  expect(Alert.alert).not.toHaveBeenCalled();
  expect(logout).not.toHaveBeenCalled();
  expect(field('新密码').value).toBe('sample-new');
  mockChange.mockResolvedValueOnce({
    status: 200,
    data: { code: '200', data: true },
  });
  await act(async () => {
    const submit = button().onPress;
    await Promise.all([submit(), submit()]);
  });
  expect(mockChange).toHaveBeenCalledTimes(2);
  expect(field('当前密码').value).toBe('');
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  (Alert.alert as jest.Mock).mock.calls[0][2][0].onPress();
  expect(logout).toHaveBeenCalledWith({ type: 'Logout' });
  await act(async () => tree.unmount());
});
