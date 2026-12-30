// Optional Chrome regression check. Run with playwright-core available and the archive preview running.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function verify() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      colorScheme: 'light', reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(10000);
    const instant = time => new Date('2027-01-04T' + time + '+05:30');
    const button = name => page.getByRole('button', { name, exact: true }).first();
    await page.clock.install({ time: instant('11:59:30') });
    await page.goto(process.argv[2] || 'http://127.0.0.1:4173/');
    await page.locator('.archive-rehearsal').waitFor();
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.locator('html[data-theme=dark]').waitFor();
    await button('Open profile').click();
    await button('Light').click();
    await page.getByLabel('Walking time').fill('8');
    await page.locator('form .primary').first().click();
    await page.locator('.departure').first().waitFor();
    await page.reload();
    await page.locator('html[data-theme=light]').waitFor();
    await page.locator('.departure').first().waitFor();
    await page.clock.setSystemTime(instant('12:30:00'));
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
    await page.locator('.serving').waitFor();
    assert.match(await page.locator('.serving [role=timer]').innerText(), /^01:(30:00|29:5\d)$/);
    await page.getByText('Available offline').waitFor();
    await page.context().setOffline(true);
    await page.reload();
    await page.locator('.next-link').click();
    await page.locator('.dining-menu').waitFor();
    await page.goBack();
    await page.locator('.timing').waitFor();
    console.log('Appearance, saved walking time, resume and offline navigation passed.');
  } finally {
    await browser.close();
  }
}
verify().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
