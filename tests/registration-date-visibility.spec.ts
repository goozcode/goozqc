import { test, expect } from '@playwright/test';

test('verify Thursday April 23 date is visible on registration page', async ({ page }) => {
  await page.goto('https://cvent.me/0oD8b1?rt=cW8lyJyIY0-xW-5hJfvaAQ&RefId=DEAL');

  await expect(page.getByText('Thursday, April 23')).toBeVisible();
});
