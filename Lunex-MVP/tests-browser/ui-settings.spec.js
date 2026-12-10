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
  test.setTimeout(180000);
  const suffix = Date.now().toString(36).slice(-7);
  const aliceContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const bobContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const alice = await aliceContext.newPage();
  const bob = await bobContext.newPage();

  try {
    await test.step('Register two accounts on mobile', async () => {
      await Promise.all([
        register(alice, 'ui_a_' + suffix, 'Alice UI'),
        register(bob, 'ui_b_' + suffix, 'Bob UI')
      ]);
    });

    await test.step('Open application and account settings', async () => {
      await alice.getByRole('button', { name: 'Настройки' }).click();
      await expect(alice.getByRole('button', { name: 'Приложение' })).toBeVisible();
      await alice.getByRole('button', { name: 'Аккаунт' }).click();
      await expect(alice.getByText('Открыть настройки профиля')).toBeVisible();
    });

    await test.step('Open profile design editor', async () => {
      await alice.getByRole('button', { name: 'Открыть настройки профиля' }).click();
      await expect(alice.getByRole('heading', { name: 'Твой профиль' })).toBeVisible();
      await alice.getByRole('button', { name: 'Оформление' }).click();
      await expect(alice.getByText('Рамка аватара')).toBeVisible();
      await expect(alice.getByText('Аватар и обложка')).toBeVisible();
      await alice.getByRole('button', { name: 'Отмена' }).click();
    });

    await test.step('Create a chat folder', async () => {
      await alice.getByRole('button', { name: 'Чаты' }).click();
      await alice.getByTitle('Новая папка чатов').click();
      await alice.getByPlaceholder('Название папки').fill('Работа');
      await alice.getByRole('button', { name: 'Создать папку' }).click();
      await expect(alice.getByRole('button', { name: /Работа/ })).toBeVisible();
      // The new folder is empty; show all chats before creating a conversation to assign.
      await alice.getByRole('button', { name: 'Все' }).click();
    });

    await test.step('Create a direct chat and assign it to the folder', async () => {
      await alice.getByTitle('Новый личный чат').click();
      await alice.getByPlaceholder('Логин пользователя').fill('ui_b_' + suffix);
      await alice.getByRole('button', { name: 'Открыть чат' }).click();
      await expect(alice.locator('.chat-header')).toContainText('Bob UI', { timeout: 15000 });

      await test.step('Sort the already-open chat list', async () => {
        await expect(alice.getByTestId('chat-sort-select')).toBeVisible();
        await alice.getByTestId('chat-sort-select').selectOption('name');
      });
      await test.step('Assign Bob to the folder and filter by it', async () => {
        const folderSelect = alice.getByTestId('dm-folder-select');
        await folderSelect.selectOption({ label: 'Работа' });
        await expect(folderSelect).not.toHaveValue('');
        await expect(alice.getByRole('button', { name: /Работа 1/ })).toBeVisible();
        await alice.getByRole('button', { name: /Работа/ }).click();
        await expect(alice.locator('.dm-row')).toContainText('Bob UI');
        await alice.locator('.dm-row').filter({ hasText: 'Bob UI' }).click();
      });
    });

    await test.step('Set an individual wallpaper for this conversation', async () => {
      await alice.getByTitle('Фон этого чата').click();
      await alice.locator('input[accept="image/*"]').setInputFiles({
        name: 'chat-wallpaper.png',
        mimeType: 'image/png',
        buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2cAAAAASUVORK5CYII=', 'base64')
      });
      await expect(alice.locator('.messages')).toHaveCSS('background-image', /data:image\/png;base64/);
    });

    await test.step('Restore the session, folder and wallpaper after reload', async () => {
      await alice.reload();
      await expect(alice.locator('.profile-footer')).toContainText('Alice UI');
      await alice.getByRole('button', { name: 'Чаты' }).click();
      await alice.getByRole('button', { name: /Работа/ }).click();
      await alice.locator('.dm-row').filter({ hasText: 'Bob UI' }).click();
      await expect(alice.locator('.messages')).toHaveCSS('background-image', /data:image\/png;base64/);
    });
  } finally {
    await Promise.allSettled([aliceContext.close(), bobContext.close()]);
  }
});
