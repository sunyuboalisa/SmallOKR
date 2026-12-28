import type useTodoService from './TodoService';

type RepeatApi = Pick<
  ReturnType<typeof useTodoService>,
  'getRepeatDicEntrys' | 'getRepeat'
>;
type Entry = { id: string; entryValue: string };
type Saved = { repeatId: string; todoRepeatId: string };

export async function loadRepeatOptions(
  service: RepeatApi,
  id: string,
  isNew = false,
) {
  // New todos already have client-generated IDs, but no server record to read.
  const [dictionary, existing] = await Promise.all([
    service.getRepeatDicEntrys(),
    isNew ? undefined : service.getRepeat(id),
  ]);
  const entries: Entry[] = dictionary.data.data;
  const saved: Saved[] = existing ? existing.data.data : [];
  if (
    String(dictionary.data.code) !== '200' ||
    (existing && String(existing.data.code) !== '200') ||
    !Array.isArray(entries) ||
    !entries.length ||
    !Array.isArray(saved)
  )
    throw Error('重复周期加载失败');
  return entries.map(({ id: repeatId, entryValue: title }) => {
    const match = saved.find(r => r.repeatId === repeatId);
    return {
      id: repeatId,
      repeatId,
      title,
      selected: !!match,
      todoRepeatId: match?.todoRepeatId ?? '',
    };
  });
}
