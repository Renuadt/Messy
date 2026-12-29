import { useRef, useState } from 'react';
import type { ScheduledMeal } from '../domain/schedule.ts';
import type { Profile } from '../storage/dining.ts';
import { Flourish, Food, Icon } from './Art.tsx';
import { dateLabel, mealName, timeLabel } from './sample.ts';
import type { Dish, diningDay, suggestions } from './sample.ts';
import { Progress } from './Progress.tsx';
import type { nutritionTotals } from '../domain/nutrition.ts';

interface Props {
  day: ReturnType<typeof diningDay>;
  focus?: ScheduledMeal;
  featured: ReturnType<typeof suggestions>;
  slotImages: Record<string, Dish | undefined>;
  totals: ReturnType<typeof nutritionTotals>;
  profile: Profile | null;
  onboarding: boolean;
  skip: () => void;
  showProfile: () => void;
  showDish: (dish: Dish) => void;
  showMenu: (meal?: string, date?: string) => void;
  showDiary: () => void;
  buildPlate: () => void;
}

export function Today({
  day,
  focus,
  featured,
  slotImages,
  totals,
  profile,
  onboarding,
  skip,
  showProfile,
  showDish,
  showMenu,
  showDiary,
  buildPlate,
}: Props) {
  const [slide, setSlide] = useState(0);
  const touch = useRef({ x: 0, y: 0 });
  const position = slide % Math.max(1, featured.length);
  const current = featured[position];

  function move(direction: number) {
    setSlide((index) => (index + direction + featured.length) % featured.length);
  }
  return (
    <main className="today-screen phase4" id="content" tabIndex={-1}>
      <div className="today-meta">
        <span>{day.archive ? 'Archive · ' + dateLabel(day.date, true) : dateLabel(day.today, true)}</span>
        {day.archive && <span>No live menu for today</span>}
      </div>
      {current && focus ? (
        <section
          className={'hero personal-hero ' + current.dish.color}
          aria-label="Menu suggestions"
          onTouchStart={(event) => {
            const finger = event.touches[0];
            if (finger) touch.current = { x: finger.clientX, y: finger.clientY };
          }}
          onTouchEnd={(event) => {
            const finger = event.changedTouches[0];
            if (!finger || featured.length < 2) return;
            const dx = finger.clientX - touch.current.x;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(finger.clientY - touch.current.y))
              move(dx < 0 ? 1 : -1);
          }}
        >
          <div className="service">
            <span>{day.archive ? 'Sample menu' : day.live ? 'Serving now' : 'Up next'}</span>
            {focus.meal.label} · {timeLabel(focus.meal.startsAt)}
          </div>
          <div className="hero-title" aria-live="polite">
            <h1 key={current.dish.id}>{current.dish.name}</h1>
          </div>
          <p className="dish-reason">{current.reason}</p>
          <button className="primary view" onClick={() => showDish(current.dish)}>
            View dish <Icon name="up" size={19} />
          </button>
          <div className="hero-art">
            <Flourish />
            <button
              key={current.dish.id}
              onClick={() => showDish(current.dish)}
              aria-label={'Explore ' + current.dish.name}
            >
              <Food dish={current.dish} priority />
            </button>
          </div>
          {featured.length > 1 && (
            <div className="carousel-nav">
              <button aria-label="Previous dish" onClick={() => move(-1)}>
                <Icon name="previous" />
              </button>
              <div className="dots">
                {featured.map(({ dish }, index) => (
                  <button
                    key={dish.id}
                    aria-label={'Show ' + dish.name}
                    aria-current={index === position}
                    onClick={() => setSlide(index)}
                  />
                ))}
              </div>
              <button aria-label="Next dish" onClick={() => move(1)}>
                <Icon name="next" />
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="phase-card today-empty">
          <h1>{profile ? 'Explore the menu' : 'See what’s on'}</h1>
          <p>
            {profile
              ? 'No dishes match your preferences for this meal.'
              : 'No dishes are listed for this service.'}
          </p>
          <button className="primary" onClick={() => showMenu()}>
            Browse menu <Icon name="arrow" />
          </button>
        </section>
      )}
      {profile?.avoid && (
        <p className="restriction-note">
          Avoid-list matches use dish names. Ask dining staff about ingredients and cross-contact.
        </p>
      )}
      <div className="today-actions">
        <button className="primary" onClick={buildPlate}>
          <Icon name="plus" /> Build my plate
        </button>
        <button className="phase-button" onClick={() => showMenu()}>
          Full menu <Icon name="arrow" />
        </button>
      </div>
      {onboarding && (
        <div className="onboarding-card">
          <div>
            <strong>Make it yours</strong>
            <small>Add foods you like or need to avoid.</small>
          </div>
          <button className="phase-button" onClick={showProfile}>
            Set preferences
          </button>
          <button className="round" aria-label="Skip onboarding" onClick={skip}>
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      <div className="today-bottom">
        <section className="schedule">
          <div className="heading">
            <h2>{day.archive ? 'Sample meal times' : 'Today’s menu'}</h2>
          </div>
          <div className="meals">
            {day.slots.map(({ meal }) => {
              const dish = slotImages[meal.id];
              return (
                <button
                  key={meal.id}
                  className={'meal-tile ' + (dish?.color ?? 'peach')}
                  onClick={() => showMenu(meal.id, day.date)}
                >
                  <b>{mealName(meal.id)}</b>
                  <span>{timeLabel(meal.startsAt)}</span>
                  {meal.id === day.live?.meal.id && <em>Serving</em>}
                  {meal.id === day.next?.meal.id && day.next.date === day.date && <em>Up next</em>}
                  {dish && <Food dish={dish} thumbnail />}
                </button>
              );
            })}
          </div>
        </section>
        <Progress {...totals} goals={profile?.goals} open={showDiary} />
      </div>
    </main>
  );
}
