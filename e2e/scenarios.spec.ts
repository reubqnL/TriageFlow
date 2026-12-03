import { profiles } from '../shared/profiles';
import type { TriageRun } from '../shared/schema';
import { expect, test } from './fixtures';

for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  for (const profile of profiles) {
    for (const [index, sample] of profile.samples.entries()) {
      test(`${viewport.name}: ${profile.business} / ${sample.label} / review and reload`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.setViewportSize(viewport);
        await page.goto('/');
        await page.locator('#profile').selectOption(profile.id);
        await page.getByRole('button', { name: sample.label, exact: true }).click();
        await expect(page.locator('#message')).toHaveValue(sample.message);
        const completed = page.waitForResponse((response) =>
          response.url().endsWith('/api/triage'),
        );
        await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
        const response = await completed;
        expect(response.status()).toBe(201);
        const run = (await response.json()) as TriageRun;
        expect(run.profileId).toBe(profile.id);
        expect(run.action).toBe(index === 0 ? 'PROPOSE_SLOTS' : 'ESCALATE_TO_HUMAN');
        expect(run.requiresApproval).toBe(index > 0);
        await expect(page.getByText('Analysis complete', { exact: true })).toBeVisible();
        await expect(page.locator('#draft')).toHaveValue(run.draft);
        await expect(page.locator('.trace-list li')).toHaveCount(4);

        let finalDraft = run.draft;
        let finalStatus = 'approved';
        if (index === 0) {
          expect(run.draft).toContain(
            profile.id === 'dental' ? '£65' : 'No tenant viewing or application fees.',
          );
          expect(run.draft).toContain(
            profile.id === 'dental'
              ? 'no appointment has been booked'
              : 'no viewing has been booked',
          );
          finalDraft += '\n\nThis reply has been checked by the demo operator.';
          await page.locator('#draft').fill(finalDraft);
          await page.getByRole('button', { name: 'Approve reply locally' }).click();
          await expect(page.getByRole('status')).toContainText('Nothing has been sent');
        } else if (index === 1) {
          await expect(page.getByText('high urgency', { exact: true })).toBeVisible();
          await expect(page.getByRole('button', { name: 'Approve reply locally' })).toBeDisabled();
          expect(run.draft).toContain(profile.id === 'dental' ? 'NHS 111' : '0800 111 999');
          await page.getByRole('button', { name: 'Mark for human follow-up' }).click();
          finalStatus = 'escalated';
          await expect(page.getByRole('status')).toContainText(
            'No external team has been notified',
          );
        } else {
          await expect(page.getByRole('button', { name: 'Approve reply locally' })).toBeDisabled();
          const bypass = await page.request.patch(`/api/runs/${run.id}/review`, {
            data: { version: 1, decision: 'approve', draft: run.draft },
          });
          expect(bypass.status()).toBe(422);
          await page.getByRole('checkbox').check();
          await page.getByRole('button', { name: 'Approve reply locally' }).click();
          await expect(page.getByRole('status')).toContainText('Nothing has been sent');
        }
        await expect(page.locator('#draft')).toBeDisabled();
        const saved = await page.request.get('/api/runs');
        const savedRun = ((await saved.json()) as TriageRun[]).find((item) => item.id === run.id);
        expect(savedRun).toMatchObject({ draft: finalDraft, status: finalStatus, version: 2 });

        await page.locator('.rule-chips button').first().click();
        await expect(
          page.getByRole('heading', { name: profile.business, exact: true }),
        ).toBeVisible();
        await expect(page.locator('.rulebook-rule')).toHaveCount(profile.rules.length);
        await page.reload();
        await page.getByRole('button', { name: /Inquiry history/ }).click();
        await page.locator('.history-row').filter({ hasText: sample.message }).click();
        await expect(page.locator('#draft')).toHaveValue(finalDraft);
        await expect(page.locator('#draft')).toBeDisabled();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        ).toBe(true);
        expect(errors).toEqual([]);
      });
    }
  }
}

test('custom inquiry and approved draft survive an actual server restart', async ({
  page,
  server,
}) => {
  await page.goto('/');
  const message = 'Could you tell me the opening hours for this dental clinic?';
  await page.locator('#message').fill(message);
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.locator('#draft')).toBeVisible();
  const draft =
    'Thanks for contacting Maple Dental. We are open Monday–Friday, 09:00–17:00, excluding UK bank holidays.';
  await page.locator('#draft').fill(draft);
  await page.getByRole('button', { name: 'Approve reply locally' }).click();
  await expect(page.getByRole('status')).toContainText('Nothing has been sent');
  await server.restart();
  await page.reload();
  await page.getByRole('button', { name: /Inquiry history/ }).click();
  await page.locator('.history-row').filter({ hasText: message }).click();
  await expect(page.locator('#draft')).toHaveValue(draft);
  await expect(page.locator('#draft')).toBeDisabled();
  await expect(page.locator('.reply-card .tiny-label')).toHaveText('APPROVED');
});

test('unknown custom inquiry requests details and requires human acknowledgement', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('#message').fill('Hello there, I have a question.');
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByText('Request more details', { exact: true })).toBeVisible();
  await expect(page.locator('#draft')).toHaveValue(/Could you share a little more/);
  await expect(page.getByRole('button', { name: 'Approve reply locally' })).toBeDisabled();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Approve reply locally' }).click();
  await expect(page.getByRole('status')).toContainText('Nothing has been sent');
});

test('HTML proxy failures show a safe error and preserve input for retry', async ({ page }) => {
  await page.goto('/');
  await page.locator('#message').fill('What are your opening hours?');
  await page.route('**/api/triage', (route) =>
    route.fulfill({
      status: 502,
      contentType: 'text/html',
      body: '<html>private proxy details</html>',
    }),
  );
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Request failed (502). Please try again.');
  await expect(page.getByRole('alert')).not.toContainText('private proxy details');
  await expect(page.locator('#message')).toHaveValue('What are your opening hours?');
  await page.unroute('**/api/triage');
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByText('Analysis complete', { exact: true })).toBeVisible();
});

test('production HTML loads real JavaScript and CSS assets with correct content types', async ({
  request,
}) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/html');
  const html = await response.text();
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
  expect(assets.some((path) => path.endsWith('.js'))).toBe(true);
  expect(assets.some((path) => path.endsWith('.css'))).toBe(true);
  for (const path of assets) {
    const asset = await request.get(path);
    expect(asset.status()).toBe(200);
    expect(asset.headers()['content-type']).toContain(
      path.endsWith('.css') ? 'text/css' : 'javascript',
    );
    expect((await asset.body()).byteLength).toBeGreaterThan(0);
  }
  const missing = await request.get('/api/does-not-exist');
  expect(missing.status()).toBe(404);
  expect(missing.headers()['content-type']).toContain('application/json');
});
