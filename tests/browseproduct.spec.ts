import { expect, test, type Locator, type Page } from '@playwright/test';
import { BrowseProductsPage } from '../pages/BrowseProductsPage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage, type ProductFormData } from '../pages/ProductPage';
import testdata from '../utils/testdata.json';

const {
  baseUrl,
  browseAfterClearCount,
  browseCategoryExpectations,
  browseCategoryFilter,
  browseCombinedCategory,
  browseCombinedKeyword,
  browseSearchCases,
  browseSearchTitle,
  detailProduct,
  loadMoreTimeoutMessage,
  newBrowseProduct,
  productDetailsPathPattern,
  protectedPagePattern,
  seedUserProducts,
  validEmail,
  validPassword,
} = testdata;

const productDetailsPattern = new RegExp(productDetailsPathPattern);
const protectedPattern = new RegExp(protectedPagePattern);
const createdProduct: ProductFormData = newBrowseProduct;
const comparedProduct = seedUserProducts[0];

async function login(page: Page) {
  const loginPage = new LoginPage(page);
  await page.goto(baseUrl);
  await loginPage.login(validEmail, validPassword);
  await expect(page).toHaveURL(protectedPattern);
  return {productPage: new ProductPage(page), browsePage: new BrowseProductsPage(page)};
}

async function openBrowse(page: Page) {
  const pages = await login(page);
  await pages.browsePage.open();
  await expect(pages.browsePage.getSearchHeading()).toBeVisible();
  return pages;
}

async function navigateWithinApp(page: Page, urlPath: string) {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, urlPath);
}

function parseViews(text: string) {
  const labeledMatch = text.match(/views?:\s*([\d,]+)/i) ?? text.match(/([\d,]+)\s+views?/i);
  if (!labeledMatch) {
    throw new Error(`View count not found in: ${text}`);
  }
  return Number(labeledMatch[1].replace(/,/g, ''));
}

async function cardViews(card: Locator) {
  return parseViews(await card.innerText());
}

async function detailViews(productPage: ProductPage) {
  return parseViews(await productPage.getDetailViews().innerText());
}

