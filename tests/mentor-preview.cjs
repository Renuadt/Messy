// Standalone smoke check for the archive build. Requires Chrome and playwright-core.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
async function verify() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click();
    const profile = () => p.getByLabel('Preferred name');
    await p.clock.install({ time: new Date('2027-01-04T12:37:00+05:30') });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4173/');
    await p.getByText('Available offline').waitFor();
    await click('Open profile');
    await profile().fill('Adi');
    await p.getByLabel('Favorite foods').fill('rice');
    await click('Save preferences');
    await p.getByText('Good afternoon, Adi.', { exact: true }).waitFor();
    await click('Build my plate');
    await click('Add Steam Rice');
    await click('Save plate');
    await click('Compare');
    await p.locator('.pair select').nth(1).selectOption({ label: 'Dal Tadka' });
    assert.match(await p.locator('.difference').innerText(), /Incomplete/);
    await p.locator('.compare .primary').click();
    assert.match(await p.locator('.pick').innerText(), /Dal Tadka/);
    await click('My usual');
    await click('Use plate');
    assert.match(await p.locator('.projection').innerText(), /130/);
    await p.locator('.plate-selection .primary').click();
    await click('Undo');
    await p.context().setOffline(true);
    await p.reload();
    await p.locator('.dock button').nth(2).click();
    assert.equal(await p.locator('.diary-entry').count(), 0);
    await click('My usual ↗');
    await click('Use plate');
    await p.locator('.plate-selection .primary').click();
    await p.clock.fastForward(11000);
    await p.locator('.diary-entry').waitFor();
    await click('Open profile');
    await profile().fill('Ada');
    await click('Save preferences');
    await click('Open profile');
    assert.equal(await profile().inputValue(), 'Ada');
    for (const label of ['Delete profile', 'Delete all dining data']) {
      await p.getByText('Manage local data').click();
      p.once('dialog', (d) => d.accept());
      await click(label);
      if (label === 'Delete profile') {
        await click('Open profile');
        assert.equal(await profile().inputValue(), '');
      }
    }
    await p.reload();
    await p.locator('.dock button').nth(2).click();
    await p.getByText('Nothing logged yet').waitFor();
    assert.equal(await p.locator('.diary-entry').count(), 0);
    assert.deepEqual(errors, []);
    console.log('Mentor profile, comparison, plate persistence, undo, offline and deletion passed.');
  } finally {
    await browser.close();
  }
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
