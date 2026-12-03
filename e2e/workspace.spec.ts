import { test, expect } from './fixtures';
test('end-to-end: triage, edit, approve, history, rules, and urgent human review', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'A little less inbox. A lot more flow.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Normal inquiry', exact: true }).click();
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByText('Analysis complete', { exact: true })).toBeVisible();
  await expect(page.locator('#draft')).toContainText('£65');
  await page
    .locator('#draft')
    .fill(
      'Thanks for contacting Maple Dental. A new-patient examination is £65. Please let us know your preferred day for a callback.',
    );
  await page.getByRole('button', { name: 'Approve reply locally' }).click();
  await expect(page.getByRole('status')).toContainText('Nothing has been sent');
  await page.getByRole('button', { name: /Inquiry history/ }).click();
  await page
    .getByRole('button', { name: /Hi! I’m a new patient/ })
    .first()
    .click();
  await expect(page.locator('#draft')).toBeDisabled();
  await page.reload();
  await page.getByRole('button', { name: /Inquiry history/ }).click();
  await expect(page.getByRole('button', { name: /Hi! I’m a new patient/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'New inquiry' }).click();
  await page.getByRole('button', { name: 'Urgent issue', exact: true }).click();
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByText('high urgency', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve reply locally' })).toBeDisabled();
  await page.getByRole('checkbox').check();
  await expect(page.getByRole('button', { name: 'Approve reply locally' })).toBeEnabled();
  await page.getByRole('button', { name: 'Mark for human follow-up' }).click();
  await expect(page.getByRole('status')).toContainText('No external team has been notified');
  await page
    .getByRole('button', { name: /Business rules/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Clinical safety' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Rulebook profile' }).selectOption('lettings');
  await expect(page.getByRole('heading', { name: 'Property emergencies' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('mobile: letting profile, risky sample, custom input, and layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('#profile').selectOption('lettings');
  await page.getByRole('button', { name: 'Risky edge case', exact: true }).click();
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByText('Escalate to a human', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve reply locally' })).toBeDisabled();
  await page.getByRole('button', { name: 'New inquiry' }).click();
  await page.locator('#message').fill('What are your opening hours?');
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.locator('#draft')).toContainText('10:00–14:00');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: 'test-results/mobile-workspace.png', fullPage: true });
});

test('recovers from an API failure without losing the inquiry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Normal inquiry', exact: true }).click();
  const message = await page.locator('#message').inputValue();
  await page.route('**/api/triage', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'The agent is busy. Please retry in a moment.' }),
    }),
  );
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('The agent is busy');
  await expect(page.locator('#message')).toHaveValue(message);
  await page.unroute('**/api/triage');
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await expect(page.getByText('Analysis complete', { exact: true })).toBeVisible();
});

test('about dialog supports keyboard dismissal and focus restoration', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'About TriageFlow', exact: true });
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('rulebook business switch clears the previous business inquiry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Normal inquiry', exact: true }).click();
  await page
    .getByRole('button', { name: /Business rules/ })
    .first()
    .click();
  await page.getByRole('combobox', { name: 'Rulebook profile' }).selectOption('lettings');
  await page.getByRole('button', { name: /Agent workspace/ }).click();
  await expect(page.locator('#profile')).toHaveValue('lettings');
  await expect(page.locator('#message')).toHaveValue('');
});

test('rulebook business switch discards a late result from the old business', async ({ page }) => {
  await page.goto('/');
  let release!: () => void;
  let intercepted!: () => void;
  const ready = new Promise<void>((resolve) => {
    intercepted = resolve;
  });
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/triage', async (route) => {
    const response = await route.fetch();
    intercepted();
    await held;
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Normal inquiry', exact: true }).click();
  await page.getByRole('button', { name: 'Triage inquiry', exact: true }).click();
  await ready;
  await page
    .getByRole('button', { name: /Business rules/ })
    .first()
    .click();
  await page.getByRole('combobox', { name: 'Rulebook profile' }).selectOption('lettings');
  const responseReceived = page.waitForResponse((response) =>
    response.url().endsWith('/api/triage'),
  );
  release();
  await responseReceived;
  await page.getByRole('button', { name: /Agent workspace/ }).click();
  await expect(page.locator('#profile')).toHaveValue('lettings');
  await expect(page.getByText('Analysis complete', { exact: true })).not.toBeVisible();
  await expect(page.locator('#draft')).toHaveCount(0);
});
