import { expect, test, type Page } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import testdata from '../utils/testdata.json';

const {
  baseUrl,
  emailFormatError,
  invalidCredentialsError,
  invalidEmails,
  maskedPassword,
  protectedPageHeading,
  scriptInjection,
  scriptMarker,
  sqlInjection,
  unregisteredEmail,
  validEmail,
  validPassword,
  whitespaceEmail,
  wrongPassword,
} = testdata;

const loginPagePattern = new RegExp(testdata.loginPagePattern);
const protectedPagePattern = new RegExp(testdata.protectedPagePattern);
const requiredErrorPattern = new RegExp(testdata.requiredErrorPattern, testdata.requiredErrorFlags);
const signInPathPattern = new RegExp(testdata.signInPathPattern);

async function openLogin(page: Page) {
  await page.goto(baseUrl);
  return new LoginPage(page);
}

async function expectLoginForm(page: Page, loginPage: LoginPage) {
  await expect(page).toHaveURL(loginPagePattern);
  await expect(loginPage.getSignInButton()).toBeVisible();
}

async function expectProtectedPage(page: Page) {
  await expect(page).toHaveURL(protectedPagePattern);
  await expect(page.getByText(protectedPageHeading, { exact: true })).toBeVisible();
}

async function signOut(page: Page) {
  await page.getByText('Logout', { exact: true }).click();
  await page.getByRole('button', { name: 'Yes I am sure!' }).click();
}

test('login with valid credentials', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.login(validEmail, validPassword);

  await expectProtectedPage(page);
});

test('wrong password shows a clear error and stays on the login page', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.login(validEmail, wrongPassword);

  await expect(loginPage.getErrorMessage()).toHaveText(invalidCredentialsError);
  await expectLoginForm(page, loginPage);
});

test('unregistered email shows a clear error and does not log in', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.login(unregisteredEmail, validPassword);

  await expect(loginPage.getErrorMessage()).toHaveText(invalidCredentialsError);
  await expectLoginForm(page, loginPage);
});

test('empty fields show required messages on both fields', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.submit();

  await expect(loginPage.getEmailError()).toContainText(requiredErrorPattern);
  await expect(loginPage.getPasswordError()).toContainText(requiredErrorPattern);
  await expectLoginForm(page, loginPage);
});

for (const email of invalidEmails) {
  test(`invalid email format is rejected: ${email}`, async ({ page }) => {
    const loginPage = await openLogin(page);

    await loginPage.login(email, validPassword);

    await expect(loginPage.getEmailError()).toHaveText(emailFormatError);
    await expectLoginForm(page, loginPage);
  });
}

test('password field masks typed characters', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.getPasswordInput().fill(maskedPassword);

  await expect(loginPage.getPasswordInput()).toHaveAttribute('type', 'password');
});

test('whitespace around email is trimmed or rejected', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.login(whitespaceEmail, validPassword);

  await Promise.race([
    page.waitForURL(protectedPagePattern).catch(() => undefined),
    loginPage.getEmailError().waitFor({ state: 'visible' }).catch(() => undefined),
  ]);

  if (protectedPagePattern.test(page.url())) {
    await expectProtectedPage(page);
  } else {
    await expect(loginPage.getEmailError()).toHaveText(emailFormatError);
    await expectLoginForm(page, loginPage);
  }
});

test('script and SQL input is rejected safely without login', async ({ page }) => {
  const loginPage = await openLogin(page);
  const dialogs: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });

  await loginPage.login(scriptInjection, sqlInjection);

  await expect(loginPage.getEmailError()).toHaveText(emailFormatError);
  await expectLoginForm(page, loginPage);
  expect(dialogs).toEqual([]);
  const injectedScripts = await page.locator('script').evaluateAll(
    (nodes, marker) => nodes.filter((node) => node.textContent?.includes(marker)).length,
    scriptMarker
  );
  expect(injectedScripts).toBe(0);
});


test('logout redirects to the login page', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.login(validEmail, validPassword);
  await expectProtectedPage(page);

  await signOut(page);

  await expect(page).toHaveURL(signInPathPattern);
  await expectLoginForm(page, loginPage);
});

test('back button after logout does not reopen the protected page', async ({ page }) => {
  const loginPage = await openLogin(page);

  await loginPage.login(validEmail, validPassword);
  await expectProtectedPage(page);

  await signOut(page);
  await page.goBack();

  await expect(page).toHaveURL(signInPathPattern);
  await expectLoginForm(page, loginPage);
});


