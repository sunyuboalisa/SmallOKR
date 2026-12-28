import { createMobileStages, MobileStages } from '../src/service/mobileStages';
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { TextInput } from 'react-native';
import EditTarget from '../src/components/EditTarget';
import { TargetContextProvider } from '../src/state/TargetContext';

const mockGetResults = jest.fn();
const mockService = {
  getResults: mockGetResults,
  saveTarget: jest.fn(),
  saveResult: jest.fn(),
  deleteResult: jest.fn(),
};

jest.mock('react-native', () => {
  const React = require('react');
  return {
    TextInput: 'TextInput',
    Text: 'Text',
    View: 'View',
    ScrollView: 'ScrollView',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    Pressable: 'Pressable',
    Platform: { OS: 'android' },
    StyleSheet: { create: (styles: object) => styles },
    FlatList: ({ data, renderItem }: any) =>
      React.createElement(
        'FlatList',
        null,
        data.map((item: any, index: number) =>
          React.createElement(
            React.Fragment,
            { key: item.id || index },
            renderItem({ item, index }),
          ),
        ),
      ),
  };
});

jest.mock('../src/service/TargetService', () => ({
  __esModule: true,
  default: () => mockService,
}));
jest.mock('../src/state/ThemeContext', () => ({
  ThemeContext: require('react').createContext(undefined),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');

test.each([200, '200'])(
  'shows existing stage results for success code %p',
  async code => {
    mockGetResults.mockResolvedValueOnce({
      data: {
        code,
        data: [
          {
            id: 'stage-1',
            targetId: 'target-1',
            name: 'Existing stage',
            value: 'Existing result',
          },
        ],
      },
    });
    let renderer: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <TargetContextProvider>
          <EditTarget
            navigation={{} as any}
            route={
              {
                params: {
                  target: { id: 'target-1', name: 'Target', description: '' },
                },
              } as any
            }
          />
        </TargetContextProvider>,
      );
    });
    const inputValues = renderer!.root
      .findAllByType(TextInput)
      .map(input => input.props.value);
    expect(inputValues).toContain('Existing stage');
    expect(inputValues).toContain('Existing result');
    await ReactTestRenderer.act(async () => renderer!.unmount());
  },
);

test('renders prepared results immediately without refetching and keeps edits local', async () => {
  mockGetResults.mockReset();
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <TargetContextProvider>
        <EditTarget
          navigation={{} as any}
          route={
            {
              params: {
                target: {
                  id: 'prepared-target',
                  name: 'Target',
                  description: '',
                },
                initialResults: [
                  {
                    id: 'prepared-stage',
                    targetId: 'prepared-target',
                    name: 'Prepared stage',
                    value: 'Prepared value',
                  },
                ],
              },
            } as any
          }
        />
      </TargetContextProvider>,
    );
  });
  expect(mockGetResults).not.toHaveBeenCalled();
  const stageInput = renderer.root
    .findAllByType(TextInput)
    .find(input => input.props.value === 'Prepared stage');
  expect(stageInput).toBeDefined();
  await ReactTestRenderer.act(async () =>
    stageInput!.props.onChangeText('Edited stage'),
  );
  expect(
    renderer.root.findAllByType(TextInput).map(input => input.props.value),
  ).toContain('Edited stage');
  await ReactTestRenderer.act(async () => renderer.unmount());
});

