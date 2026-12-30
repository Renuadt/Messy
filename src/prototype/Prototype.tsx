import { commitPlate, conflict } from '../domain/mentor.ts';
import type { Picked } from '../domain/mentor.ts';
import { defaultRatio } from './Measures.tsx';
import type { Serving } from './Measures.tsx';
import { outsideEntry } from '../domain/servings.ts';
import { useEffect, useRef, useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import { mealsOnDate, campusDate } from '../domain/schedule.ts';
import { archiveService, studentService } from '../domain/student-service.ts';
import { useCampusClock } from '../ui/useCampusClock.ts';
import { mergePersonalBackup, savePersonalBackup } from '../storage/backup.ts';
import { PersonalData } from './PersonalData.tsx';
import './student.css';
import { adminStorageKey } from '../storage/admin.ts';
import { nutritionTotals } from '../domain/nutrition.ts';
import { createDiningStore } from '../storage/dining.ts';
import type { Dining } from '../storage/dining.ts';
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
import '../ui/living.css';
import './nutrition.css';
import './mentor.css';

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
  menu: initialMenu,
  versions = [initialMenu],
  currentMenu,
  allDishes = initialMenu.dishes,
  showMenuInitially = false,
  choices,
  releasedAt,
}: {
  menu: Menu;
  versions?: Menu[];
  currentMenu?: (date: string) => Menu;
  allDishes?: Menu['dishes'];
  showMenuInitially?: boolean;
  choices?: MenuChoice;
  releasedAt?: string;
}) {
  const timestamp = useCampusClock('minute');
  const now = new Date(timestamp);
  const today = campusDate(now);
  const menu = currentMenu?.(today) ?? initialMenu;
  const savedMenu = { ...menu, dishes: allDishes };
  const rehearsal =
    import.meta.env.VITE_ARCHIVE_PREVIEW === '1' &&
    import.meta.env.VITE_PUBLIC_RELEASE !== '1' &&
    menu.status === 'historical-sample'
      ? archiveService(menu, now)
      : undefined;
  const service = rehearsal ?? studentService(menu, versions, now);
  const positions = useRef<Partial<Record<Screen, number>>>({});
  const [targetMenu, setTargetMenu] = useState<Menu>();
  const browsing = targetMenu ?? menu;
  const [screen, setScreen] = useState<Screen>(showMenuInitially ? 'menu' : 'today');
  const [returnScreen, setReturnScreen] = useState<Tab>('today');
  const [dish, setDish] = useState<Dish>();
  const [preferences, setPreferences] = useState(preferenceStore.load);
  const [data, setData] = useState(diningStore.load);
  const [failed, setFailed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [undoIds, setUndoIds] = useState<string[]>([]);
  const [menuChanged, setMenuChanged] = useState(false);
  const [selectedDate, setDate] = useState<string>();
  const [chosenDiaryDate, setDiaryDate] = useState<string>();
  const diaryDate = chosenDiaryDate ?? today;
  const [usual, setUsual] = useState(false);
  const [initialMeal, setInitialMeal] = useState<string>();
  const day = diningDay(menu, now);
  const date =
    selectedDate && selectedDate >= browsing.validFrom && selectedDate <= browsing.validThrough
      ? selectedDate
      : day.date;
  const clock = campusTime.format(now);
  const focus =
    service.current ??
    service.next?.slot ??
    (day.archive ? (day.slots.find((slot) => slot.meal.endsAt > clock) ?? day.slots[0]) : undefined);
  const focusMenu = focus === service.next?.slot ? (service.next?.menu ?? menu) : menu;
  const preferred = (slot: typeof focus) =>
    suggestions(
      slot
        ? [...new Set(slot.entries.map((entry) => entry.dishId))].map((id) =>
            dishFor(slot === focus ? focusMenu : menu, id, slot.meal.id),
          )
        : [],
      data.profile,
      preferences.favoriteIds,
      data.entries,
    );
  const picks = preferred(focus).slice(0, 3);
  const ratings: Record<string, number> = Object.create(null);
  for (const entry of data.entries.slice().sort((a, b) => a.date.localeCompare(b.date))) {
    if (entry.rating !== null) ratings[entry.dishId] = entry.rating;
  }
  const next = service.next;
  const upcomingFavorites = next
    ? [...new Set(next.slot.entries.map((entry) => entry.dishId))]
        .filter((id) => preferences.favoriteIds.includes(id))
        .map((id) => dishFor(next.menu, id, next.slot.meal.id))
        .filter((d) => !conflict(d, data.profile))
    : [];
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
    if (!feedback) return;
    const timer = window.setTimeout(
      () => {
        setFeedback('');
        setUndoIds([]);
      },
      undoIds.length ? 10000 : 3200,
    );
    return () => window.clearTimeout(timer);
  }, [feedback, undoIds]);

  useEffect(() => {
    function watchMenu(event: StorageEvent) {
      if (event.key !== adminStorageKey || !event.newValue) return;
      try {
        const previous = event.oldValue ? (JSON.parse(event.oldValue).snapshots?.length ?? 0) : 0;
        const current = JSON.parse(event.newValue).snapshots?.length ?? 0;
        if (current > previous) setMenuChanged(true);
      } catch {
        /* Ignore unrelated or unreadable local data. */
      }
    }
    window.addEventListener('storage', watchMenu);
    return () => window.removeEventListener('storage', watchMenu);
  }, []);

  useEffect(() => {
    function restore(event: PopStateEvent) {
      const next = event.state?.messyTab ?? 'today';
      if (![...tabs, 'profile', 'plate'].includes(next)) return;
      setDish(undefined);
      navigate(next, undefined, true);
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [screen]);
  function navigate(next: Screen, meal?: string, restoring = false) {
    if (!restoring && next !== screen && screen !== 'profile' && screen !== 'plate') {
      history.replaceState({ messyTab: screen }, '');
      history.pushState({ messyTab: next }, '');
    }
    if (
      !restoring &&
      (screen === 'profile' || screen === 'plate') &&
      next === returnScreen &&
      history.state?.messyTab === screen
    ) {
      history.back();
      return;
    }
    if (!restoring && (screen === 'profile' || screen === 'plate'))
      history.replaceState({ messyTab: next }, '');
    positions.current[screen] = window.scrollY;
    if (next !== 'plate' && next !== 'menu' && next !== 'profile') setTargetMenu(undefined);
    setScreen(next);
    setInitialMeal(meal);
    requestAnimationFrame(() => {
      const target = document.getElementById(next === 'menu' && meal ? 'meal-' + meal : 'content');
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      if (next === 'menu' && meal) target?.scrollIntoView({ block: 'start' });
      else window.scrollTo(0, next === screen ? 0 : (positions.current[next] ?? 0));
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
  const servings = data.servings ?? [];
  function remember(id: string, s?: Serving) {
    store({ ...data, servings: [...servings.filter((item) => item.id !== id), ...(s ? [s] : [])] });
  }
  function quick(item: Dish) {
    log([{ dish: item, portions: defaultRatio(item.id, item.estimate.servingGrams, servings) }], false);
  }
  function log(items: Picked[], openDiary = true) {
    const logDate = campusDate(new Date());
    const added = commitPlate(items, logDate, () => crypto.randomUUID());
    if (!added.length) return;
    store({ ...data, entries: [...data.entries, ...added] });
    setUndoIds(added.map(({ id }) => id));
    setFeedback(added.length === 1 ? added[0]!.name + ' logged for today' : 'Plate logged for today');
    if (openDiary) {
      setDish(undefined);
      setDiaryDate(logDate);
      navigate('planner');
    }
  }
  useEffect(() => {
    function back(event: KeyboardEvent) {
      if (event.key === 'Escape' && !dish && (screen === 'profile' || screen === 'plate'))
        navigate(returnScreen);
    }
    window.addEventListener('keydown', back);
    return () => window.removeEventListener('keydown', back);
  }, [screen, dish, returnScreen]);
  function openProfile() {
    setReturnScreen(activeTab);
    navigate('profile');
  }
  function openPlate(start: string, meal?: string, memory = false) {
    setUsual(memory);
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
      {menuChanged && (
        <div className="phase-card menu-update" role="status">
          <span>A new local menu version is available.</span>
          <button
            className="phase-button"
            onClick={() => {
              const url = new URL(location.href);
              url.searchParams.delete('menu');
              location.assign(url);
            }}
          >
            Reload menu
          </button>
        </div>
      )}
      {failed && <p role="alert">Storage unavailable. Changes last for this session.</p>}
      <div className={feedback ? 'log-toast' : 'visually-hidden'}>
        <span role="status">{feedback}</span>
        {undoIds.length > 0 && (
          <button
            onClick={() => {
              store({ ...data, entries: data.entries.filter(({ id }) => !undoIds.includes(id)) });
              setUndoIds([]);
              setFeedback('Meal logging undone');
            }}
          >
            Undo
          </button>
        )}
      </div>
      {screen === 'today' && (
        <Today
          dining={data}
          day={day}
          menu={menu}
          service={service}
          simulation={!!rehearsal}
          recent={data.entries
            .filter((entry) => entry.date === day.today)
            .slice(-3)
            .reverse()
            .map((entry) => entry.name)}
          openNext={() => {
            if (!service.next) return;
            setTargetMenu(service.next.menu);
            setDate(service.next.slot.date);
            navigate('menu', service.next.slot.meal.id);
          }}
          releasedAt={releasedAt}
          ratings={ratings}
          upcomingFavorites={upcomingFavorites}
          quickLog={quick}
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
            setTargetMenu(undefined);
            setDate(target ?? day.date);
            navigate('menu', meal);
          }}
          buildPlate={() => {
            setTargetMenu(focusMenu);
            openPlate(focus?.date ?? day.date, focus?.meal.id);
          }}
        />
      )}
      {screen === 'menu' && (
        <>
          {choices && (
            <label className="phase4 calendar-picker">
              Menu version
              <select
                value={browsing.id + '/' + browsing.version}
                onChange={(event) => choices.select(event.target.value)}
              >
                {choices.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <App
            menu={browsing}
            date={date}
            today={day.today}
            activeMeal={day.live?.meal.id}
            activeDate={day.live?.date}
            initialMeal={initialMeal}
            ratings={ratings}
            setDate={setDate}
            preferences={preferences}
            save={save}
            onFavorite={toggle}
            onDish={setDish}
            build={() => openPlate(date, initialMeal)}
            onLog={quick}
          />
        </>
      )}
      {screen === 'planner' && (
        <Planner
          repeat={() => {
            setTargetMenu(focusMenu);
            openPlate(focus?.date ?? day.date, focus?.meal.id, true);
          }}
          foods={data.foods ?? []}
          update={(foods) => store({ ...data, foods })}
          log={(food, portions) => {
            const entry = outsideEntry(food, diaryDate, portions, crypto.randomUUID());
            store({ ...data, entries: [...data.entries, entry] });
            setUndoIds([entry.id]);
            setFeedback(food.name + ' logged · ' + diaryDate);
          }}
          entries={data.entries}
          date={diaryDate}
          setDate={setDiaryDate}
          goals={data.profile?.goals}
          build={() => {
            setTargetMenu(focusMenu);
            openPlate(focus?.date ?? day.date, focus?.meal.id);
          }}
          save={(entry) => {
            store({ ...data, entries: data.entries.map((item) => (item.id === entry.id ? entry : item)) });
            setDiaryDate(entry.date);
          }}
          remove={(id) => store({ ...data, entries: data.entries.filter((item) => item.id !== id) })}
        />
      )}
      {screen === 'plate' && (
        <PlateBuilder
          key={browsing.id + date}
          data={data}
          favorites={preferences.favoriteIds}
          startUsual={usual}
          savePlans={(plates) => store({ ...data, plates })}
          servings={servings}
          remember={remember}
          menu={browsing}
          date={date}
          today={day.today}
          initialMeal={initialMeal}
          done={log}
          cancel={() => navigate(returnScreen)}
        />
      )}
      {screen === 'profile' && (
        <>
          <Profile
            servings={servings}
            dishes={allDishes}
            forget={(id) => remember(id)}
            erase={(all) => {
              if (!all) {
                store({ ...data, profile: null, onboardingSeen: true });
                navigate(returnScreen);
                return;
              }
              const cleared = { profile: null, entries: [], onboardingSeen: true };
              const prefs = { favoriteIds: [], notes: [] };
              try {
                savePersonalBackup(window.localStorage, {
                  format: 'messy-personal-v1',
                  preferences: prefs,
                  dining: cleared,
                });
                setData(cleared);
                setPreferences(prefs);
                setUndoIds([]);
                setFeedback('Personal data deleted');
                setFailed(false);
                navigate('today');
              } catch {
                setFailed(true);
              }
            }}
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
          <PersonalData
            current={{ format: 'messy-personal-v1', preferences, dining: data }}
            merge={(incoming) => {
              const combined = mergePersonalBackup(
                { format: 'messy-personal-v1', preferences, dining: data },
                incoming,
              );
              savePersonalBackup(window.localStorage, combined);
              setPreferences(combined.preferences);
              setData(combined.dining);
              setFailed(false);
            }}
          />
        </>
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
            <summary>Food and nutrition credits</summary>
            <p>
              USDA FoodData Central · Public Health England, CoFID 2021 © Crown copyright. Contains public
              sector information licensed under the{' '}
              <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">
                Open Government Licence v3.0
              </a>
              .
            </p>
            <ul>
              {foodCredits.map((credit) => (
                <li key={credit.sourceUrl}>
                  {credit.name} · <a href={credit.sourceUrl}>{credit.creator}</a> ·{' '}
                  <a href={credit.licenseUrl}>{credit.license}</a> · Resized and converted to WebP
                </li>
              ))}
            </ul>
          </details>
        </footer>
      )}
      {dish && (
        <Detail
          key={dish.id}
          today={today}
          servings={servings}
          remember={remember}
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
