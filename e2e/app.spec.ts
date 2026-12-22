import { expect, test, type Page } from '@playwright/test';

// Plan §A8.2: production build + preview on :4317, Chromium, service workers allowed.

const ROUTES: { path: string; landmark: (page: Page) => ReturnType<Page['getByRole']> }[] = [
  { path: '/', landmark: (p) => p.getByRole('heading', { level: 1, name: 'BUNĂ!' }) },
  { path: '/notes', landmark: (p) => p.getByRole('main', { name: 'Borcanul cu bilețele' }) },
  { path: '/letters', landmark: (p) => p.getByRole('heading', { name: 'Scrisori către viitor' }) },
  { path: '/letters?write=true', landmark: (p) => p.getByRole('dialog', { name: 'Scrie-ți un gând...' }) },
  { path: '/open-when', landmark: (p) => p.getByRole('heading', { name: 'Deschide doar când...' }) },
  { path: '/settings', landmark: (p) => p.getByRole('heading', { name: 'Setări' }) },
  { path: '/does-not-exist', landmark: (p) => p.getByRole('heading', { level: 1, name: 'BUNĂ!' }) },
];

const FONT_CHECKS = ['16px "Pixelify Sans Variable"', '16px "Outfit Variable"'];

/** Waits until the service worker is active and controls this page (clients.claim, no reload). */
async function waitForController(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

async function fontsRender(page: Page): Promise<boolean[]> {
  return page.evaluate(async (fonts) => {
    const sample = 'ăâîșț ĂÂÎȘȚ';
    await Promise.all(fonts.map((f) => document.fonts.load(f, sample)));
    return fonts.map((f) => document.fonts.check(f, sample));
  }, FONT_CHECKS);
}

test('every request stays same-origin, including the service worker\'s', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL ?? 'http://localhost:4317').origin;
  const foreign: string[] = [];
  let seen = 0;
  // Context-level, so requests made by the service worker (precaching) are checked too.
  context.on('request', (req) => {
    seen++;
    const url = req.url();
    if (url.startsWith('data:') || url.startsWith('blob:')) return;
    if (new URL(url).origin !== origin) foreign.push(url);
  });

  // Let the first page be claimed before navigating on, so no page is caught mid-install.
  await page.goto('/');
  await waitForController(page);
  for (const { path, landmark } of ROUTES) {
    await page.goto(path);
    await expect(landmark(page)).toBeVisible();
  }
  expect(seen).toBeGreaterThan(0);
  expect(foreign).toEqual([]);
});

test('the service worker controls the page and precaches the shell and fonts', async ({ page }) => {
  await page.goto('/');
  await waitForController(page);

  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) urls.push(new URL(req.url).pathname);
    }
    return urls;
  });

  expect(cached).toContain('/index.html');
  for (const pattern of [
    /\/outfit-latin-wght-normal-[^/]+\.woff2$/,
    /\/outfit-latin-ext-wght-normal-[^/]+\.woff2$/,
    /\/pixelify-sans-latin-wght-normal-[^/]+\.woff2$/,
    /\/pixelify-sans-latin-ext-wght-normal-[^/]+\.woff2$/,
  ]) {
    expect(cached.some((u) => pattern.test(u)), String(pattern)).toBe(true);
  }
});

test('works offline: every route loads and reloads, with fonts and no console errors', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await waitForController(page);
  expect(await fontsRender(page)).toEqual([true, true]);

  await context.setOffline(true);
  for (const { path, landmark } of ROUTES) {
    await page.goto(path);
    await expect(landmark(page), `${path} after goto`).toBeVisible();
    await page.reload();
    if (path === '/letters?write=true') {
      // §A4: the screen strips ?write=true once the modal is open, so the reload
      // lands on /letters and must not reopen the modal.
      await expect(page).toHaveURL(/\/letters$/);
      await expect(page.getByRole('heading', { name: 'Scrisori către viitor' }), `${path} after reload`).toBeVisible();
      await expect(page.getByRole('dialog', { name: 'Scrie-ți un gând...' })).toHaveCount(0);
    } else {
      await expect(landmark(page), `${path} after reload`).toBeVisible();
    }
  }
  expect(await fontsRender(page)).toEqual([true, true]);
  expect(errors).toEqual([]);
});

test('an Open When read, a theme and a letter persist across online and offline reloads', async ({ page, context }) => {
  await page.goto('/open-when');
  await waitForController(page);

  // 1. Read an Open When message.
  await page.getByRole('button', { name: 'Simt mult stres' }).click();
  await expect(page.getByRole('dialog', { name: 'Scrisoare' })).toBeVisible();
  await page.getByRole('button', { name: 'Închide' }).click();

  // 2. Set a theme.
  await page.goto('/settings');
  await page.getByLabel('Temă culori:').selectOption('cozy_night');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cozy_night');

  // 3. Write a letter.
  await page.goto('/letters');
  await page.getByRole('button', { name: 'Scrie o scrisoare' }).click();
  const dialog = page.getByRole('dialog', { name: 'Scrie-ți un gând...' });
  await dialog.getByRole('textbox', { name: 'Titlu' }).fill('Test E2E');
  await dialog.getByRole('textbox', { name: 'Mesaj' }).fill('Un gând pentru mai târziu.');
  await dialog.getByLabel('Când să se deschidă?').fill('2030-01-01');
  await dialog.getByRole('button', { name: 'Sigilează cu încredere' }).click();
  await expect(dialog).toBeHidden();

  for (const offline of [false, true]) {
    await context.setOffline(offline);
    await page.reload();
    const state = await page.evaluate(() => ({
      reads: localStorage.getItem('cozy:v1:openWhenReads'),
      prefs: localStorage.getItem('cozy:v1:prefs'),
      letters: localStorage.getItem('cozy:v1:futureLetters'),
    }));
    expect(Object.keys(JSON.parse(state.reads ?? '{}') as object)).toHaveLength(1);
    expect(JSON.parse(state.prefs ?? '{}')).toMatchObject({ theme: 'cozy_night' });
    expect(JSON.parse(state.letters ?? '[]')).toEqual([
      expect.objectContaining({ title: 'Test E2E', origin: 'local' }),
    ]);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'cozy_night');
    await expect(page.getByRole('button', { name: /1 ianuarie 2030/ })).toBeVisible();
  }
});

/** Presses Tab until `target` has focus (at most `max` times). */
async function tabTo(page: Page, target: ReturnType<Page['getByRole']>, max = 25) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error('element never received keyboard focus');
}

test('the envelope shortcut and the reduce-motion checkbox work from the keyboard', async ({ page }) => {
  // Home: the hidden envelope is a real link with a visible focus outline.
  await page.goto('/');
  const envelope = page.getByRole('link', { name: 'Scrie o scrisoare pentru mai târziu' });
  await tabTo(page, envelope);
  expect(await envelope.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Scrie-ți un gând...' })).toBeVisible();

  // Settings: the native checkbox is focusable, its pixel box shows the focus, Space toggles it.
  await page.goto('/settings');
  const checkbox = page.getByRole('checkbox', { name: 'Redu animațiile pe fundal' });
  await tabTo(page, checkbox);
  const boxOutline = await checkbox.evaluate((el) => {
    const box = el.nextElementSibling;
    return box ? getComputedStyle(box).outlineStyle : 'missing';
  });
  expect(boxOutline).not.toBe('none');
  await page.keyboard.press('Space');
  await expect(checkbox).toBeChecked();
  expect(JSON.parse((await page.evaluate(() => localStorage.getItem('cozy:v1:prefs'))) ?? '{}')).toMatchObject({
    reduceMotion: true,
  });
});