test('keeps edits while retrying stages and commits table changes only on save', async () => {
  let rejectLoad!: (error: Error) => void;
  mockGetResults
    .mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectLoad = reject;
      }),
    )
    .mockResolvedValueOnce({
      data: {
        code: 200,
        data: [{ id: 's', name: 'first', value: 'old', targetId: 'a' }],
      },
    });
  const ok = { data: { code: 200, data: true } };
  mockService.saveTarget.mockResolvedValue(ok);
  mockService.saveResult.mockResolvedValue(ok);
  mockService.deleteResult.mockResolvedValue(ok);
  const goBack = jest.fn();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  const act = ReactTestRenderer.act;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <TargetContextProvider>
        <EditTarget
          navigation={{ goBack } as any}
          route={
            {
              params: {
                target: { id: 'a', name: 'original', description: '' },
              },
            } as any
          }
        />
      </TargetContextProvider>,
    );
  });
  const byLabel = (accessibilityLabel: string) =>
    tree.root.findByProps({ accessibilityLabel }).props;
  const press = async (label: string) => {
    await act(async () => {
      byLabel(label).onPress();
    });
  };
  expect(byLabel('新增一行').disabled).toBe(true);
  await act(async () => {
    tree.root
      .findByProps({ placeholder: '请输入目标名称' })
      .props.onChangeText('draft');
    rejectLoad(Error('offline'));
  });
  expect(byLabel('新增一行').disabled).toBe(true);
  await act(async () => {
    tree.root
      .findByProps({ children: '阶段成果加载失败，点此重试' })
      .parent!.props.onPress();
  });
  expect(
    tree.root.findByProps({ placeholder: '请输入目标名称' }).props.value,
  ).toBe('draft');
  await press('删除第1行');
  expect(mockService.deleteResult).not.toHaveBeenCalled();
  await press('撤销删除第1行');
  await press('新增一行');
  await press('新增一行');
  await act(async () => {
    byLabel('第1行具体成果').onChangeText('edited');
    byLabel('第3行阶段名称').onChangeText('final');
    byLabel('第3行具体成果').onChangeText('done');
  });
  await press('删除第2行');
  expect(byLabel('第2行具体成果').value).toBe('done');
  await act(async () => {
    await tree.root
      .findByProps({ children: '保存目标' })
      .parent!.props.onPress();
  });
  expect(mockService.deleteResult).not.toHaveBeenCalled();
  expect(mockService.saveResult).toHaveBeenCalledWith([
    expect.objectContaining({ id: 's', value: 'edited' }),
    expect.objectContaining({
      id: '',
      name: 'final',
      value: 'done',
      targetId: 'a',
    }),
  ]);
  expect(goBack).toHaveBeenCalled();
  await act(async () => tree.unmount());
});

test('mobile keeps new rows typed during loading and opens warm stages without a second request', async () => {
  const stages = createMobileStages();
  let finish!: (response: any) => void;
  mockGetResults.mockReset().mockReturnValueOnce(
    new Promise(resolve => {
      finish = resolve;
    }),
  );
  const act = ReactTestRenderer.act;
  const element = (
    <MobileStages.Provider value={stages}>
      <TargetContextProvider>
        <EditTarget
          navigation={{} as any}
          route={
            {
              params: { target: { id: 'one', name: 'goal', description: '' } },
            } as any
          }
        />
      </TargetContextProvider>
    </MobileStages.Provider>
  );
  let tree!: ReactTestRenderer.ReactTestRenderer;
  const props = (accessibilityLabel: string) =>
    tree.root.findByProps({ accessibilityLabel }).props;
  await act(async () => {
    tree = ReactTestRenderer.create(element);
  });
  expect(props('新增一行').disabled).toBe(false);
  expect(
    tree.root.findByProps({ children: '保存目标' }).parent!.props.disabled,
  ).toBe(true);
  await act(async () => {
    props('新增一行').onPress();
  });
  await act(async () => {
    props('第1行阶段名称').onChangeText('draft');
  });
  await act(async () => {
    finish({
      data: {
        code: 200,
        data: [{ id: 's', name: 'server', value: 'saved', targetId: 'one' }],
      },
    });
  });
  expect(props('第1行阶段名称').value).toBe('server');
  expect(props('第2行阶段名称').value).toBe('draft');
  await act(async () => tree.unmount());
  await act(async () => {
    tree = ReactTestRenderer.create(element);
  });
  expect(mockGetResults).toHaveBeenCalledTimes(1);
  expect(props('第1行阶段名称').value).toBe('server');
  expect(JSON.stringify(tree.toJSON())).not.toContain('draft');
  expect(JSON.stringify(tree.toJSON())).not.toContain('正在加载阶段成果');
  await act(async () => tree.unmount());
});
