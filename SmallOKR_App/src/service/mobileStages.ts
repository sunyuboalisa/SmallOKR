import { createContext } from 'react';
import type { IResult } from '../model/OKRModel';
import type useTargetService from './TargetService';

type Reader = Pick<ReturnType<typeof useTargetService>, 'getResults'>;

export async function fetchStages(
  service: Reader,
  targetId: string,
): Promise<IResult[]> {
  const { data } = await service.getResults(
    { targetId },
    { showLoading: false },
  );
  if (String(data.code) !== '200' || !Array.isArray(data.data))
    throw Error('阶段成果加载失败');
  return data.data;
}

// One instance per signed-in workspace. Never persist drafts or errors.
export function createMobileStages() {
  const ready = new Map<string, { rows: IResult[]; expires: number }>();
  const pending = new Map<string, Promise<IResult[]>>();
  function peek(id: string) {
    const entry = ready.get(id);
    return entry && Date.now() < entry.expires ? entry.rows : undefined;
  }
  function load(service: Reader, id: string) {
    const cached = peek(id);
    if (cached) return Promise.resolve(cached);
    const current = pending.get(id);
    if (current) return current;
    const request = fetchStages(service, id)
      .then(rows => {
        if (pending.get(id) === request) {
          ready.delete(id);
          if (ready.size >= 12) ready.delete(ready.keys().next().value!);
          ready.set(id, { rows, expires: Date.now() + 30000 });
        }
        return rows;
      })
      .finally(() => {
        if (pending.get(id) === request) pending.delete(id);
      });
    pending.set(id, request);
    return request;
  }
  function prefetch(service: Reader, id?: string) {
    if (id) load(service, id).catch(() => {}); // A foreground read can retry.
  }
  function invalidate(id: string) {
    pending.delete(id);
    ready.delete(id);
  }
  function snapshot(id: string) {
    return ready.get(id)?.rows;
  }
  return { snapshot, peek, load, prefetch, invalidate };
}
export const MobileStages = createContext<ReturnType<
  typeof createMobileStages
> | null>(null);
