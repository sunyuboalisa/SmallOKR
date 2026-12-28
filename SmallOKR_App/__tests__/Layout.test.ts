import { layoutFor } from '../src/hooks/useLayout';

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));

test('a split browser keeps navigation visible while native phones use tabs', () => {
  expect(layoutFor(705, true)).toMatchObject({
    sidebar: true,
    rail: true,
    columns: 1,
  });
  expect(layoutFor(705, false)).toMatchObject({
    sidebar: false,
    rail: false,
    columns: 1,
  });
  expect(layoutFor(390, true).sidebar).toBe(false);
});

test('the grid uses remaining space after reserving the navigation width', () => {
  expect(layoutFor(960, true)).toMatchObject({
    sidebar: true,
    rail: false,
    columns: 2,
  });
  expect(layoutFor(1280, true).columns).toBe(2);
  expect(layoutFor(1440, true).columns).toBe(3);
});

test('native bottom tabs replace the list header with a floating add action', () => {
  expect(layoutFor(390, false).floatingAdd).toBe(true);
  expect(layoutFor(1024, false).floatingAdd).toBe(false);
  expect(layoutFor(705, true).floatingAdd).toBe(false);
});

test('Desktop keeps sidebar navigation and uses the remaining width for goals', () => {
  expect(layoutFor(680, true)).toMatchObject({
    sidebar: true,
    rail: true,
    sidebarWidth: 64,
    columns: 1,
    floatingAdd: false,
  });
  expect(layoutFor(900, true)).toMatchObject({
    sidebar: true,
    rail: false,
    sidebarWidth: 188,
    columns: 2,
  });
});

test('browser tabs, rail and sidebar adapt at the same widths in desktop shells', () => {
  expect(layoutFor(599, true)).toMatchObject({
    sidebar: false,
    floatingAdd: true,
  });
  expect(layoutFor(600, true)).toMatchObject({ sidebar: true, rail: true });
  expect(layoutFor(879, true).rail).toBe(true);
  expect(layoutFor(880, true)).toMatchObject({ rail: false, columns: 2 });
  expect(layoutFor(949, true)).toMatchObject({ sidebarWidth: 188, columns: 2 });
});
