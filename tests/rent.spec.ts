import { expect, test } from '@playwright/test';
import { BuyRentPage } from '../pages/BuyRentPage';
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
  rentDateOffsets,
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

test('TC-RNT-01 renter books a rentable product with valid future dates', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );
  const startDate = BuyRentPage.dateFromToday(rentDateOffsets.validStart);
  const endDate = BuyRentPage.dateFromToday(rentDateOffsets.validEnd);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'success message').toContainText(successPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(rentedStatusText);
  await expect.soft(buyRentPage.getRentHistory()).toContainText(startDate);
  await expect.soft(buyRentPage.getRentHistory()).toContainText(endDate);
});

test('TC-RNT-02 renter borrowed history shows rental with dates and price', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );
  const startDate = BuyRentPage.dateFromToday(rentDateOffsets.validStart);
  const endDate = BuyRentPage.dateFromToday(rentDateOffsets.validEnd);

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
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(BuyRentPage.dateFromToday(rentDateOffsets.validStart), BuyRentPage.dateFromToday(rentDateOffsets.validEnd));
  await buyRentPage.confirmRent();
  await buyRentPage.openHistory();

  await expect(page.getByText(rentProduct.title, {exact: true})).toHaveCount(1);
});

test('TC-RNT-04 selecting a past start date is rejected', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );
  const startDate = BuyRentPage.dateFromToday(rentDateOffsets.pastStart);
  const endDate = BuyRentPage.dateFromToday(rentDateOffsets.pastEnd);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'past date message').toContainText(pastPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
  await expect.soft(buyRentPage.getRentHistory()).not.toContainText(startDate);
});

test('TC-RNT-05 selecting an end date before the start date is rejected', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );
  const startDate = BuyRentPage.dateFromToday(rentDateOffsets.reversedStart);
  const endDate = BuyRentPage.dateFromToday(rentDateOffsets.reversedEnd);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'date order message').toContainText(dateOrderPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
});

test('TC-RNT-07 submitting without dates shows a required date message', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );

  await buyRentPage.openRentModal();
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'required date message').toContainText(requiredPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
});

test('TC-RNT-08 overlapping an existing rental is blocked', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(BuyRentPage.dateFromToday(rentDateOffsets.validStart), BuyRentPage.dateFromToday(rentDateOffsets.validEnd));
  await buyRentPage.confirmRent();
  const historyAfterFirstRental = await buyRentPage.getRentHistory().innerText();

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(BuyRentPage.dateFromToday(rentDateOffsets.overlapStart), BuyRentPage.dateFromToday(rentDateOffsets.overlapEnd));
  await buyRentPage.confirmRent();

  await expect.soft(buyRentPage.getToast(), 'overlap message').toContainText(overlapPattern);
  expect.soft(await buyRentPage.getRentHistory().innerText(), 'no second rental').toBe(historyAfterFirstRental);
});

test('TC-RNT-10 own product details has no Rent button', async ({ page }) => {
  const buyRentPage = await BuyRentPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await buyRentPage.navigateWithinApp(seedUserProducts[0].detailUrlPath);

  await expect(buyRentPage.getProductDetailsHeading()).toBeVisible();
  await expect(buyRentPage.getRentButton()).toHaveCount(0);
});

test('TC-RNT-13 cancelling rent at confirmation creates no rental', async ({ page }) => {
  const {buyRentPage} = await BuyRentPage.openFromBrowse(
    page,
    baseUrl,
    validEmail,
    validPassword,
    protectedPattern,
    rentProduct.title
  );
  const startDate = BuyRentPage.dateFromToday(rentDateOffsets.validStart);
  const endDate = BuyRentPage.dateFromToday(rentDateOffsets.validEnd);

  await buyRentPage.openRentModal();
  await buyRentPage.fillRentDates(startDate, endDate);
  await buyRentPage.cancelRent();

  await expect(buyRentPage.getModal()).toBeHidden();
  await expect(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
  await expect(buyRentPage.getRentHistory()).not.toContainText(startDate);
  await expect(page.getByText(historyLinkText, {exact: true})).toBeVisible();
});
