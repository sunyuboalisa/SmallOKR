import HeaderAddButton from './HeaderAddButton';
import { useLayout } from '../hooks/useLayout';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import React, { useContext, useEffect, useState, useCallback } from 'react';
import { StyleSheet } from 'react-native';
import {
  NavigationProp,
  useNavigation,
  useIsFocused,
} from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { TodoContext, TodoDispatchContext } from '../state/TodoContext';
import { TimeLine } from './TimeLine';
import useTodoService from '../service/TodoService';
import dayjs from 'dayjs';
import { ThemeContext } from '../state/ThemeContext';
import { IUITodo } from '../model/OKRModel';
import { MyStackScreenProps } from '../common/NativeScreenTypes';
import { useUUID } from '../hooks/useUUID';

const PlanHeaderRight = ({
  date = dayjs().format('YYYY-MM-DD'),
}: {
  date?: string;
}) => {
  const uuid = useUUID();
  const navigation =
    useNavigation<NavigationProp<MyReactNavigation.ParamList>>();
  const onAddBtnPress = () => {
    const now = date + ' ' + dayjs().format('HH:mm:ss');

    navigation.navigate('EditTodo', {
      isNew: true,
      todo: {
        name: '',
        description: '',
        beginDate: now,
        endDate: now,
        id: uuid.generateUUID(),
        status: 0,
      },
    });
  };
  return <HeaderAddButton label="新增待办" onPress={onAddBtnPress} />;
};

