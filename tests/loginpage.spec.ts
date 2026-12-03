import { expect, test } from '@playwright/test';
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

test('login with valid credentials', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.login(validEmail, validPassword);

  await loginPage.expectProtectedPage(protectedPagePattern, protectedPageHeading);
});

test('wrong password shows a clear error and stays on the login page', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.login(validEmail, wrongPassword);

  await expect(loginPage.getErrorMessage()).toHaveText(invalidCredentialsError);
  await loginPage.expectLoginForm(loginPagePattern);
});

test('unregistered email shows a clear error and does not log in', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.login(unregisteredEmail, validPassword);

  await expect(loginPage.getErrorMessage()).toHaveText(invalidCredentialsError);
  await loginPage.expectLoginForm(loginPagePattern);
});

test('empty fields show required messages on both fields', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.submit();

  await expect(loginPage.getEmailError()).toContainText(requiredErrorPattern);
  await expect(loginPage.getPasswordError()).toContainText(requiredErrorPattern);
  await loginPage.expectLoginForm(loginPagePattern);
});

for (const email of invalidEmails) {
  test(`invalid email format is rejected: ${email}`, async ({ page }) => {
    const loginPage = await LoginPage.openAt(page, baseUrl);

    await loginPage.login(email, validPassword);

    await expect(loginPage.getEmailError()).toHaveText(emailFormatError);
    await loginPage.expectLoginForm(loginPagePattern);
  });
}

test('password field masks typed characters', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.getPasswordInput().fill(maskedPassword);

  await expect(loginPage.getPasswordInput()).toHaveAttribute('type', 'password');
});

test('whitespace around email is trimmed or rejected', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.login(whitespaceEmail, validPassword);

  await Promise.race([
    page.waitForURL(protectedPagePattern).catch(() => undefined),
    loginPage.getEmailError().waitFor({ state: 'visible' }).catch(() => undefined),
  ]);

  if (protectedPagePattern.test(page.url())) {
    await loginPage.expectProtectedPage(protectedPagePattern, protectedPageHeading);
  } else {
    await expect(loginPage.getEmailError()).toHaveText(emailFormatError);
    await loginPage.expectLoginForm(loginPagePattern);
  }
});

test('script and SQL input is rejected safely without login', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);
  const dialogs: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });

  await loginPage.login(scriptInjection, sqlInjection);

  await expect(loginPage.getEmailError()).toHaveText(emailFormatError);
  await loginPage.expectLoginForm(loginPagePattern);
  expect(dialogs).toEqual([]);
  const injectedScripts = await page.locator('script').evaluateAll(
    (nodes, marker) => nodes.filter((node) => node.textContent?.includes(marker)).length,
    scriptMarker
  );
  expect(injectedScripts).toBe(0);
});


test('logout redirects to the login page', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.login(validEmail, validPassword);
  await loginPage.expectProtectedPage(protectedPagePattern, protectedPageHeading);

  await loginPage.logout();

  await expect(page).toHaveURL(signInPathPattern);
  await loginPage.expectLoginForm(loginPagePattern);
});

test('back button after logout does not reopen the protected page', async ({ page }) => {
  const loginPage = await LoginPage.openAt(page, baseUrl);

  await loginPage.login(validEmail, validPassword);
  await loginPage.expectProtectedPage(protectedPagePattern, protectedPageHeading);

  await loginPage.logout();
  await page.goBack();

  await expect(page).toHaveURL(signInPathPattern);
  await loginPage.expectLoginForm(loginPagePattern);
});


