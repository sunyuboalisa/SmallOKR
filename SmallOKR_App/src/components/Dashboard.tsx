import { MobileStages } from '../service/mobileStages';
import { useLayout } from '../hooks/useLayout';
import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import GalaxyGraph from './GalaxyGraph';
import useTargetService from '../service/TargetService';
import { TargetContext, TargetDispatchContext } from '../state/TargetContext';
import { useTheme } from '../state/ThemeContext';
import { MyTabScreenProps } from '../common/NativeScreenTypes';
import { useIsFocused } from '@react-navigation/native';
import useTodoService from '../service/TodoService';
import { TodoDispatchContext } from '../state/TodoContext';
import dayjs from 'dayjs';

const Dashboard = ({ navigation }: MyTabScreenProps<'Dashboard'>) => {
  const { desktop } = useLayout();
  const isFocused = useIsFocused();
  const service = useTargetService();
  const todoService = useTodoService();
  const dispatchTodos = useContext(TodoDispatchContext);
  const prefetched = React.useRef(false);
  useEffect(() => {
    if (!isFocused || prefetched.current) return;
    let active = true;
    const date = dayjs().format('YYYY-MM-DD');
    todoService
      .getTodosByDate(date + ' 00:00:00', { showLoading: false })
      .then(({ data }) => {
        if (active && String(data.code) === '200' && Array.isArray(data.data)) {
          dispatchTodos({ type: 'Load', date, newTodos: data.data });
          prefetched.current = true;
        }
      })
      .catch(() => {}); // The list handles retries and errors when opened.
    return () => {
      active = false;
    };
  }, [isFocused, todoService, dispatchTodos]);
  const { targets } = useContext(TargetContext);
  const stages = useContext(MobileStages);
  const firstId = targets[0]?.id;
  useEffect(() => {
    if (isFocused) stages?.prefetch(service, firstId);
  }, [isFocused, stages, service, firstId]);
  const dispatch = useContext(TargetDispatchContext);
  const { theme } = useTheme();
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    setError(false);
    try {
      const res = await service.getTargets({ showLoading: false });
      if (String(res.data.code) !== '200' || !Array.isArray(res.data.data))
        throw Error('load');
      dispatch({ type: 'Load', targets: res.data.data });
    } catch {
      setError(true);
    }
  }, [service, dispatch]);
  useEffect(() => {
    load();
  }, [load]);
  const open = useCallback(
    (id: string) => {
      const target = targets.find(t => t.id === id);
      if (!target) return;
      stages?.prefetch(service, target.id);
      navigation.navigate('TargetTab', {
        screen: 'EditTarget',
        initial: false,
        params: { target },
      });
    },
    [targets, navigation, stages, service],
  );
  const data = useMemo(
    () => targets.map(({ id, name }) => ({ id, name })),
    [targets],
  );
  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      {desktop && (
        <View
          style={{
            width: 300,
            padding: 22,
            backgroundColor: theme.colors.card,
          }}
        >
          <Text
            style={{
              fontSize: 21,
              fontWeight: '700',
              color: theme.colors.text,
              marginBottom: 20,
            }}
          >
            我的目标 · {targets.length}
          </Text>
          <ScrollView>
            {targets.map((target, index) => (
              <Pressable
                key={target.id}
                accessibilityRole="button"
                onPress={() => open(target.id)}
                style={({ pressed }) => ({
                  backgroundColor: theme.colors.background,
                  borderRadius: 12,
                  marginBottom: 10,
                  padding: 16,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <Text
                  numberOfLines={2}
                  style={{
                    fontWeight: '600',
                    fontSize: 16,
                    color: theme.colors.text,
                  }}
                >
                  <Text style={{ color: theme.colors.primary }}>
                    {String(index + 1).padStart(2, '0')}{' '}
                  </Text>
                  {target.name}
                </Text>
                {!!target.description && (
                  <Text
                    numberOfLines={2}
                    style={{
                      marginTop: 8,
                      lineHeight: 20,
                      color: theme.colors.placeholder,
                    }}
                  >
                    {target.description}
                  </Text>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <GalaxyGraph data={data} active={isFocused} onNodeDoublePress={open} />
        {!error && !targets.length && (
          <View
            style={[
              StyleSheet.absoluteFill,
              { justifyContent: 'center', alignItems: 'center' },
            ]}
          >
            <Text
              style={{
                fontWeight: '700',
                fontSize: 22,
                color: theme.colors.text,
              }}
            >
              还没有目标
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('TargetTab', {
                  screen: 'Target',
                  params: { reload: false },
                })
              }
              style={{ padding: 16 }}
            >
              <Text style={{ color: theme.colors.primary }}>
                前往目标页添加 →
              </Text>
            </Pressable>
          </View>
        )}
      </View>
      {error && (
        <Pressable
          accessibilityRole="button"
          onPress={load}
          style={[styles.error, { backgroundColor: theme.colors.card }]}
        >
          <Text style={{ color: theme.colors.text, fontSize: 13 }}>
            加载失败，点击重试
          </Text>
        </Pressable>
      )}
    </View>
  );
};
export default Dashboard;
const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row' },
  error: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
