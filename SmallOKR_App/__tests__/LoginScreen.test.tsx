import React from 'react';
import Renderer, {act} from 'react-test-renderer';
import {LoginScreen} from '../src/screens/LoginScreen';
import {UserDispatchContext} from '../src/state/UserContext';

const mockLogin = jest.fn();
jest.mock('../src/service/UserService', () => () => ({
  healthCheck: async () => true, login: mockLogin,
}));
jest.mock('../src/state/UserContext', () => ({
  UserContext: require('react').createContext({userInfo: {username: 'test', namespaceUrl: 'https://example.test'}}),
  UserDispatchContext: require('react').createContext(null),
}));
jest.mock('../src/state/AppConfigContext', () => ({
  AppConfigContext: require('react').createContext({rememberMe: true}),
}));
jest.mock('../src/state/ThemeContext', () => ({
  useTheme: () => ({theme: {colors: {}}}),
}));
jest.mock('../src/components/AuthLayout', () => ({AuthLayout: 'View'}));
jest.mock('react-native', () => ({
  View: 'View', Text: 'Text', TextInput: 'TextInput', Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity', StyleSheet: {create: (s: any) => s},
}));

test('empty token offers two-step verification without persisting credentials', async () => {
  const dispatch = jest.fn();
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {
    tree = Renderer.create(<UserDispatchContext.Provider value={dispatch}>
      <LoginScreen {...({} as any)} />
    </UserDispatchContext.Provider>);
  });
  const change = (label: string, value: string) => act(() => {
    tree.root.findByProps({accessibilityLabel: label}).props.onChangeText(value);
  });
  const submit = () => act(async () => {
    await tree.root.findAllByType('TouchableOpacity' as any)[0].props.onPress();
  });
  mockLogin.mockResolvedValueOnce({data: {code: 200, data: ''}})
    .mockResolvedValueOnce({data: {code: 200, data: 'session'}});
  change('密码', 'example');
  await submit();
  expect(mockLogin).toHaveBeenCalledWith({username: 'test', password: 'example'});
  expect(dispatch).not.toHaveBeenCalled();
  change('动态验证码', '12');
  await submit();
  expect(mockLogin).toHaveBeenCalledTimes(1);
  change('动态验证码', '012345');
  await submit();
  expect(mockLogin).toHaveBeenLastCalledWith({username: 'test', password: 'example', totpCode: '012345'});
  expect(dispatch.mock.calls[0][0].user).toMatchObject({token: 'session', password: ''});
  expect(dispatch.mock.calls[0][0].user).not.toHaveProperty('totpCode');
  await act(async () => tree.unmount());
});
