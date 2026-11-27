import { expect, test, type Page } from '@playwright/test';
import { BrowseProductsPage } from '../pages/BrowseProductsPage';
import { BuyRentPage } from '../pages/BuyRentPage';
import { LoginPage } from '../pages/LoginPage';
import testdata from '../utils/testdata.json';

test.describe.configure({timeout: 60000});

const {
  availableStatusText,
  baseUrl,
  dateOrderMessagePattern,
  historyLinkText,
  overlapMessagePattern,
  pastDateMessagePattern,
  protectedPagePattern,
  rentedStatusText,
  rentProduct,
  requiredDateMessagePattern,
  seedUserProducts,
  successMessagePattern,
  validEmail,
  validPassword,
} = testdata;

const protectedPattern = new RegExp(protectedPagePattern);
const successPattern = new RegExp(successMessagePattern, 'i');
const requiredPattern = new RegExp(requiredDateMessagePattern, 'i');
const pastPattern = new RegExp(pastDateMessagePattern, 'i');
const dateOrderPattern = new RegExp(dateOrderMessagePattern, 'i');
const overlapPattern = new RegExp(overlapMessagePattern, 'i');

function dateInput(daysFromToday: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function login(page: Page) {
  const loginPage = new LoginPage(page);
  await page.goto(baseUrl);
  await loginPage.login(validEmail, validPassword);
  await expect(page).toHaveURL(protectedPattern);
}

async function navigateWithinApp(page: Page, urlPath: string) {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, urlPath);
}

async function openProductFromBrowse(page: Page, title: string) {
  await login(page);
  const browsePage = new BrowseProductsPage(page);
  const buyRentPage = new BuyRentPage(page);
  await browsePage.open();
  await browsePage.openProduct(title);
  await expect(buyRentPage.getProductDetailsHeading()).toBeVisible();
  return {browsePage, buyRentPage};
}

test('TC-RNT-01 renter books a rentable product with valid future dates', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);
  const startDate = dateInput(5);
  const endDate = dateInput(9);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'success message').toContainText(successPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(rentedStatusText);
  await expect.soft(buyRentPage.getRentHistory()).toContainText(startDate);
  await expect.soft(buyRentPage.getRentHistory()).toContainText(endDate);
});

test('TC-RNT-02 renter borrowed history shows rental with dates and price', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);
  const startDate = dateInput(5);
  const endDate = dateInput(9);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();
  await buyRentPage.openHistory();

  await expect(page.getByText(rentProduct.title, {exact: true})).toHaveCount(1);
  await expect(page.getByText(startDate)).toBeVisible();
  await expect(page.getByText(endDate)).toBeVisible();
  await expect(page.getByText(`$${rentProduct.rentPrice}`, {exact: true})).toBeVisible();
});

test('TC-RNT-03 owner lent history shows the rental once', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(dateInput(5), dateInput(9));
  await buyRentPage.confirmRent();
  await buyRentPage.openHistory();

  await expect(page.getByText(rentProduct.title, {exact: true})).toHaveCount(1);
});

test('TC-RNT-04 selecting a past start date is rejected', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);
  const startDate = dateInput(-5);
  const endDate = dateInput(-1);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'past date message').toContainText(pastPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
  await expect.soft(buyRentPage.getRentHistory()).not.toContainText(startDate);
});

test('TC-RNT-05 selecting an end date before the start date is rejected', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);
  const startDate = dateInput(5);
  const endDate = dateInput(3);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'date order message').toContainText(dateOrderPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
});

test('TC-RNT-07 submitting without dates shows a required date message', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);

  await buyRentPage.openRentModal();
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'required date message').toContainText(requiredPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
});

test('TC-RNT-08 overlapping an existing rental is blocked', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(dateInput(5), dateInput(9));
  await buyRentPage.confirmRent();
  const historyAfterFirstRental = await buyRentPage.getRentHistory().innerText();

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(dateInput(6), dateInput(10));
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'overlap message').toContainText(overlapPattern);
  expect.soft(await buyRentPage.getRentHistory().innerText(), 'no second rental').toBe(historyAfterFirstRental);
});

test('TC-RNT-10 own product details has no Rent button', async ({ page }) => {
  await login(page);
  const buyRentPage = new BuyRentPage(page);

  await navigateWithinApp(page, `/product-details/${seedUserProducts[0].id}`);

  await expect(buyRentPage.getProductDetailsHeading()).toBeVisible();
  await expect(buyRentPage.getRentButton()).toHaveCount(0);
});

test('TC-RNT-13 cancelling rent at confirmation creates no rental', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, rentProduct.title);
  const startDate = dateInput(5);
  const endDate = dateInput(9);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.cancelRent();

  await expect(buyRentPage.getModal()).toBeHidden();
  await expect(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
  await expect(buyRentPage.getRentHistory()).not.toContainText(startDate);
  await expect(page.getByText(historyLinkText, {exact: true})).toBeVisible();
});
