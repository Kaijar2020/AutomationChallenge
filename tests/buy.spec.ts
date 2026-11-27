import { expect, test, type Page } from '@playwright/test';
import { BrowseProductsPage } from '../pages/BrowseProductsPage';
import { BuyRentPage } from '../pages/BuyRentPage';
import { LoginPage } from '../pages/LoginPage';
import testdata from '../utils/testdata.json';

test.describe.configure({timeout: 60000});

const {
  availableStatusText,
  baseUrl,
  buyConfirmationMessage,
  buyProduct,
  detailProduct,
  protectedPagePattern,
  seedUserProducts,
  soldStatusText,
  successMessagePattern,
  validEmail,
  validPassword,
} = testdata;

const protectedPattern = new RegExp(protectedPagePattern);
const successPattern = new RegExp(successMessagePattern, 'i');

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

test('TC-BUY-01 buyer buys another user available product', async ({ page }) => {
  const {browsePage, buyRentPage} = await openProductFromBrowse(page, buyProduct.title);

  await buyRentPage.openBuyModal();
  await expect(buyRentPage.getModalMessage()).toHaveText(buyConfirmationMessage);
  await buyRentPage.confirmBuy();

  await expect.soft(buyRentPage.getToast(), 'success message').toContainText(successPattern);
  await expect.soft(buyRentPage.getDetailStatus()).toContainText(soldStatusText);
  await expect.soft(buyRentPage.getBuyButton()).toHaveCount(0);
  await browsePage.open();
  await expect.soft(browsePage.getProductCardByExactTitle(buyProduct.title), 'available list').toHaveCount(0);
});

test('TC-BUY-02 buyer bought history shows the product once with title and price', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, buyProduct.title);

  await buyRentPage.openBuyModal();
  await buyRentPage.confirmBuy();
  await buyRentPage.openHistory();

  await expect(page.getByText(buyProduct.title, {exact: true})).toHaveCount(1);
  await expect(page.getByText(`$${buyProduct.purchasePrice}`, {exact: true})).toBeVisible();
});

test('TC-BUY-03 seller sold history shows the product once', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, detailProduct.title);

  await buyRentPage.openHistory();

  await expect(page.getByText(detailProduct.title, {exact: true})).toHaveCount(1);
});

test('TC-BUY-04 cancelling buy confirmation keeps the product available', async ({ page }) => {
  const {browsePage, buyRentPage} = await openProductFromBrowse(page, buyProduct.title);

  await buyRentPage.openBuyModal();
  await buyRentPage.cancelBuy();

  await expect(buyRentPage.getModal()).toBeHidden();
  await expect(buyRentPage.getDetailStatus()).toContainText(availableStatusText);
  await expect(buyRentPage.getBuyButton()).toBeVisible();
  await browsePage.open();
  await expect(browsePage.getProductCardByExactTitle(buyProduct.title)).toHaveCount(1);
});

test('TC-BUY-05 own product details has no Buy button', async ({ page }) => {
  await login(page);
  const buyRentPage = new BuyRentPage(page);

  await navigateWithinApp(page, `/product-details/${seedUserProducts[0].id}`);

  await expect(buyRentPage.getProductDetailsHeading()).toBeVisible();
  await expect(buyRentPage.getBuyButton()).toHaveCount(0);
});

test('TC-BUY-06 sold product has no Buy or Rent button and shows sold status', async ({ page }) => {
  const {buyRentPage} = await openProductFromBrowse(page, detailProduct.title);

  await expect(buyRentPage.getDetailStatus()).toContainText(soldStatusText);
  await expect(buyRentPage.getBuyButton()).toHaveCount(0);
  await expect(buyRentPage.getRentButton()).toHaveCount(0);
});
