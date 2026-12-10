// axe-core checks (WCAG 2.0/2.1/2.2 A and AA) on every page and state listed in the build plan's
// task 9, at the phone and desktop sizes in playwright.config.mjs. Any violation fails the run and
// prints the rule, the element and how to fix it.
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STORAGE_KEY, makeItem } from '../src/lib/shortlist.js';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// A saved list built from today's data: ENGL C1000 and MATH 25 sections from the mockups when they
// still exist, else the first sections with set times, plus a clashing pair so conflict banners show.
function seedStore() {
  const index = JSON.parse(readFileSync(new URL('../data/terms.json', import.meta.url), 'utf8'));
  const term = index.terms[0];
  const data = JSON.parse(readFileSync(new URL(`../data/${term.file}`, import.meta.url), 'utf8'));
  const all = data.courses.flatMap((course) => course.sections.map((section) => ({ course, section })));
  const timed = all.filter((x) => x.section.meetings?.length && !x.section.linked);
  const wanted = ['31855', '31487', '31442', '31244'];
  let picks = wanted.map((crn) => all.find((x) => String(x.section.crn) === crn)).filter(Boolean);
  if (picks.length < 3) picks = timed.slice(0, 3);
  // Add one section that overlaps the first pick, if there is one.
  const first = picks[0].section.meetings[0];
  const clash = timed.find((x) => x.course.id !== picks[0].course.id && x.section.meetings.some(
    (m) => m.startTime === first.startTime && m.days?.some?.((d) => first.days?.includes?.(d))));
  if (clash && !picks.includes(clash)) picks.push(clash);
  const items = picks.map(({ course, section }) => makeItem(course, section, 1));
  return { term: term.code, value: JSON.stringify({ v: 1, terms: { [term.code]: items } }) };
}

const seed = seedStore();

async function withShortlist(page) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('a11y-seeded')) {
      localStorage.setItem(key, value);
      sessionStorage.setItem('a11y-seeded', '1');
    }
  }, [STORAGE_KEY, seed.value]);
}

// Data is loaded and the page's H1 is in place.
async function ready(page) {
  await expect(page.locator('main h1').first()).toBeAttached({ timeout: 15_000 });
  await expect(page.locator('.skeleton, [aria-busy="true"]')).toHaveCount(0, { timeout: 15_000 });
}

async function expectNoViolations(page) {
  // Let fades and slides finish, so contrast is measured on the settled page.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const report = violations.map((v) =>
    `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `  ${n.target.join(' ')}\n    ${n.failureSummary.replace(/\n/g, '\n    ')}`).join('\n')}`,
  ).join('\n\n');
  expect(report, `${violations.length} axe violation(s)`).toBe("");
}

const pages = [
  ['results, no search', '/'],
  ['results with a search and filters', '/?q=psychology,+sociology&days=tue,thu&time=evening&format=in-person,hybrid,live'],
  ['course detail ENGL C1000', '/course/ENGL%20C1000'],
  ['course detail ENGL C1000 with filters', '/course/ENGL%20C1000?days=tue,thu&time=evening'],
  ['course detail CHEM 12B', '/course/CHEM%2012B'],
  ['shortlist empty', '/shortlist'],
  ['no results (filters)', '/?q=photography&days=tue,thu&time=evening&open=1&format=in-person,hybrid,live'],
  ['no results (typo search)', '/?q=underwater+basket+weaving'],
  ['about', '/about'],
  ['privacy', '/privacy'],
  ['accessibility', '/accessibility'],
  ['feedback', '/feedback'],
  ['404', '/no-such-page'],
];

for (const [name, path] of pages) {
  test(name, async ({ page }) => {
    await page.goto(path);
    await ready(page);
    await expectNoViolations(page);
  });
}

test('shortlist with saved sections', async ({ page }) => {
  await withShortlist(page);
  await page.goto('/shortlist');
  await ready(page);
  await expect(page.locator('main').getByText(/CRN|\d{5}/).first()).toBeVisible();
  await expectNoViolations(page);
});

test('results with saved sections (conflict lines, rail)', async ({ page }) => {
  await withShortlist(page);
  await page.goto('/?q=engl+c1000');
  await ready(page);
  await expectNoViolations(page);
});

test('filter sheet open', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'The sheet is the phone and tablet filter UI; desktop has the panel.');
  await page.goto('/?q=psychology');
  await ready(page);
  await page.getByRole('button', { name: /^Filters/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoViolations(page);
});

test('save confirmation showing', async ({ page }, info) => {
  await page.goto('/course/ENGL%20C1000');
  await ready(page);
  if (info.project.name === 'desktop') {
    // The confirmation shows beside the rail tab only while the rail is collapsed.
    await page.getByRole('button', { name: /^Hide shortlist/ }).click();
  }
  await page.getByRole('button', { name: /^Save ENGL C1000/ }).first().click();
  await expect(page.locator('.save-confirmation')).toBeVisible();
  await expectNoViolations(page);
});

test('one live region on the page, and nothing animates with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await withShortlist(page);
  await page.goto('/?q=psychology&days=tue,thu');
  await ready(page);
  await expect(page.locator('[aria-live], [role=status], [role=alert], [role=log], output')).toHaveCount(1);
  const moving = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => {
    const cs = getComputedStyle(e);
    return parseFloat(cs.transitionDuration) > 0.001 || (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0.001);
  }).map((e) => e.className).slice(0, 5));
  expect(moving).toEqual([]);
});
