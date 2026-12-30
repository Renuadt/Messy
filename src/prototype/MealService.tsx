import { useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import { addDays, campusDate } from '../domain/schedule.ts';
import type { ScheduledMeal } from '../domain/schedule.ts';
import { countdownLabel, dailyMenuText, mealCalendar } from '../domain/student-service.ts';
import { useCampusClock } from '../ui/useCampusClock.ts';
import { downloadFile } from '../ui/download.ts';
import { dateLabel, timeLabel } from './sample.ts';

import { departure } from '../domain/student-service.ts';
import type { Profile } from '../storage/dining.ts';

function ServiceTime({
  slot,
  closing,
  profile,
}: {
  slot: ScheduledMeal;
  closing: boolean;
  profile: Profile | null;
}) {
  const start = slot.startsAt.getTime();
  const end = slot.endsAt.getTime();
  const target = closing ? end : start;
  const now = useCampusClock('countdown', target);
  const by =
    profile?.walk === undefined ? undefined : departure(target, profile.walk, profile.buffer, closing);
  const departureDay = by === undefined ? '' : campusDate(new Date(by));
  const localDay = campusDate(new Date(now));
  const leave =
    by === undefined
      ? ''
      : by < now
        ? closing
          ? 'Too little time for your walk and buffer before closing.'
          : 'Too little time for your full walk and opening buffer.'
        : 'Leave ' +
          (departureDay === localDay
            ? ''
            : (departureDay === addDays(localDay, 1) ? 'tomorrow' : dateLabel(departureDay, true)) + ' ') +
          'by ' +
          new Date(by).toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            timeZone: 'Asia/Kolkata',
          }) +
          (closing ? ' to arrive before closing' : ' to arrive at opening');
  return (
    <>
      <div className="service-count" key={target}>
        <small>{closing ? 'Closes in' : 'Starts in'}</small>
        <strong role="timer" aria-live="off">
          {countdownLabel(target - now)}
        </strong>
      </div>
      {closing && (
        <progress
          aria-label="Meal service elapsed"
          max={end - start}
          value={Math.min(end - start, Math.max(0, now - start))}
        />
      )}
      {leave && <small className="departure">Walk estimate · {leave}</small>}
    </>
  );
}

export function MealService({
  current,
  next,
  today,
  simulation,
  profile,
  open,
}: {
  current?: ScheduledMeal;
  next?: { slot: ScheduledMeal; menu: Menu };
  today: string;
  simulation: boolean;
  profile: Profile | null;
  open: () => void;
}) {
  const [message, setMessage] = useState('');
  const nextDay = next?.slot.date;
  return (
    <section className="timing" aria-label="Meal service">
      {simulation && <div className="simulation">October schedule · Simulation</div>}
      {current && (
        <div className="timing-row serving">
          <div>
            <small>● {simulation ? 'Sample service' : 'Serving now'}</small>
            <h2>{current.meal.label}</h2>
            <span>Until {timeLabel(current.meal.endsAt)}</span>
          </div>
          <ServiceTime slot={current} closing profile={profile} />
        </div>
      )}
      {next && (
        <div className="timing-row" key={next.slot.startsAt.getTime()}>
          <div>
            <small>
              {nextDay === today
                ? 'Up next'
                : nextDay === addDays(today, 1)
                  ? 'Tomorrow'
                  : dateLabel(next.slot.date, true)}
            </small>
            <button className="next-link" onClick={open}>
              {next.slot.meal.label} ↗
            </button>
            <span>
              {timeLabel(next.slot.meal.startsAt)} – {timeLabel(next.slot.meal.endsAt)}
            </span>
          </div>
          <ServiceTime slot={next.slot} closing={false} profile={profile} />
          <details className="peek">
            <summary>{next.slot.entries.length} dishes on the menu</summary>
            <p>{next.slot.entries.map((entry) => next.menu.dishes[entry.dishId]?.name).join(' · ')}</p>
          </details>
          {!simulation && (
            <button
              className="remind"
              onClick={() => {
                try {
                  downloadFile(
                    'messy-' + next.slot.date + '-' + next.slot.meal.id + '.ics',
                    mealCalendar(next.menu, next.slot, new Date()),
                    'text/calendar;charset=utf-8',
                  );
                  setMessage('Open the downloaded file to add the reminder.');
                } catch {
                  setMessage('Check the updated meal time.');
                }
              }}
            >
              Add to calendar
            </button>
          )}
        </div>
      )}
      {!next && <p>{current ? 'No later service listed.' : 'No upcoming service listed.'}</p>}
      {message && <small role="status">{message}</small>}
    </section>
  );
}

export function ShareMenu({ menu, date }: { menu: Menu; date: string }) {
  const [fallback, setFallback] = useState(false);
  const [message, setMessage] = useState('');
  const text = dailyMenuText(menu, date);
  async function share() {
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare({ text }))) {
        await navigator.share({ title: 'Messy daily menu', text });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setMessage('Menu copied.');
      } else setFallback(true);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFallback(true);
    }
  }
  return (
    <>
      <button className="phase-button" onClick={() => void share()}>
        Share menu
      </button>
      {fallback && (
        <label className="share-text">
          Copy daily menu
          <textarea readOnly value={text} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
      {message && <small role="status">{message}</small>}
    </>
  );
}
