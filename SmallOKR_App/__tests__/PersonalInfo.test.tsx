import { UserContext } from '../src/state/UserContext';
import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { ProfileProvider } from '../src/state/ProfileContext';
import PersonalInfo from '../src/components/PersonalInfo';
import { CurrentSpace, SwitchSpace } from '../src/components/TenantGate';
const mockGetProfile = jest.fn();
let mockFocused = true;
jest.mock('../src/service/UserService', () => () => ({
  getProfile: mockGetProfile,
}));
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => mockFocused,
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('../src/state/UserContext', () => ({
  UserContext: require('react').createContext({
    userInfo: { username: 'local' },
  }),
}));
jest.mock('../src/state/ThemeContext', () => ({
  useTheme: () => ({ theme: { colors: {} } }),
}));
jest.mock('../src/components/TenantGate', () => ({
  CurrentSpace: require('react').createContext(undefined),
  SwitchSpace: require('react').createContext(null),
}));
jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  useWindowDimensions: () => ({ width: 390 }),
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  Pressable: 'Pressable',
  StyleSheet: { create: (s: any) => s, hairlineWidth: 1 },
}));

test('shows workspace, retries the profile and masks email again after navigation', async () => {
  const switchSpace = jest.fn(),
    navigate = jest.fn();
  const render = () => (
    <CurrentSpace.Provider
      value={{ id: 'a', enabled: true, name: '研发', role: 'ADMIN' }}
    >
      <SwitchSpace.Provider value={switchSpace}>
        <ProfileProvider>
          <PersonalInfo navigation={{ navigate } as any} route={{} as any} />
        </ProfileProvider>
      </SwitchSpace.Provider>
    </CurrentSpace.Provider>
  );
  const email = 'alice@example.org';
  mockGetProfile
    .mockRejectedValueOnce(Error())
    .mockResolvedValue({ username: 'alice', email });
  let tree!: Renderer.ReactTestRenderer;
  const content = () => JSON.stringify(tree.toJSON());
  await act(async () => {
    tree = Renderer.create(render());
  });
  expect(content()).toContain('管理员');
  expect(content()).toContain('研发');
  await act(async () => {
    tree.root.findByProps({ children: '重试' }).parent!.props.onPress();
  });
  expect(content()).toContain('a•••@example.org');
  expect(content()).not.toContain(email);
  await act(async () => {
    tree.root.findByProps({ accessibilityLabel: '显示邮箱' }).props.onPress();
  });
  expect(content()).toContain(email);
  await act(async () => {
    mockFocused = false;
    tree.update(render());
  });
  await act(async () => {
    mockFocused = true;
    tree.update(render());
  });
  expect(content()).not.toContain(email);
  await act(async () => {
    tree.root
      .findByProps({ accessibilityLabel: '切换工作空间' })
      .props.onPress();
    tree.root.findByProps({ children: '修改密码' }).parent!.props.onPress();
  });
  expect(mockGetProfile).toHaveBeenCalledTimes(2);
  expect(switchSpace).toHaveBeenCalledTimes(1);
  expect(navigate).toHaveBeenCalledWith('ChangePassword');
  await act(async () => tree.unmount());
});

test('prefetches before opening the profile and ignores a late response from another space', async () => {
  mockGetProfile.mockReset();
  let finish!: (value: unknown) => void;
  mockGetProfile
    .mockReturnValueOnce(
      new Promise(resolve => {
        finish = resolve;
      }),
    )
    .mockResolvedValueOnce({ username: 'local', email: 'new@example.org' });
  const page = (tenantId: string, open: boolean) => (
    <UserContext.Provider
      value={{
        isLoading: false,
        userInfo: {
          username: 'local',
          token: 'token',
          tenantId,
          namespaceUrl: 'https://example.org',
          password: '',
          status: 'online',
        },
      }}
    >
      <ProfileProvider>
        {open ? (
          <PersonalInfo navigation={{} as any} route={{} as any} />
        ) : null}
      </ProfileProvider>
    </UserContext.Provider>
  );
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {
    tree = Renderer.create(page('a', false));
  });
  expect(mockGetProfile).toHaveBeenCalledTimes(1);
  await act(async () => tree.update(page('a', true)));
  expect(mockGetProfile).toHaveBeenCalledTimes(1);
  await act(async () => tree.update(page('b', true)));
  await act(async () => {
    finish({ username: 'old', email: 'old@example.net' });
  });
  expect(mockGetProfile).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(tree.toJSON())).toContain('n•••@example.org');
  expect(JSON.stringify(tree.toJSON())).not.toContain('example.net');
  await act(async () => tree.unmount());
});
