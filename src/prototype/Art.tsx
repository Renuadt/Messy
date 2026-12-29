import { useState } from 'react';
import { resolveFoodImage } from './food-catalog.ts';

const paths = {
  today: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  menu: 'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-4 2-5 7-5 11h5',
  planner:
    'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
  saved: 'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z',
  pin: 'M12 22S4 15 4 10a8 8 0 1 1 16 0c0 5-8 12-8 12Zm3-12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M5 19 19 5M6 5h13v13',
  back: 'M20 12H4m7-7-7 7 7 7',
  previous: 'm14 6-6 6 6 6',
  next: 'm10 6 6 6-6 6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  tick: 'm4 12 5 5L20 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  close: 'M6 6l12 12M6 18 18 6',
  fire: 'M12 2c1 6-4 6-3 11-2-1-3-3-3-4-6 10 5 16 11 11 6-5 1-14-5-18Z',
};

export function Icon({
  name,
  size = 21,
  filled,
}: {
  name: keyof typeof paths;
  size?: number;
  filled?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function Mark() {
  return (
    <span className="brand">
      <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
        <path fill="currentColor" d="M2 21Q22 18 42 21C41 33 34 40 22 40S3 34 2 21Z" />
        <path
          stroke="currentColor"
          strokeWidth="3.6"
          fill="none"
          strokeLinecap="round"
          d="M11 15 6 10m14 3-1-9m10 10 5-8m1 11 6-2"
        />
        <path stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" d="M13 26q8 13 18 0" />
      </svg>
      messy
    </span>
  );
}

export function Food({
  dish,
  priority = false,
  thumbnail = false,
}: {
  dish: { name: string; imageKey?: string };
  priority?: boolean;
  thumbnail?: boolean;
}) {
  const match = resolveFoodImage(dish.imageKey ?? dish.name);
  const [failed, setFailed] = useState<string>();
  const file = thumbnail ? (match?.asset.thumbnail ?? match?.asset.file) : match?.asset.file;
  if (!file || failed === file) {
    return (
      <span className="food food-placeholder" role="img" aria-label="No dish photo">
        <Icon name="menu" size={18} />
      </span>
    );
  }
  const genericLabel = match?.category ? 'Category photo: ' + match.category : undefined;
  return (
    <img
      className="food"
      alt={genericLabel ?? ''}
      title={genericLabel}
      draggable="false"
      width={thumbnail ? 160 : 480}
      height={thumbnail ? 160 : 480}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      onError={() => setFailed(file)}
      src={import.meta.env.BASE_URL + 'food/' + file}
    />
  );
}

export function Flourish() {
  return (
    <svg
      className="flourish"
      viewBox="0 0 400 400"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m43 87-24-12m35 1L36 49m30 20-2-24M343 302l22 14m-33-2 12 24m8-51 25 2" />
      <path d="M335 30q-2 24-19 27 18 2 21 24 3-21 19-24-19-4-21-27ZM66 319q-2 18-16 21 15 2 17 19 2-16 15-20-14-1-16-20Z" />
    </svg>
  );
}
