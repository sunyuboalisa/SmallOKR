import { loadRepeatOptions } from '../src/service/repeatOptions';
const response = (data: unknown) => ({ data: { code: 200, data } });
const service = {
  getRepeatDicEntrys: jest
    .fn()
    .mockResolvedValue(response([{ id: 'mon', entryValue: '星期一' }])),
  getRepeat: jest
    .fn()
    .mockResolvedValue(response([{ repeatId: 'mon', todoRepeatId: 'saved' }])),
};
test('new todo requests only the weekday dictionary', async () => {
  expect(await loadRepeatOptions(service, 'draft', true)).toMatchObject([
    { title: '星期一', selected: false },
  ]);
  expect(service.getRepeat).not.toHaveBeenCalled();
});
test('existing todo preserves the repeat association', async () => {
  expect(await loadRepeatOptions(service, 'existing')).toMatchObject([
    { selected: true, todoRepeatId: 'saved' },
  ]);
});
test('missing weekday options surface an error', async () => {
  service.getRepeatDicEntrys.mockResolvedValueOnce(response([]));
  await expect(loadRepeatOptions(service, 'draft', true)).rejects.toThrow();
});
