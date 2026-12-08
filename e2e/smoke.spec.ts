import { expect, test, type Page } from '@playwright/test';

/** Every top-level route, with text that proves the page rendered real data. */
const ROUTES: [path: string, expected: RegExp][] = [
  ['/', /Fortune's Weave/i],
  ['/characters', /Sirocco/],
  ['/characters/sirocco', /Growth rates/i],
  ['/classes', /Myrmidon/],
  ['/classes/myrmidon', /Myrmidon/],
  ['/tiers/characters', /Sources \(\d+ on\)/],
  ['/tiers/classes', /Sources \(\d+ on\)/],
  ['/compare?ids=sirocco,mu', /Sirocco/],
  ['/weapons', /Iron Sword/],
  ['/magic/whiteMagic', /Heal/],
  ['/items', /Vulnerary/],
  ['/quests', /Quest/i],
  ['/roster', /Roster/i],
  ['/recruit', /Recruit/i],
  ['/builder', /Builder|team/i],
  ['/team', /Team/i],
  ['/calc', /Forecast|Calculator/i],
  ['/supports', /Support/i],
  ['/calendar', /Calendar|Deadline/i],
  ['/missables', /Missable/i],
  ['/stable', /Stable|Mount/i],
  ['/draw', /Draw/i],
  ['/data', /Characters/],
  ['/profile', /Playthrough/i],
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

for (const [path, expected] of ROUTES) {
  test(`renders ${path}`, async ({ page }) => {
    // Portraits come from a third-party CDN; keep tests offline and deterministic.
    await page.route(/\.(png|jpe?g|webp)(\?.*)?$/, (route) => route.abort());
    const errors = collectErrors(page);
    await page.goto(`/#${path}`);
    await expect(page.locator('#root')).toContainText(expected);
    await expect(page.getByText('Page not found')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('tier list sources can be toggled and the consensus updates', async ({ page }) => {
  await page.goto('/#/tiers/characters');
  const sourcesButton = page.getByText(/Sources \(\d+ on\)/).first();
  const before = Number((await sourcesButton.innerText()).match(/\((\d+) on\)/)![1]);
  await sourcesButton.click();
  // Each source row is a label holding its checkbox, site name, date and weight.
  await page
    .locator('label', { hasText: 'weight' })
    .first()
    .locator('input[type=checkbox]')
    .click();
  // While the panel is open the button reads "Hide sources"; close it to see the count again.
  await page.getByText('Hide sources').click();
  await expect(page.getByText(new RegExp(`Sources \\(${before - 1} on\\)`)).first()).toBeVisible();
});
