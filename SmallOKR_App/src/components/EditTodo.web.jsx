import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import useTodoService from '../service/TodoService';
import { loadRepeatOptions } from '../service/repeatOptions';
import { DesktopPage, payload } from './DesktopPage';

function localTime(value) {
  const date = value?.includes('-')
    ? dayjs(value)
    : dayjs(dayjs().format('YYYY-MM-DD') + ' ' + value);
  return (date.isValid() ? date : dayjs()).format('YYYY-MM-DDTHH:mm');
}
export default function EditTodo(props) {
  return <TodoForm key={props.route.params.todo.id} {...props} />;
}
function TodoForm({ navigation, route }) {
  const { todo, isNew } = route.params;
  const service = useTodoService();
  const [name, setName] = useState(todo.name);
  const [description, setDescription] = useState(todo.description || '');
  const [start, setStart] = useState(() => localTime(todo.beginDate));
  const [end, setEnd] = useState(() => localTime(todo.endDate));
  const [options, setOptions] = useState(null);
  const [attempt, retry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setOptions(null);
    loadRepeatOptions(service, todo.id, isNew)
      .then(items => {
        if (live) setOptions(items);
      })
      .catch(() => {
        if (live) setOptions([]);
      });
    return () => {
      live = false;
    };
  }, [service, todo.id, isNew, attempt]);
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    if (!name.trim()) return setError('请填写任务名称');
    if (end < start) return setError('结束时间不能早于开始时间');
    setSaving(true);
    setError('');
    let saved = false;
    try {
      payload(
        await service.addOrSaveTodo({
          id: todo.id,
          status: todo.status ?? 0,
          name: name.trim(),
          description,
          beginDate: dayjs(start).format('YYYY-MM-DD HH:mm:ss'),
          endDate: dayjs(end).format('YYYY-MM-DD HH:mm:ss'),
        }),
      );
      saved = true;
      const remove = options
        ?.filter(r => !r.selected && r.todoRepeatId)
        .map(r => r.todoRepeatId);
      const add = options
        ?.filter(r => r.selected && !r.todoRepeatId)
        .map(r => ({ todoId: todo.id, repeatId: r.repeatId }));
      if (remove?.length) {
        payload(await service.deleteRepeat(remove));
        setOptions(prev =>
          prev.map(r =>
            remove.includes(r.todoRepeatId) ? { ...r, todoRepeatId: '' } : r,
          ),
        );
      }
      if (add?.length) payload(await service.addRepeat(add));
      navigation.goBack();
    } catch {
      setError(
        saved
          ? '待办已保存，重复周期保存失败，请重试。'
          : '保存失败，请重试。输入内容已保留。',
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <DesktopPage title={isNew ? '新增待办' : '编辑待办'} variant="todo-editor">
      <form className="sheet" onSubmit={save}>
        <fieldset disabled={saving}>
          <label>
            任务名称
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="输入任务名称"
            />
          </label>
          <label>
            任务描述
            <textarea
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="补充任务详情（选填）"
            />
          </label>
          <div className="times">
            <label>
              开始时间
              <input
                required
                type="datetime-local"
                value={start}
                onChange={e => setStart(e.target.value)}
              />
            </label>
            <label>
              结束时间
              <input
                required
                type="datetime-local"
                value={end}
                onChange={e => setEnd(e.target.value)}
              />
            </label>
          </div>
          <div className="repeat">
            <h3>重复周期</h3>
            {!options ? (
              <small>正在加载…</small>
            ) : !options.length ? (
              <span role="alert">
                无法加载重复周期{' '}
                <button type="button" onClick={() => retry(n => n + 1)}>
                  重试
                </button>
              </span>
            ) : (
              <div className="week">
                <button
                  type="button"
                  aria-pressed={!options.some(r => r.selected)}
                  onClick={() =>
                    setOptions(options.map(r => ({ ...r, selected: false })))
                  }
                >
                  不重复
                </button>
                {options.map(r => (
                  <button
                    key={r.repeatId}
                    type="button"
                    aria-label={r.title}
                    aria-pressed={r.selected}
                    onClick={() =>
                      setOptions(
                        options.map(item =>
                          item === r ? { ...r, selected: !r.selected } : item,
                        ),
                      )
                    }
                  >
                    {r.title.replace('星期', '周')}
                  </button>
                ))}
              </div>
            )}
          </div>
          {error && <div role="alert">{error}</div>}
          <footer>
            <button
              type="button"
              className="outline"
              onClick={() => navigation.goBack()}
            >
              取消
            </button>
            <button className="primary" type="submit" disabled={!options}>
              {saving ? '保存中…' : '保存待办'}
            </button>
          </footer>
        </fieldset>
      </form>
    </DesktopPage>
  );
}
