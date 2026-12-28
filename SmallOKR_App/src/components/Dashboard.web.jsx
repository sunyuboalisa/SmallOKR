import React, { useContext, useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../state/ThemeContext';
import { TargetContext, TargetDispatchContext } from '../state/TargetContext';
import useTargetService from '../service/TargetService';
import useTodoService from '../service/TodoService';
import { MobileStages } from '../service/mobileStages';
import { usePrepareTargetEditor } from '../hooks/usePrepareTargetEditor';
import { useUUID } from '../hooks/useUUID';
import { formatTodoTime } from '../service/todoTime';
import { TodoContext, TodoDispatchContext } from '../state/TodoContext';
import GalaxyGraph from './GalaxyGraph';
import './workspace.css';

function Landscape() {
  return (
    <svg
      className="landscape"
      aria-hidden="true"
      viewBox="0 0 520 180"
      preserveAspectRatio="xMaxYMax meet"
    >
      <circle cx="385" cy="75" r="53" fill="#ffdb9b" />
      <path
        fill="#b2c2ff"
        d="M0 180 116 94 159 124 258 47 387 151 470 89 520 122V180Z"
      />
      <path
        fill="#8295ed"
        d="M42 180 170 110 216 139 326 58 403 129 520 80V180Z"
      />
      <path
        fill="#5061cf"
        d="M78 180 207 121 246 139 325 58 347 115 418 149 520 97V180Z"
      />
      <path fill="#e8edff" d="m280 92 46-34 38 35-24-10-9 9-8-14-17 15 2-10Z" />
      <path stroke="#273ca4" strokeWidth="3" d="M326 59V14" />
      <path
        fill="#ff8057"
        d="M327 14Q344 7 362 20L350 25 358 33Q341 26 327 34Z"
      />
      <path fill="#3143ad" d="M185 180Q270 133 368 159T520 132V180Z" />
      <path
        stroke="#fff"
        strokeWidth="2"
        strokeDasharray="4 6"
        fill="none"
        d="M50 174Q100 112 191 146T310 98"
      />
    </svg>
  );
}

function Panel({
  showTime,
  title,
  icon,
  status,
  items,
  onRetry,
  onAll,
  onOpen,
  empty,
}) {
  return (
    <section className="work-panel">
      <header>
        <h2>
          <span aria-hidden="true">{icon}</span>
          {title}
        </h2>
        <button onClick={onAll}>查看全部 →</button>
      </header>
      {status === 'error' ? (
        <button className="empty" onClick={onRetry}>
          加载失败，点击重试
        </button>
      ) : status === 'loading' ? (
        <p className="empty">正在加载…</p>
      ) : !items.length ? (
        <p className="empty">{empty}</p>
      ) : (
        items.slice(0, 6).map((item, i) => (
          <button
            key={item.id}
            className="work-row"
            onClick={() => onOpen(item)}
          >
            <b>
              {showTime
                ? formatTodoTime(item.beginDate) || '—'
                : String(i + 1).padStart(2, '0')}
            </b>
            <span>{item.name}</span>
            <span>›</span>
          </button>
        ))
      )}
    </section>
  );
}

export default function Dashboard({ navigation }) {
  const { theme } = useTheme();
  const focused = useIsFocused();
  const { targets } = useContext(TargetContext);
  const dispatch = useContext(TargetDispatchContext);
  const targetService = useTargetService();
  const todoService = useTodoService();
  const cache = useContext(MobileStages);
  const prepare = usePrepareTargetEditor();
  const { generateUUID } = useUUID();
  const dispatchTodos = useContext(TodoDispatchContext);
  const { date: todoDay, todos } = useContext(TodoContext);
  const [targetStatus, setTargetStatus] = useState('loading');
  const [todoStatus, setTodoStatus] = useState('loading');
  const [reload, setReload] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const selected =
    targets.find(target => target.id === selectedId) ?? targets[0];
  const [graph, setGraph] = useState(false);
  const [today, setToday] = useState(() => dayjs().format('YYYY-MM-DD'));
  useEffect(() => {
    if (!focused) return;
    const tick = () => setToday(dayjs().format('YYYY-MM-DD'));
    tick();
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, [focused]);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    async function load(request, save, status) {
      status(previous => (previous === 'ready' ? previous : 'loading'));
      try {
        const { data } = await request;
        if (!Array.isArray(data.data) || String(data.code) !== '200')
          throw Error();
        if (active) {
          save(data.data);
          status('ready');
        }
      } catch {
        if (active) status('error');
      }
    }
    load(
      targetService.getTargets({ showLoading: false }),
      list => {
        dispatch({ type: 'Load', targets: list });
        cache?.prefetch(targetService, list[0]?.id);
      },
      setTargetStatus,
    );
    load(
      todoService.getTodosByDate(today + ' 00:00:00', { showLoading: false }),
      list => {
        const sorted = [...list].sort((a, b) =>
          (formatTodoTime(a.beginDate) || '99:99').localeCompare(
            formatTodoTime(b.beginDate) || '99:99',
          ),
        );
        dispatchTodos({ type: 'Load', date: today, newTodos: sorted });
      },
      setTodoStatus,
    );
    return () => {
      active = false;
    };
  }, [
    focused,
    today,
    cache,
    reload,
    targetService,
    todoService,
    dispatch,
    dispatchTodos,
  ]);

  const editTarget = async target => {
    const params = await prepare(
      target || { id: generateUUID(), name: '', description: '', status: 0 },
      !target,
    );
    if (params)
      navigation.navigate('TargetTab', {
        screen: 'EditTarget',
        initial: false,
        params,
      });
  };
  const editTodo = todo => {
    const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
    navigation.navigate('TodoTab', {
      screen: 'EditTodo',
      initial: false,
      params: {
        isNew: !todo,
        todo: todo || {
          id: generateUUID(),
          name: '',
          description: '',
          status: 0,
          beginDate: now,
          endDate: now,
        },
      },
    });
  };
  const retry = () => setReload(n => n + 1);
  const date = dayjs(today);
  return (
    <main className={'workspace' + (theme.dark ? ' dark' : '')}>
      <div className={graph ? 'work-wrap graph-view' : 'work-wrap'}>
        <header className="work-header">
          <h1>工作台</h1>
          <div className="view-switch">
            <button aria-pressed={!graph} onClick={() => setGraph(false)}>
              概览
            </button>
            <button aria-pressed={graph} onClick={() => setGraph(true)}>
              星图
            </button>
          </div>
        </header>
        {!graph && (
          <section className="work-hero">
            <Landscape />
            <div>
              <time>
                {date.format('YYYY 年 M 月 D 日')} · 星期
                {'日一二三四五六'[date.day()]}
              </time>
              <h2>今日安排</h2>
              <div className="work-actions">
                <button onClick={() => editTodo()}>＋ 新增待办</button>
                <button onClick={() => editTarget()}>＋ 新增目标</button>
              </div>
            </div>
          </section>
        )}
        {graph ? (
          <section className="work-panel graph">
            <header>
              <h2>
                目标星图{' '}
                {targetStatus === 'ready' && <small>{targets.length}</small>}
              </h2>
              <button
                className="graph-add"
                aria-label="新增目标"
                title="新增目标"
                onClick={() => editTarget()}
              >
                ＋
              </button>
            </header>
            <div className="graph-canvas">
              {targetStatus === 'error' ? (
                <button onClick={retry}>加载失败，点击重试</button>
              ) : targetStatus === 'loading' ? (
                '正在加载…'
              ) : targets.length ? (
                <GalaxyGraph
                  data={targets}
                  selectedTarget={selected?.id}
                  onSelectTarget={setSelectedId}
                  active={focused}
                  onNodeDoublePress={id =>
                    editTarget(targets.find(t => t.id === id))
                  }
                />
              ) : (
                <p className="empty">添加目标后，就能在星图上查看。</p>
              )}
            </div>
            {selected && targetStatus === 'ready' && (
              <footer>
                <select
                  aria-label="选择目标"
                  value={selected.id}
                  onChange={event => setSelectedId(event.target.value)}
                >
                  {targets.map(target => (
                    <option key={target.id} value={target.id}>
                      {target.name}
                    </option>
                  ))}
                </select>
                <button onClick={() => editTarget(selected)}>编辑目标</button>
              </footer>
            )}
          </section>
        ) : (
          <div className="work-grid">
            <Panel
              showTime
              title="今日待办"
              icon="✓"
              status={
                todoDay !== today && todoStatus === 'ready'
                  ? 'loading'
                  : todoStatus
              }
              items={todos}
              onRetry={retry}
              onOpen={editTodo}
              onAll={() => navigation.navigate('TodoTab', { screen: 'Todo' })}
              empty="今天还没有待办"
            />
            <Panel
              title="我的目标"
              icon="◎"
              status={targetStatus}
              items={targets}
              onRetry={retry}
              onOpen={editTarget}
              onAll={() =>
                navigation.navigate('TargetTab', {
                  screen: 'Target',
                  params: { reload: false },
                })
              }
              empty="暂时没有目标"
            />
          </div>
        )}
      </div>
    </main>
  );
}
