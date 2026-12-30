const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      colorScheme: 'dark',
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    const failures = [];
    p.on('pageerror', (e) => failures.push(String(e)));
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });
    p.on('console', (e) => {
      if (e.type() === 'error') failures.push(e.text());
    });
    p.setDefaultTimeout(4500);
    const btn = (name) => p.getByRole('button', { name, exact: true }).first(),
      click = async (name) => btn(name).click(),
      snap = async (name) => {
        await p.waitForTimeout(270);
        if (process.env.ART) await p.screenshot({ path: process.env.ART + '/09-' + name + '.png' });
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
      };
    const fill = (key, val) => p.locator('.outside [name=' + key + ']').fill(val);
    await p.clock.install({ time: new Date('2027-01-04T08:12:00+05:30') });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/');
    await p.getByText('Available offline').waitFor();
    await snap('home');
    await p.locator('.view').first().focus();
    await p.keyboard.press('Enter');
    await p.locator('.detail').waitFor();
    await snap('unknown');
    await p.keyboard.press('Escape');
    await p.locator('.dock button').nth(2).click();
    await click('+ Add food');
    await fill('name', 'Oat bar');
    await fill('weight', '40');
    await fill('kcal', '160');
    await fill('protein', '6');
    await p.locator('.outside').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await snap('label');
    await click('Save food');
    await click('Log');
    await click('Undo');
    assert.equal(await p.locator('.diary-entry').count(), 0);
    await click('Log');
    await click('Edit food');
    await fill('kcal', '165');
    await click('Save food');
    await p.clock.fastForward(12000);
    await p.context().setOffline(true);
    await p.reload();
    await p.locator('.dock button').nth(2).click();
    assert.match(await p.locator('.diary-entry').innerText(), /160/);
    assert.match(await p.locator('.outside').innerText(), /165/);
    await snap('diary');
    await p.emulateMedia({ colorScheme: 'light' });
    await snap('light');
    await click('Build a plate');
    await p.locator('.plate-options button').first().click();
    await snap('plate');
    await click('Add Whole wheat bread');
    await p.locator('.measure summary').first().click();
    await p.locator('.measure select').selectOption('piece');
    await p.getByLabel('Quantity').fill('2');
    await p.getByLabel('Grams per piece').fill('25');
    await click('Use & save');
    await p.locator('.measure summary').click();
    assert.match(await p.locator('.projection').innerText(), /126/);
    await p.evaluate(() => window.scrollTo(0, 0));
    await snap('mixed');
    await p.locator('.plate-selection .primary').click();
    await p.clock.fastForward(11000);
    await p.evaluate(() => window.scrollTo(0, 0));
    assert.match(await p.locator('.progress').innerText(), /286/);
    await snap('mixed-diary');
    for (const width of [320, 430, 768, 1366]) {
      await p.setViewportSize({ width, height: 860 });
      await snap('diary-' + width);
      await p.locator('.dock button').first().click();
      await snap('home-' + width);
      await p.locator('.dock button').nth(2).click();
    }
    await click('Edit food');
    p.once('dialog', (d) => d.accept());
    await click('Delete food');
    assert.equal(await p.locator('.outside article').count(), 0);
    assert.equal(await p.locator('.diary-entry').count(), 3);

    await p.reload();
    await p.locator('.dock button').nth(2).click();
    await click('Build a plate');
    await click('Add Whole wheat bread');
    assert.match(await p.locator('.projection').innerText(), /126/);
    assert.deepEqual(failures, []);
    console.log(
      'Private diary, edit, undo, delete, plate, saved measure, offline reload and responsive checks passed.',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
