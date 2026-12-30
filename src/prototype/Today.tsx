import { contribution, startingPortion, sourceKind } from '../domain/mentor.ts';
import type { Dining } from '../storage/dining.ts';
import { resolveFoodImage } from './food-catalog.ts';
import { MenuNotice } from '../ui/MenuNotice.tsx';
import { useEffect, useRef, useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import type { studentService } from '../domain/student-service.ts';
import { MealService, ShareMenu } from './MealService.tsx';
import { campusDate, type ScheduledMeal } from '../domain/schedule.ts';
import type { Profile } from '../storage/dining.ts';
import { Flourish, Food, Icon } from './Art.tsx';
import { dateLabel, mealName, timeLabel } from './sample.ts';
import type { Dish, diningDay, suggestions } from './sample.ts';
import { Progress } from './Progress.tsx';
import type { nutritionTotals } from '../domain/nutrition.ts';

interface Props {
  dining: Dining;
  day: ReturnType<typeof diningDay>;
  menu: Menu;
  releasedAt?: string;
  simulation: boolean;
  recent: string[];
  openNext: () => void;
  service: ReturnType<typeof studentService>;
  ratings: Record<string, number>;
  upcomingFavorites: Dish[];
  quickLog: (dish: Dish) => void;
  focus?: ScheduledMeal;
  featured: ReturnType<typeof suggestions<Dish>>;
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
  dining,
  day,
  menu,
  releasedAt,
  simulation,
  recent,
  openNext,
  service,
  ratings,
  upcomingFavorites,
  quickLog,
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
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', timeZone: 'Asia/Kolkata', hourCycle: 'h23' }).format(
      new Date(),
    ),
  );
  const [offlineReady, setOfflineReady] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    let mounted = true;
    void navigator.serviceWorker.ready.then(() => {
      if (mounted) setOfflineReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);
  const [slide, setSlide] = useState(0);
  const touch = useRef({ x: 0, y: 0 });
  const position = slide % Math.max(1, featured.length);
  const current = featured[position];
  const category = current && resolveFoodImage(current.dish.imageKey ?? current.dish.name)?.category;

  function move(direction: number) {
    setSlide((index) => (index + direction + featured.length) % featured.length);
  }
  return (
    <main className="today-screen phase4" id="content" tabIndex={-1}>
      <div className="welcome">
        Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}
        {profile?.name && ', ' + profile.name}
        <span>.</span>
      </div>
      <div className="today-meta">
        <span>
          {day.archive
            ? 'Archive · ' + dateLabel(day.date, true) + ' ' + day.date.slice(0, 4)
            : dateLabel(day.today, true)}
        </span>
        {day.archive || !service.active ? (
          <span>
            {simulation
              ? offlineReady
                ? 'Available offline'
                : 'Preparing offline menu…'
              : 'No live service for this menu'}
          </span>
        ) : (
          <span title={menu.validFrom + ' to ' + menu.validThrough}>
            {releasedAt ? 'Approved menu' : 'Local menu'} v{menu.version} · Through{' '}
            {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
              new Date(menu.validThrough + 'T00:00:00Z'),
            )}
          </span>
        )}
      </div>
      {releasedAt && !day.archive && (
        <p className="menu-freshness">Published {dateLabel(campusDate(new Date(releasedAt)), true)}</p>
      )}
      <MenuNotice menu={menu} date={day.today} />
      {service.active && (
        <MealService
          {...service}
          today={simulation && 'sample' in service ? String(service.sample) : day.today}
          simulation={simulation}
          profile={profile}
          open={openNext}
        />
      )}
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
            <span>{day.archive ? 'Sample menu' : service.current ? 'On the menu' : 'Coming up'}</span>
            {focus.meal.label} · {timeLabel(focus.meal.startsAt)}
          </div>
          <div className="hero-title" aria-live="polite">
            <h1 className={current.dish.name.length > 23 ? 'long-title' : undefined} key={current.dish.id}>
              {current.dish.name}
            </h1>
          </div>
          <p className="dish-reason">
            {category ? category + ' category photo' : current.reason}
            {current.dish.estimate.values.kcal !== null &&
              ' · ~' +
                Math.round(current.dish.estimate.values.kcal) +
                ' kcal / ' +
                current.dish.estimate.servingGrams +
                ' g'}
            {ratings[current.dish.id] && ' · You rated ' + ratings[current.dish.id] + '/5'}
          </p>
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

      {upcomingFavorites.length > 0 && (
        <section className="phase-card upcoming-favorites">
          <h2>Saved dishes coming up</h2>
          <p>
            {service.next?.slot.meal.label} · {service.next && dateLabel(service.next.slot.date, true)}
          </p>
          <ul>
            {upcomingFavorites.map((item) => (
              <li key={item.id}>
                <button className="phase-button" onClick={() => showDish(item)}>
                  {item.name}
                  {ratings[item.id] && ' · ' + ratings[item.id] + '/5'}
                </button>
              </li>
            ))}
          </ul>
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
        {current && focus && day.live && service.current && (
          <button className="phase-button" onClick={() => quickLog(current.dish)}>
            Log {current.dish.name}
          </button>
        )}
        <ShareMenu menu={menu} date={day.date} />
      </div>
      {focus && featured.length > 0 && (
        <details className="mentor-note" open={!!profile?.name}>
          <summary>
            <strong>{focus.meal.label} picks</strong>
            <span>Why these dishes?</span>
          </summary>
          {featured.map(({ dish, reason }) => (
            <button key={dish.id} onClick={() => showDish(dish)}>
              <Food dish={dish} thumbnail />
              <span>
                <strong>{dish.name}</strong>
                <small>
                  {reason} {contribution(dish, dining, startingPortion(dish, dining), day.today)}
                </small>
                {dish.estimate.confidence !== 'unknown' && (
                  <small>{sourceKind(dish.originalName, dish.estimate)}</small>
                )}
              </span>
              <Icon name="up" size={16} />
            </button>
          ))}
        </details>
      )}
      {recent.length > 0 && (
        <button className="recent-log" onClick={showDiary}>
          <strong>Logged today ↗</strong>
          <span>{recent.join(' · ')}</span>
        </button>
      )}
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
        <Progress date={day.today} {...totals} goals={profile?.goals} open={showDiary} />
      </div>
    </main>
  );
}
