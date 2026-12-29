import { useEffect, useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import { mealsOnDate, campusDate } from '../domain/schedule.ts';
import { nutritionTotals } from '../domain/nutrition.ts';
import { createDiningStore } from '../storage/dining.ts';
import type { Dining, DiaryEntry } from '../storage/dining.ts';
import { createPreferencesStore } from '../storage/preferences.ts';
import type { Preferences } from '../storage/preferences.ts';
import { App } from '../ui/App.tsx';
import { UpdateNotice } from '../ui/UpdateNotice.tsx';
import { foodCredits, resolveFoodImage } from './food-catalog.ts';
import { Food, Icon, Mark } from './Art.tsx';
import { diningDay, dishFor, suggestions } from './sample.ts';
import type { Dish } from './sample.ts';
import { Detail } from './Detail.tsx';
import { Planner } from './Planner.tsx';
import { PlateBuilder } from './PlateBuilder.tsx';
import { Profile } from './Profile.tsx';
import { Today } from './Today.tsx';
import './prototype.css';
import './personal.css';

const tabs = ['today', 'menu', 'planner', 'saved'] as const;
type Tab = (typeof tabs)[number];
type Screen = Tab | 'profile' | 'plate';
const preferenceStore = createPreferencesStore(() => window.localStorage);
const diningStore = createDiningStore(() => window.localStorage);
const campusTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface MenuChoice {
  current: string;
  options: { value: string; label: string }[];
  select: (id: string) => void;
}

export function Prototype({
  menu,
  allDishes = menu.dishes,
  showMenuInitially = false,
  choices,
}: {
  menu: Menu;
  allDishes?: Menu['dishes'];
  showMenuInitially?: boolean;
  choices?: MenuChoice;
}) {
  const savedMenu = { ...menu, dishes: allDishes };
  const [now, setNow] = useState(() => new Date());
  const [screen, setScreen] = useState<Screen>(showMenuInitially ? 'menu' : 'today');
  const [returnScreen, setReturnScreen] = useState<Tab>('today');
  const [dish, setDish] = useState<Dish>();
  const [preferences, setPreferences] = useState(preferenceStore.load);
  const [data, setData] = useState(diningStore.load);
  const [failed, setFailed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [date, setDate] = useState(() => diningDay(menu, now).date);
  const [diaryDate, setDiaryDate] = useState(() => campusDate(now));
  const [initialMeal, setInitialMeal] = useState<string>();
  const day = diningDay(menu, now);
  const clock = campusTime.format(now);
  const focus =
    day.live ??
    day.next ??
    (day.archive
      ? (day.slots.find(({ meal }) => meal.startsAt <= clock && clock < meal.endsAt) ??
        day.slots.find(({ meal }) => meal.startsAt > clock) ??
        day.slots[0])
      : undefined);
  const preferred = (slot: typeof focus) =>
    suggestions(
      slot
        ? [...new Set(slot.entries.map((entry) => entry.dishId))].map((id) => dishFor(menu, id, slot.meal.id))
        : [],
      data.profile,
      preferences.favoriteIds,
      data.entries,
    );
  const picks = preferred(focus).slice(0, 3);
  const slotImages = Object.fromEntries(
    day.slots.map((slot) => [
      slot.meal.id,
      preferred(slot).find(({ dish }) => resolveFoodImage(dish.imageKey ?? dish.name))?.dish ??
        slot.entries
          .map((entry) => dishFor(menu, entry.dishId, slot.meal.id))
          .find((dish) => resolveFoodImage(dish.imageKey ?? dish.name)),
    ]),
  );
  const totals = nutritionTotals(data.entries.filter((entry) => entry.date === day.today));
  const activeTab = screen === 'profile' || screen === 'plate' ? returnScreen : screen;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(''), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function navigate(next: Screen, meal?: string) {
    setScreen(next);
    setInitialMeal(meal);
    requestAnimationFrame(() => {
      const target = document.getElementById(next === 'menu' && meal ? 'meal-' + meal : 'content');
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      if (next === 'menu' && meal) target?.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, 0);
    });
  }
  function save(next: Preferences) {
    setPreferences(next);
    setFailed(!preferenceStore.save(next));
  }
  function store(next: Dining) {
    setData(next);
    setFailed(!diningStore.save(next));
  }
  function toggle(id: string) {
    const ids = preferences.favoriteIds;
    save({
      ...preferences,
      favoriteIds: ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    });
  }
  function log(items: { dish: Dish; portions: number }[], openDiary = true) {
    const logDate = campusDate(new Date());
    const added: DiaryEntry[] = items.map(({ dish: item, portions }) => ({
      id: crypto.randomUUID(),
      dishId: item.id,
      name: item.name,
      date: logDate,
      meal: item.meal,
      estimate: item.estimate,
      portions,
      note: '',
      rating: null,
    }));
    store({ ...data, entries: [...data.entries, ...added] });
    setFeedback(added.length === 1 ? added[0]!.name + ' logged for today' : 'Plate logged for today');
    if (openDiary) {
      setDish(undefined);
      setDiaryDate(logDate);
      navigate('planner');
    }
  }
  function openProfile() {
    setReturnScreen(activeTab);
    navigate('profile');
  }
  function openPlate(start: string, meal?: string) {
    setDate(start);
    setReturnScreen(activeTab);
    navigate('plate', meal);
  }

  return (
    <div className="prototype">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="mast">
        <button aria-label="Messy home" onClick={() => navigate('today')}>
          <Mark />
        </button>
        <nav className="dock" aria-label="Main">
          <span
            className="selection"
            style={{ transform: 'translateX(' + tabs.indexOf(activeTab) * 100 + '%)' }}
          />
          {tabs.map((tab) => (
            <button
              key={tab}
              aria-current={activeTab === tab ? 'page' : undefined}
              onClick={() => navigate(tab)}
            >
              <Icon name={tab} />
              {tab === 'planner' ? 'Diary' : tab}
            </button>
          ))}
        </nav>
        <div className="header-tools">
          <button className="profile-link" onClick={openProfile} aria-label="Open profile">
            <Icon name="pin" size={19} />
            <span>
              {menu.campus.id === 'srm-university-ap' ? 'SRM AP' : menu.campus.name}
              <small>Profile · {clock} IST</small>
            </span>
          </button>
          <UpdateNotice />
        </div>
      </header>
      {failed && <p role="alert">Storage unavailable. Changes last for this session.</p>}
      <p className={feedback ? 'log-toast' : 'visually-hidden'} role="status">
        {feedback}
      </p>
      {screen === 'today' && (
        <Today
          day={day}
          focus={focus}
          featured={picks}
          slotImages={slotImages}
          totals={totals}
          profile={data.profile}
          onboarding={!data.onboardingSeen}
          skip={() => store({ ...data, onboardingSeen: true })}
          showProfile={openProfile}
          showDish={setDish}
          showDiary={() => {
            setDiaryDate(day.today);
            navigate('planner');
          }}
          showMenu={(meal, target) => {
            setDate(target ?? day.date);
            navigate('menu', meal);
          }}
          buildPlate={() => openPlate(focus?.date ?? day.date, focus?.meal.id)}
        />
      )}
      {screen === 'menu' && (
        <>
          {choices && (
            <label className="phase4 calendar-picker">
              Menu version
              <select value={choices.current} onChange={(event) => choices.select(event.target.value)}>
                {choices.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <App
            menu={menu}
            date={date}
            today={day.today}
            activeMeal={day.live?.meal.id}
            activeDate={day.live?.date}
            initialMeal={initialMeal}
            setDate={setDate}
            preferences={preferences}
            save={save}
            onFavorite={toggle}
            onDish={setDish}
            build={() => openPlate(date, initialMeal)}
            onLog={(item) => log([{ dish: item, portions: 1 }], false)}
          />
        </>
      )}
      {screen === 'planner' && (
        <Planner
          entries={data.entries}
          date={diaryDate}
          setDate={setDiaryDate}
          goals={data.profile?.goals}
          build={() => openPlate(day.date, focus?.meal.id)}
          save={(entry) => {
            store({ ...data, entries: data.entries.map((item) => (item.id === entry.id ? entry : item)) });
            setDiaryDate(entry.date);
          }}
          remove={(id) => store({ ...data, entries: data.entries.filter((item) => item.id !== id) })}
        />
      )}
      {screen === 'plate' && (
        <PlateBuilder
          menu={menu}
          date={date}
          today={day.today}
          initialMeal={initialMeal}
          done={log}
          cancel={() => navigate(returnScreen)}
        />
      )}
      {screen === 'profile' && (
        <Profile
          initial={data.profile}
          save={(profile) => {
            store({ ...data, profile, onboardingSeen: true });
            navigate(returnScreen);
          }}
          leave={() => {
            store({ ...data, onboardingSeen: true });
            navigate(returnScreen);
          }}
        />
      )}
      {screen === 'saved' && (
        <main className="saved-screen phase4" id="content" tabIndex={-1}>
          <h1>Saved dishes</h1>
          {preferences.favoriteIds.length === 0 && (
            <div className="empty">
              <Icon name="saved" size={38} />
              <h2>No saved dishes yet</h2>
              <button className="primary" onClick={() => navigate('menu')}>
                Explore menu <Icon name="arrow" />
              </button>
            </div>
          )}
          {preferences.favoriteIds
            .filter((id) => Object.hasOwn(allDishes, id))
            .map((id) => {
              const service = mealsOnDate(menu, date).find((slot) =>
                slot.entries.some((entry) => entry.dishId === id),
              );
              const item = dishFor(
                Object.hasOwn(menu.dishes, id) ? menu : savedMenu,
                id,
                service?.meal.id ?? 'meal',
              );
              return (
                <div className="plan-row" key={id}>
                  <button onClick={() => setDish(item)}>
                    <Food dish={item} thumbnail />
                    <b>{item.name}</b>
                  </button>
                  <button className="round" aria-label={'Unsave ' + item.name} onClick={() => toggle(id)}>
                    <Icon name="saved" filled />
                  </button>
                </div>
              );
            })}
        </main>
      )}
      {foodCredits.length > 0 && (
        <footer className="food-credits">
          <details>
            <summary>Food photo credits</summary>
            <ul>
              {foodCredits.map((credit) => (
                <li key={credit.sourceUrl}>
                  {credit.name} · <a href={credit.sourceUrl}>{credit.creator}</a> ·{' '}
                  <a href={credit.licenseUrl}>{credit.license}</a>
                </li>
              ))}
            </ul>
          </details>
        </footer>
      )}
      {dish && (
        <Detail
          dish={dish}
          favorite={preferences.favoriteIds.includes(dish.id)}
          close={() => setDish(undefined)}
          toggle={() => toggle(dish.id)}
          log={(portions) => log([{ dish, portions }])}
        />
      )}
    </div>
  );
}
