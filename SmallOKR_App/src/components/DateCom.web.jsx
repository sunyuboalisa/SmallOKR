import React from 'react';
import dayjs from 'dayjs';

export function DateCom({ date, onConfirm }) {
  return (
    <input
      aria-label="选择时间"
      type="time"
      value={dayjs(date).format('HH:mm')}
      onChange={event => {
        if (!event.target.value) return;
        const [hours, minutes] = event.target.value.split(':').map(Number);
        const selected = new Date(date);
        selected.setHours(hours, minutes, 0, 0);
        onConfirm(selected);
      }}
    />
  );
}
