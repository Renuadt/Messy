import { useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import { addDays } from '../domain/schedule.ts';
import type { ScheduledMeal } from '../domain/schedule.ts';
import { countdownLabel, dailyMenuText, mealCalendar } from '../domain/student-service.ts';
import { useCampusClock } from '../ui/useCampusClock.ts';
import { downloadFile } from '../ui/download.ts';
import { dateLabel, timeLabel } from './sample.ts';

function Countdown({ slot, closing }: { slot: ScheduledMeal; closing?: boolean }) {
  const start = slot.startsAt.getTime();
  const end = slot.endsAt.getTime();
  const target = closing ? end : start;
  const now = useCampusClock('countdown', target);
  const elapsed = Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100));
  return (
    <div className="service-count">
      <small>{closing ? 'Closes in' : 'Starts in'}</small>
      <strong>{countdownLabel(target - now)}</strong>
      {closing && <progress aria-label="Meal service elapsed" max={100} value={elapsed} />}
    </div>
  );
}

export function MealService({
  current,
  next,
  today,
}: {
  current?: ScheduledMeal;
  next?: { slot: ScheduledMeal; menu: Menu };
  today: string;
}) {
  const [calendarFeedback, setCalendarFeedback] = useState('');
  return (
    <section className="meal-service" aria-label="Meal service">
      {current && (
        <div className="service-line">
          <div>
            <small className="serving-label">● Serving now</small>
            <strong>{current.meal.label}</strong>
          </div>
          <Countdown slot={current} closing />
        </div>
      )}
      {next && (
        <div className="service-line next-service">
          <div>
            <small>
              {next.slot.date === today
                ? 'Up next'
                : next.slot.date === addDays(today, 1)
                  ? 'Tomorrow'
                  : dateLabel(next.slot.date, true)}
            </small>
            <strong>
              {next.slot.meal.label} · {timeLabel(next.slot.meal.startsAt)}
            </strong>
            <button
              className="calendar-action"
              onClick={() => {
                try {
                  downloadFile(
                    'messy-' + next.slot.date + '-' + next.slot.meal.id + '.ics',
                    mealCalendar(next.menu, next.slot, new Date()),
                    'text/calendar;charset=utf-8',
                  );
                  setCalendarFeedback('Open the downloaded file to add the reminder in your calendar.');
                } catch {
                  setCalendarFeedback('That meal has already started. Choose the next one.');
                }
              }}
            >
              Add to calendar
            </button>
          </div>
          <Countdown slot={next.slot} />
        </div>
      )}
      {!current && !next && <p>No meal service listed.</p>}
      {calendarFeedback && (
        <small className="calendar-feedback" role="status">
          {calendarFeedback}
        </small>
      )}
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
