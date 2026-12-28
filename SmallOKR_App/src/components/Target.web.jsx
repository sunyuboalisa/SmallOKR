import React, { useContext, useEffect, useState } from 'react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { TargetContext, TargetDispatchContext } from '../state/TargetContext';
import useTargetService from '../service/TargetService';
import { MobileStages, createMobileStages } from '../service/mobileStages';
import { useUUID } from '../hooks/useUUID';
import { DesktopPage, payload } from './DesktopPage';

export function TargetHeaderRight() {
  const navigation = useNavigation();
  const { generateUUID } = useUUID();
  return (
    <button
      className="primary square"
      aria-label="新增目标"
      title="新增目标"
      onClick={() =>
        navigation.navigate('EditTarget', {
          target: { name: '', description: '', id: generateUUID(), status: 0 },
          initialResults: [],
        })
      }
    >
      ＋
    </button>
  );
}

export function Target({ navigation }) {
  const shared = useContext(MobileStages);
  const cache = React.useMemo(() => shared ?? createMobileStages(), [shared]);
  const service = useTargetService();
  const focused = useIsFocused();
  const { targets } = useContext(TargetContext);
  const dispatch = useContext(TargetDispatchContext);
  const refresh = React.useRef(null);
  const [filter, setFilter] = useState('全部');
  const [query, setQuery] = useState('');
  const [id, choose] = useState(null);
  const [results, setResults] = useState(null);
  const [status, setStatus] = useState('loading');
  const loading = status === 'loading';
  const [stageRetry, setStageRetry] = useState(0);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const done = t => Number(t.status) === 2;
  const list = targets.filter(
    t =>
      (filter === '全部' || done(t) === (filter === '已完成')) &&
      t.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const current = list.find(t => t.id === id) ?? list[0];
  const targetId = current?.id;
  useEffect(() => {
    if (!focused) {
      setStatus('loading');
      return;
    }
    let active = true;
    setStatus('loading');
    setError('');
    refresh.current = service
      .getTargets({ showLoading: false })
      .then(payload)
      .then(data => {
        if (!Array.isArray(data)) throw Error();
        if (!active) return;
        dispatch({ type: 'Load', targets: data });
        setStatus('ready');
        return data;
      })
      .catch(reason => {
        if (!active) return;
        setStatus('failed');
        setError(
          reason?.code === 'ERR_NETWORK'
            ? '无法连接目标服务，请检查网络和网关是否可用'
            : reason?.response?.status
            ? `目标加载失败（HTTP ${reason.response.status}）`
            : '目标数据格式异常',
        );
      });
    return () => {
      active = false;
      refresh.current = null;
    };
  }, [focused, service, dispatch, retry]);
  useEffect(() => {
    setConfirmId(null);
  }, [focused, targetId]);
  useEffect(() => {
    if (!focused || !targetId || status !== 'ready') return;
    setResults(null);
    let active = true;
    cache
      .load(service, targetId)
      .then(() => {
        if (active) setResults({ targetId });
      })
      .catch(() => {
        if (active) setResults({ targetId, error: true });
      });
    return () => {
      active = false;
    };
  }, [focused, targetId, service, status, stageRetry, cache]);
  const stages = cache.snapshot(targetId);
  const stageFailed = results?.error && results.targetId === targetId;
  // Keep controls stable during background refresh, but act on the latest record.
  async function change(action) {
    setBusy(true);
    setError('');
    try {
      const request = refresh.current;
      const records = loading ? await request : targets;
      if (!records || request !== refresh.current) return;
      const latest = records.find(t => t.id === targetId);
      if (!latest) return;
      if (action === 'edit') {
        const initialResults = await cache.load(service, targetId);
        if (request === refresh.current)
          navigation.navigate('EditTarget', { target: latest, initialResults });
      } else if (action === 'delete') {
        payload(await service.deleteTarget(targetId));
        cache.invalidate(targetId);
        dispatch({ type: 'Delete', targetId });
      } else {
        const updated = { ...latest, status: done(current) ? 0 : 2 };
        payload(await service.saveTarget(updated));
        dispatch({
          type: 'Upsert',
          target: updated,
        });
      }
      setConfirmId(null);
    } catch {
      setError('操作失败，请重试');
    } finally {
      setBusy(false);
    }
  }
  const reload = <button onClick={() => setRetry(n => n + 1)}>重新加载</button>;
  return (
    <DesktopPage title="目标" actions={<TargetHeaderRight />}>
      <div className="goal-tools">
        <div className="view-switch">
          {['全部', '进行中', '已完成'].map(f => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="搜索目标"
          aria-label="搜索目标"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert">
          {error} {reload}
        </p>
      )}
      {loading && !targets.length ? (
        <p className="empty">正在加载目标…</p>
      ) : status === 'failed' ? null : !current ? (
        <div className="sheet empty">
          {targets.length ? '没有匹配的目标' : '暂无目标，点击右上角加号创建'}
        </div>
      ) : (
        <div className="goal-grid">
          <aside className="sheet goal-list">
            <h2>
              我的目标 <small>{list.length}</small>
            </h2>
            {list.map(t => (
              <button
                key={t.id}
                aria-pressed={t.id === targetId}
                onClick={() => choose(t.id)}
              >
                <Ionicons
                  name={done(t) ? 'checkmark-circle-outline' : 'flag-outline'}
                  size={18}
                  color="currentColor"
                />
                <span>{t.name}</span>
                <span aria-hidden="true">›</span>
              </button>
            ))}
          </aside>
          <section className="sheet goal-detail">
            <header>
              <span className="status">
                {done(current) ? '已完成' : '进行中'}
              </span>
              <button
                disabled={!stages || !!stageFailed || busy}
                onClick={() => change('edit')}
              >
                编辑目标
              </button>
            </header>
            <h2>{current.name}</h2>
            <p>{current.description || '暂无目标描述'}</p>
            <h3>
              阶段成果 <small>{stages?.length}</small>
            </h3>
            {stageFailed ? (
              <p role="alert">
                阶段成果加载失败{' '}
                <button onClick={() => setStageRetry(n => n + 1)}>
                  重新加载
                </button>
              </p>
            ) : !stages ? (
              <p>正在加载…</p>
            ) : stages.length ? (
              <table className="stage-table" aria-label="阶段成果">
                <thead>
                  <tr>
                    <th scope="col">阶段名称</th>
                    <th scope="col">具体成果</th>
                  </tr>
                </thead>
                <tbody>
                  {stages.map(r => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td>{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>暂无阶段成果，可在编辑目标时添加。</p>
            )}
            <footer>
              {confirmId === targetId ? (
                <>
                  <span>确认删除此目标？</span>
                  <button onClick={() => setConfirmId(null)}>取消</button>
                  <button
                    className="danger"
                    disabled={busy}
                    onClick={() => change('delete')}
                  >
                    确认删除
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="danger"
                    disabled={busy}
                    onClick={() => setConfirmId(targetId)}
                  >
                    删除
                  </button>
                  <button
                    className="outline"
                    disabled={busy}
                    onClick={() => change('toggle')}
                  >
                    {done(current) ? '恢复进行中' : '标记完成'}
                  </button>
                </>
              )}
            </footer>
          </section>
        </div>
      )}
    </DesktopPage>
  );
}
