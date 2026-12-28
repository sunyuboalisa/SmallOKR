import { createMobileStages } from '../src/service/mobileStages';

const empty = { data: { code: 200, data: [] } };
afterEach(() => jest.restoreAllMocks());

test('mobile prefetch shares pending reads, caches empty results only briefly and isolates spaces', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(1234);
  const stages = createMobileStages();
  const api = { getResults: jest.fn().mockResolvedValue(empty) };
  stages.prefetch(api, 'one');
  await stages.load(api, 'one');
  expect(stages.peek('one')).toEqual([]);
  expect(createMobileStages().peek('one')).toBeUndefined();
  await stages.load(api, 'one');
  expect(api.getResults).toHaveBeenCalledTimes(1);
  clock.mockReturnValue(31234);
  expect(stages.peek('one')).toBeUndefined();
  await stages.load(api, 'one');
  expect(api.getResults).toHaveBeenCalledTimes(2);
});

test('invalidated requests cannot repopulate a saved target and failed reads are retried', async () => {
  const stages = createMobileStages();
  const api = {
    getResults: jest
      .fn()
      .mockResolvedValueOnce(empty)
      .mockResolvedValueOnce({ data: { code: 403 } })
      .mockResolvedValueOnce(empty),
  };
  const pending = stages.load(api, 'one');
  stages.invalidate('one');
  await pending;
  expect(stages.peek('one')).toBeUndefined();
  await expect(stages.load(api, 'one')).rejects.toThrow();
  await expect(stages.load(api, 'one')).resolves.toEqual([]);
});
