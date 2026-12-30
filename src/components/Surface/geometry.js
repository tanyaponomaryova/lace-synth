import { localPointer } from '../Desk/pointer.js';

export const thumbSize = 0.15;
export const clamp = (value) => Math.max(0, Math.min(1, value));

// Only the two edge cells need to compensate for the thumb radius.
function edge(count) {
  const cell = 1 / count;
  return Math.min(0.5, cell > thumbSize / 2 ? cell : thumbSize);
}

export function center(value, count) {
  const end = edge(count);
  const radius = thumbSize / 2;
  const distance = Math.min(value, 1 - value);
  if (distance >= end) return value;
  const offset = radius + (distance * (end - radius)) / end;
  return value < 0.5 ? offset : 1 - offset;
}

function fraction(position, count) {
  const end = edge(count);
  const radius = thumbSize / 2;
  const distance = Math.min(position, 1 - position);
  if (distance >= end) return position;
  const value = clamp(((distance - radius) * end) / (end - radius));
  return position < 0.5 ? value : 1 - value;
}

export function pointerPosition(event, rect, offset, columns = 8, rows = 8) {
  const { x, y } = localPointer(event, rect, offset);
  return {
    x: fraction(x, columns),
    y: fraction(1 - y, rows),
  };
}

export function axisValue({ min, max, step }, fraction) {
  const distance = clamp(fraction) * (max - min);
  const value =
    step > 0 && fraction < 1 ? Math.round(distance / step) * step : distance;
  return Number(Math.min(max, min + value).toPrecision(12));
}

export function blend(from, target, progress) {
  const weight = (1 - Math.cos(Math.PI * clamp(progress))) / 2;
  return {
    x: from.x + (target.x - from.x) * weight,
    y: from.y + (target.y - from.y) * weight,
  };
}