const Todo = ({ navigation }: MyStackScreenProps<'Todo'>) => {
  const { compact, floatingAdd } = useLayout();
  const focused = useIsFocused();
  const todoService = useTodoService();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTodo, setSelectedTodo] = useState<IUITodo>();
  const [date, setDate] = useState(() => dayjs().format('YYYY-MM-DD'));
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);

  const themeContext = useContext(ThemeContext);
  const todoContext = useContext(TodoContext);
  const dispatch = useContext(TodoDispatchContext);

  React.useLayoutEffect(() => {
    if (!floatingAdd)
      navigation.setOptions({
        headerRight: () => <PlanHeaderRight date={date} />,
      });
  }, [date, floatingAdd, navigation]);
  const closeModal = () => {
    setModalVisible(false);
  };

  const handleItemPress = useCallback(
    (data: IUITodo) => {
      const todo = todoContext.todos.find(t => t.id === data.id);
      if (!todo) return;

      navigation.navigate('EditTodo', {
        todo: {
          ...todo,
          beginDate: todo.beginDate.includes('-')
            ? todo.beginDate
            : date + ' ' + todo.beginDate,
          endDate: todo.endDate.includes('-')
            ? todo.endDate
            : date + ' ' + todo.endDate,
        },
      });
    },
    [navigation, todoContext.todos, date],
  );

  const handleItemLongPress = useCallback((data: IUITodo) => {
    setSelectedTodo(data);
    setModalVisible(true);
  }, []);

  const handleDelete = async () => {
    try {
      if (selectedTodo) {
        const res = await todoService.deleteTodo(selectedTodo.id);

        closeModal();
        dispatch({ type: 'Delete', id: selectedTodo.id });
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (!focused) return;
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    const fetchData = async () => {
      try {
        const res = await todoService.getTodosByDate(`${date} 00:00:00`, {
          showLoading: false,
        });
        const todos = res.data.data;
        if (!Array.isArray(todos)) throw new Error('Invalid todo response');
        if (active) dispatch({ type: 'Load', date, newTodos: todos });
      } catch {
        if (active) setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => {
      active = false;
    };
  }, [date, dispatch, reload, todoService, focused]);

  const changeDate = (offset: number) => {
    setLoading(true);
    setDate(current => dayjs(current).add(offset, 'day').format('YYYY-MM-DD'));
  };
  const labelColor = themeContext?.theme.colors.text;

  return (
    <View
      style={{
        ...styles.container,
        backgroundColor: themeContext?.theme.colors.background,
      }}
    >
      <View style={styles.dateBar}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => changeDate(-1)}
        >
          <Text style={{ color: labelColor }}>前一天</Text>
        </TouchableOpacity>
        <Text style={{ color: labelColor }}>{date}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => changeDate(1)}
        >
          <Text style={{ color: labelColor }}>后一天</Text>
        </TouchableOpacity>
      </View>
      {!compact && (
        <View style={{ flexDirection: 'row', marginBottom: 20, gap: 6 }}>
          {Array.from({ length: 7 }, (_, i) => {
            const day = dayjs(date)
              .subtract((dayjs(date).day() + 6) % 7, 'day')
              .add(i, 'day');
            const value = day.format('YYYY-MM-DD');
            const selected = value === date;
            return (
              <TouchableOpacity
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  if (!selected) {
                    setLoading(true);
                    setDate(value);
                  }
                }}
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 12,
                  alignItems: 'center',
                  backgroundColor: selected
                    ? '#4054dc'
                    : themeContext?.theme.colors.card,
                }}
              >
                <Text style={{ color: selected ? 'white' : labelColor }}>
                  周{'一二三四五六日'[i]}
                </Text>
                <Text
                  style={{
                    fontSize: 20,
                    fontWeight: '600',
                    marginTop: 6,
                    color: selected ? 'white' : labelColor,
                  }}
                >
                  {day.date()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <TimeLine
        data={
          todoContext.date !== date || loadFailed ? [] : todoContext.uiTodos
        }
        refreshing={loading && todoContext.date !== date}
        onRefresh={() => setReload(value => value + 1)}
        empty={
          <TouchableOpacity
            disabled={!loadFailed}
            onPress={() => setReload(value => value + 1)}
          >
            <Text style={[styles.emptyMessage, { color: labelColor }]}>
              {loading
                ? '正在加载待办…'
                : loadFailed
                ? '待办加载失败，点此重试'
                : '这一天没有待办'}
            </Text>
          </TouchableOpacity>
        }
        handleItemPress={handleItemPress}
        handleItemLongPress={handleItemLongPress}
      />
      {floatingAdd && <PlanHeaderRight date={date} />}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.modalMask}
          activeOpacity={1}
          onPress={closeModal}
        >
          <View style={styles.modalOuterContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHandle} />

              <TouchableOpacity onPress={handleDelete} style={styles.modalBtn}>
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  style={styles.modalBtnIcon}
                />
                <Text style={styles.modalBtnText}>标记完成待办</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (selectedTodo) {
                    handleItemPress(selectedTodo);
                  }
                  closeModal();
                }}
                style={styles.modalBtn}
              >
                <Ionicons
                  name="create-outline"
                  size={22}
                  style={styles.modalBtnIcon}
                />
                <Text style={styles.modalBtnText}>编辑待办</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDelete}
                style={[styles.modalBtn, styles.lastModalBtn]}
              >
                <Ionicons
                  name="trash-outline"
                  size={22}
                  style={[styles.modalBtnIcon, styles.dangerIcon]}
                />
                <Text style={[styles.modalBtnText, styles.dangerText]}>
                  删除待办
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  dateBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
  },
  emptyMessage: { textAlign: 'center', paddingTop: 40 },
  container: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 960,
    flex: 1,
    padding: 20,
  },
  closeText: {
    fontSize: 24,
    color: '#00479e',
    textAlign: 'center',
  },

  modalSize: {
    fontSize: 24,
  },
  modalMask: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalOuterContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 40, // 控制底部距离
  },
  modalContent: {
    width: '100%',
    maxWidth: 400, // 限制最大宽度
    backgroundColor: '#FFF',
    borderRadius: 16, // 统一圆角
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginVertical: 12,
  },
  modalBtn: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#EEEEEE',
  },
  lastModalBtn: {
    borderBottomWidth: 0, // 最后一项无边框
  },
  modalBtnText: {
    fontSize: 16,
    flex: 1,
    color: '#333',
  },
  modalBtnIcon: {
    marginRight: 16,
    color: '#666',
  },
  dangerIcon: {
    color: '#FF3B30',
  },
  dangerText: {
    color: '#FF3B30',
  },
});

export { PlanHeaderRight, Todo };
