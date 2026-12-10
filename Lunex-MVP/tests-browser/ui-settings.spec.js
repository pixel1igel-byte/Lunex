import { test, expect } from '@playwright/test';

async function register(page, username, displayName) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Создать аккаунт' }).first().click();
  await page.getByPlaceholder('например, lunex_user').fill(username);
  await page.getByPlaceholder('Как тебя будут видеть').fill(displayName);
  await page.getByPlaceholder('Пароль').fill('Lunex-test-password-2026');
  await page.locator('.login-card button.primary').click();
  await expect(page.locator('.profile-footer')).toContainText(displayName);
}

test('mobile account settings, profile editor, chat folders, sorting and per-chat wallpaper', async ({ browser }) => {
  const suffix = Date.now().toString(36).slice(-7);
  const aliceContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const bobContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const alice = await aliceContext.newPage();
  const bob = await bobContext.newPage();

  try {
    await Promise.all([
      register(alice, 'ui_a_' + suffix, 'Alice UI'),
      register(bob, 'ui_b_' + suffix, 'Bob UI')
    ]);

    // Settings are split into app preferences and account preferences.
    await alice.getByRole('button', { name: 'Настройки' }).click();
    await expect(alice.getByRole('button', { name: 'Приложение' })).toBeVisible();
    await alice.getByRole('button', { name: 'Аккаунт' }).click();
    await expect(alice.getByText('Открыть настройки профиля')).toBeVisible();
    await alice.getByRole('button', { name: 'Открыть настройки профиля' }).click();
    await expect(alice.getByRole('heading', { name: 'Твой профиль' })).toBeVisible();
    await alice.getByRole('button', { name: 'Оформление' }).click();
    await expect(alice.getByText('Рамка аватара')).toBeVisible();
    await expect(alice.getByText('Аватар и обложка')).toBeVisible();
    await alice.getByRole('button', { name: 'Отмена' }).click();

    // The persistent mobile navigation opens the chat list and personal folders.
    await alice.getByRole('button', { name: 'Чаты' }).last().click();
    await alice.getByTitle('Новая папка чатов').click();
    await alice.getByPlaceholder('Название папки').fill('Работа');
    await alice.getByRole('button', { name: 'Создать папку' }).click();
    await expect(alice.getByRole('button', { name: /Работа/ })).toBeVisible();

    // Create a real DM, assign it to the folder and verify sorting is available.
    await alice.getByTitle('Новый личный чат').click();
    await alice.getByPlaceholder('Логин пользователя').fill('ui_b_' + suffix);
    await alice.getByRole('button', { name: 'Открыть чат' }).click();
    await expect(alice.locator('.chat-header')).toContainText('Bob UI', { timeout: 15000 });

    await alice.getByRole('button', { name: 'Чаты' }).last().click();
    await alice.getByLabel('Сортировка чатов').selectOption('name');
    await alice.getByLabel('Папка чата Bob UI').selectOption({ label: 'Работа' });
    await alice.getByRole('button', { name: /Работа/ }).click();
    await expect(alice.locator('.dm-row')).toContainText('Bob UI');

    // Individual wallpaper is applied to this conversation, not the global theme.
    await alice.locator('input[accept="image/*"]').setInputFiles({
      name: 'chat-wallpaper.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64')
    });
    await expect(alice.locator('.messages')).toHaveCSS('background-image', /data:image\/png;base64/);
    await alice.reload();
    await expect(alice.locator('.profile-footer')).toContainText('Alice UI');
  } finally {
    await aliceContext.close();
    await bobContext.close();
  }
});
