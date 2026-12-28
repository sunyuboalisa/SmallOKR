import dayjs from 'dayjs';

// TodoVo returns clock times, while the editor also accepts full timestamps.
export function formatTodoTime(value?: string | null): string {
  if (!value) return '';
  if (/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value))
    return value.slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}[ T]/.test(value)) return '';
  const date = dayjs(value);
  return date.isValid() ? date.format('HH:mm') : '';
}