async function expectOnlyTitles(browsePage: BrowseProductsPage, expectedTitles: string[]) {
  await expect(browsePage.getProductCards()).toHaveCount(expectedTitles.length);
  for (const title of expectedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
}

test('BRS-01 own products appear in browse and a newly created product shows once', async ({ page }) => {
  const {productPage, browsePage} = await login(page);

  await productPage.createProduct(createdProduct);
  await browsePage.open();

  await expect(browsePage.getSearchHeading()).toBeVisible();
  await expect.soft(browsePage.getProductCardByExactTitle(createdProduct.title)).toHaveCount(1);
  await browsePage.clearFilters();
  await expect(browsePage.getProductCardByExactTitle(createdProduct.title)).toHaveCount(1);
});

test('BRS-02 opening details from the browse list clicks a product', async ({ page }) => {
  const {productPage, browsePage} = await openBrowse(page);

  await browsePage.openProduct(detailProduct.title);

  await expect(page).toHaveURL(productDetailsPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expect(productPage.getDetailTitle()).toHaveText(detailProduct.title);
});

test('BRS-03 view count rises on the details page when a product is opened', async ({ page }) => {
  const {productPage, browsePage} = await openBrowse(page);
  const viewsBefore = await browsePage.getViewCount(detailProduct.title);

  await browsePage.openProduct(detailProduct.title);

  await expect(page).toHaveURL(productDetailsPattern);
  expect(await detailViews(productPage)).toBe(viewsBefore + 1);
});

test('BRS-04 view count does not rise on scroll, hover, filter, search or edit page', async ({ page }) => {
  const {productPage, browsePage} = await openBrowse(page);
  const viewsBefore = await browsePage.getViewCount(detailProduct.title);

  await browsePage.getProductCards().last().scrollIntoViewIfNeeded();
  await browsePage.getProductCardByExactTitle(detailProduct.title).first().hover();
  await browsePage.filterByCategory(browseCategoryFilter);
  await browsePage.clearFilters();
  await browsePage.searchByTitle(browseSearchTitle);
  await browsePage.clearFilters();
  await navigateWithinApp(page, `/edit-product/${detailProduct.id}`);
  await expect(productPage.getEditProductHeading()).toBeVisible();
  await browsePage.open();

  expect(await browsePage.getViewCount(detailProduct.title)).toBe(viewsBefore);
});

test('BRS-05 view count on refresh after refreshing the details page', async ({ page }) => {
  const {productPage, browsePage} = await openBrowse(page);

  await browsePage.openProduct(detailProduct.title);
  await expect(page).toHaveURL(productDetailsPattern);
  const viewsBeforeRefresh = await detailViews(productPage);

  await page.reload();

  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  expect(await detailViews(productPage)).toBe(viewsBeforeRefresh + 1);
});

test('BRS-06 search by known title, part of a title and different letter case', async ({ page }) => {
  const {browsePage} = await openBrowse(page);
  const {knownTitle, partialTitle, differentCase} = browseSearchCases;

  for (const keyword of [knownTitle, partialTitle, differentCase]) {
    const expectedTitles = keyword === partialTitle ? ['Ikea couch'] : [knownTitle];
    await browsePage.searchByTitle(keyword);
    await expect.soft(browsePage.getProductCards(), keyword).toHaveCount(expectedTitles.length);
    for (const title of expectedTitles) {
      await expect.soft(browsePage.getProductCardByExactTitle(title), keyword).toBeVisible();
    }
    await browsePage.clearFilters();
  }
});

test('BRS-07 search with no match zzzzzz', async ({ page }) => {
  const {browsePage} = await openBrowse(page);

  await browsePage.searchByTitle(browseSearchCases.noMatch);

  await expect(browsePage.getNoProductsMessage()).toBeVisible();
  await expect(browsePage.getProductCards()).toHaveCount(0);
});

test('BRS-08 search with special characters percent, script and single space', async ({ page }) => {
  const {browsePage} = await openBrowse(page);

  for (const keyword of browseSearchCases.specialCharacters) {
    await browsePage.searchByTitle(keyword);
    await expect.soft(browsePage.getProductCards(), JSON.stringify(keyword)).toHaveCount(0);
    await expect.soft(browsePage.getNoProductsMessage(), JSON.stringify(keyword)).toBeVisible();
    await browsePage.clearFilters();
  }
});

test('BRS-09 filter by each category one at a time', async ({ page }) => {
  test.setTimeout(90000);
  const {browsePage} = await openBrowse(page);

  for (const [category, expectedTitles] of Object.entries(browseCategoryExpectations)) {
    await browsePage.clearFilters();
    await browsePage.filterByCategory(category);
    await expect.soft(browsePage.getProductCards(), category).toHaveCount(expectedTitles.length);
    for (const title of expectedTitles) {
      await expect.soft(browsePage.getProductCardByExactTitle(title), category).toBeVisible();
    }
  }
});

test('BRS-10 combine category filter and keyword search', async ({ page }) => {
  const {browsePage} = await openBrowse(page);

  await browsePage.searchByTitle(browseCombinedKeyword);
  await browsePage.selectCategory(browseCombinedCategory);
  await browsePage.applyFilters();

  await expectOnlyTitles(browsePage, [detailProduct.title]);
});

test('BRS-11 clear filters resets the browse list', async ({ page }) => {
  const {browsePage} = await openBrowse(page);

  await browsePage.filterByCategory(browseCategoryFilter);
  await expect(browsePage.getProductCards()).toHaveCount(1);

  await browsePage.clearFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseAfterClearCount);
  for (const title of Object.values(browseCategoryExpectations.Toys)) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('BRS-12 pagination is skipped when unavailable and load more reports timeout', async ({ page }) => {
  const {browsePage} = await openBrowse(page);
  const paginationControls = page
    .getByRole('button', {name: /^(first|previous|next|last)$/i})
    .or(page.getByRole('link', {name: /^(first|previous|next|last)$/i}))
    .or(page.locator('[name*="page" i], [aria-label*="page size" i]'));

  expect(await paginationControls.count()).toBe(0);
  await browsePage.loadMore();
  await expect(browsePage.getToast()).toHaveText(loadMoreTimeoutMessage, {timeout: 10000});
});

test('BRS-13 sorting is skipped when no sort control is offered', async ({ page }) => {
  const {browsePage} = await openBrowse(page);
  const sortControls = page.locator('[name*="sort" i], [aria-label*="sort" i], th[role="columnheader"]');

  await expect(browsePage.getSearchHeading()).toBeVisible();
  expect(await sortControls.count()).toBe(0);
});

test('BRS-14 product data matches between browse, My Products and details', async ({ page }) => {
  const {productPage, browsePage} = await openBrowse(page);
  const title = comparedProduct.title;

  await browsePage.clearFilters();
  const myCard = productPage.getProductCardByExactTitle(title).first();
  const browseCard = browsePage.getProductCardByExactTitle(title).first();
  await expect(myCard).toBeVisible();
  await expect(browseCard).toBeVisible();
  expect(await browseCard.innerText()).toBe(await myCard.innerText());

  const viewsOnBrowse = await cardViews(browseCard);
  await browseCard.getByText(title, {exact: true}).click();

  await expect(page).toHaveURL(productDetailsPattern);
  await expect.soft(productPage.getDetailTitle()).toHaveText(title);
  await expect.soft(productPage.getDetailCategories()).toContainText(comparedProduct.categories.join(', '));
  await expect.soft(productPage.getDetailPrice()).toContainText(`Purchase Price: $${comparedProduct.purchasePrice}`);
  await expect.soft(productPage.getDetailPrice()).toContainText(`Rent Price: $${comparedProduct.rentPrice} ${comparedProduct.rentDuration.toLowerCase()}`);
  await expect.soft(productPage.getDetailDescription()).toContainText(comparedProduct.description);
  expect(await detailViews(productPage)).toBe(viewsOnBrowse + 1);
});
