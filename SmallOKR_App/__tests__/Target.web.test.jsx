import React from 'react';
import { act, create } from 'react-test-renderer';
import { Target } from '../src/components/Target.web';
import {
  TargetContextProvider,
  TargetDispatchContext,
} from '../src/state/TargetContext';

let mockFocused = true;
const mockService = { getTargets: jest.fn(), getResults: jest.fn() };
jest.mock('../src/service/TargetService', () => () => mockService);
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => mockFocused,
  useNavigation: () => ({}),
}));
jest.mock('../src/hooks/useUUID', () => ({ useUUID: () => ({}) }));
jest.mock('react-native-vector-icons/Ionicons', () => 'icon');
jest.mock(
  '../src/components/DesktopPage',
  () => ({
    DesktopPage: ({ children }) => children,
    payload: r => r.data.data,
  }),
  { virtual: true },
);

it('skips stale stages on refresh failure and retries stages independently', async () => {
  const targets = [{ id: 'a', name: '完善产品', status: 0 }];
  function Cached() {
    const dispatch = React.useContext(TargetDispatchContext);
    React.useEffect(() => {
      dispatch({ type: 'Load', targets });
    }, [dispatch]);
    return <Target />;
  }
  mockService.getTargets
    .mockRejectedValueOnce({ code: 'ERR_NETWORK' })
    .mockResolvedValueOnce({ data: { data: targets } });
  mockService.getResults.mockRejectedValueOnce(Error()).mockResolvedValueOnce({
    data: { code: 200, data: [{ id: 'r', name: '验收', value: 1 }] },
  });
  let tree;
  await act(async () => {
    tree = create(
      <TargetContextProvider>
        <Cached />
      </TargetContextProvider>,
    );
  });
  expect(mockService.getResults).not.toHaveBeenCalled();
  expect(JSON.stringify(tree.toJSON())).toContain('无法连接目标服务');
  const retry = () =>
    act(async () => {
      tree.root
        .findByProps({ role: 'alert' })
        .findByType('button')
        .props.onClick();
    });
  await retry();
  expect(JSON.stringify(tree.toJSON())).toContain('阶段成果加载失败');
  await retry();
  expect(mockService.getTargets).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(tree.toJSON())).toContain('验收');
  act(() => tree.unmount());
});

it('keeps empty stages visible across tab switches and slow background refreshes', async () => {
  mockService.getResults
    .mockClear()
    .mockResolvedValueOnce({ data: { code: 200, data: [] } })
    .mockReturnValue(new Promise(() => {}));
  mockService.getTargets.mockResolvedValue({
    data: { data: [{ id: 'a', name: '完善产品', status: 0 }] },
  });
  const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
  let tree;
  const page = () => (
    <TargetContextProvider>
      <Target />
    </TargetContextProvider>
  );
  try {
    await act(async () => {
      tree = create(page());
    });
    const detail = () =>
      tree.root
        .findByType('section')
        .findAllByType('button')
        .map(b => [b.children.join(''), b.props.disabled]);
    const original = detail();
    for (const time of [2000, 40000, 50000]) {
      if (time === 50000)
        mockService.getTargets.mockReturnValueOnce(new Promise(() => {}));
      mockFocused = false;
      await act(async () => {
        tree.update(page());
      });
      now.mockReturnValue(time);
      mockFocused = true;
      await act(async () => {
        tree.update(page());
      });
      expect(detail()).toEqual(original);
      expect(JSON.stringify(tree.toJSON())).toContain('暂无阶段成果');
      expect(mockService.getResults).toHaveBeenCalledTimes(
        time === 2000 ? 1 : 2,
      );
    }
  } finally {
    mockFocused = true;
    now.mockRestore();
    act(() => tree.unmount());
  }
});
