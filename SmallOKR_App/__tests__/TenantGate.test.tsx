import React from 'react';
import Renderer, {act} from 'react-test-renderer';
import axios from 'axios';
import TenantGate, {ProfileSpaceButton} from '../src/components/TenantGate';
import {UserContext, UserDispatchContext} from '../src/state/UserContext';
jest.mock('react-native', () => ({Platform: {OS:'ios'}, View: 'View', Text: 'Text', ScrollView: 'ScrollView', TouchableOpacity: 'TouchableOpacity', TextInput: 'TextInput', ActivityIndicator: 'ActivityIndicator', StyleSheet: {create: (s: any) => s, hairlineWidth: 1}}));
jest.mock('../src/state/UserContext', () => {
  const R = require('react');return {UserContext: R.createContext(null), UserDispatchContext: R.createContext(null)};
});
jest.mock('../src/state/ThemeContext', () => ({ThemeContext: require('react').createContext(undefined)}));
jest.mock('axios', () => ({__esModule: true, default: {create: jest.fn(), post: jest.fn(), isAxiosError: (e: any) => Boolean(e?.response)}}));
const user = {username: 'alice', password: '', token: 'login-token', namespaceUrl: 'https://example.test', status: 'online' as const};
const dispatch = jest.fn();
const get = jest.fn();
const Data = () => <ProfileSpaceButton/>;
function fixture(info: any = user) {return <UserContext.Provider value={{userInfo: info, isLoading: false}}><UserDispatchContext.Provider value={dispatch}><TenantGate><Data/></TenantGate></UserDispatchContext.Provider></UserContext.Provider>;}
beforeEach(() => {jest.clearAllMocks();(axios.create as jest.Mock).mockReturnValue({get});});
test('legacy mode mounts business screens without selecting a tenant', async () => {
  get.mockResolvedValue({data: {enabled: false}});let tree!: Renderer.ReactTestRenderer;
  await act(async () => {tree = Renderer.create(fixture());});
  expect(tree.root.findAllByType(Data)).toHaveLength(1);
  await act(async () => tree.unmount());
});
test('tenant mode gates data loading and clears business screens while switching', async () => {
  get.mockImplementation((path: string) => Promise.resolve({data: path.endsWith('/tenancy') ? {enabled: true} : [{id: 'a', name: 'A', enabled: true, role: 'MEMBER'}, {id: 'b', name: 'B', enabled: true, role: 'ADMIN'}]}));
  (axios.post as jest.Mock).mockResolvedValue({data: {access_token: 'tenant-a-token'}});
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {tree = Renderer.create(fixture());});
  expect(tree.root.findAllByType(Data)).toHaveLength(0);
  const button = tree.root.findAllByType('TouchableOpacity' as any).find(b => b.findAllByType('Text' as any).some(t => t.children.join('').includes('A · MEMBER')))!;
  await act(async () => {await button.props.onPress();});
  expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({type: 'Login', user: expect.objectContaining({tenantId: 'a', token: 'tenant-a-token'})}));
  await act(async () => {tree.update(fixture(dispatch.mock.calls[0][0].user));});
  expect(tree.root.findAllByType(Data)).toHaveLength(1);
  const switcher = tree.root.findByType(Data).findByType('TouchableOpacity' as any);
  expect(switcher.props.accessibilityLabel).toBe('切换空间，当前为A');
  expect(tree.root.findAllByType('TouchableOpacity' as any)).toHaveLength(1);
  await act(async () => switcher.props.onPress());
  expect(tree.root.findAllByType(Data)).toHaveLength(0);
  await act(async () => tree.unmount());
});

test('an unauthorized workspace request reports why the login page returns', async () => {
  get.mockRejectedValueOnce({response: {status: 401}});
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {tree = Renderer.create(fixture());});
  expect(dispatch).toHaveBeenCalledWith({type: 'Logout', reason: expect.stringContaining('身份验证')});
  expect(tree.root.findAllByType(Data)).toHaveLength(0);
  await act(async () => tree.unmount());
});

test('test can select an authorized space when capability discovery fails', async () => {
  get.mockRejectedValueOnce({response: {status: 503}})
    .mockResolvedValueOnce({data: {code: 200, data: [
      {id: 'one', name: 'SmallOKR', role: 'MEMBER', enabled: true},
    ]}});
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {tree = Renderer.create(fixture({...user, username: 'test'}));});
  expect(get).toHaveBeenLastCalledWith('/api/v1/user/tenants');
  expect(JSON.stringify(tree.toJSON())).toContain('SmallOKR');
  expect(tree.root.findAllByType(Data)).toHaveLength(0);
  await act(async () => tree.unmount());
});

test.each([403, 404, 500])('membership failure %i cannot open business screens', async status => {
  get.mockResolvedValueOnce({data: {enabled: true}}).mockRejectedValueOnce({response: {status}});
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {tree = Renderer.create(fixture());});
  expect(tree.root.findAllByType(Data)).toHaveLength(0);
  expect(dispatch).not.toHaveBeenCalled();
  await act(async () => tree.unmount());
});
