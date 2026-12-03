import { expect, test } from '@playwright/test';
import { BrowseProductsPage } from '../pages/BrowseProductsPage';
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

test('BRS-01 own products appear in browse and a newly created product shows once', async ({ page }) => {
  const productPage = await ProductPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const browsePage = new BrowseProductsPage(page);

  await productPage.createProduct(createdProduct);
  await browsePage.open();

  await expect(browsePage.getSearchHeading()).toBeVisible();
  await expect.soft(browsePage.getProductCardByExactTitle(createdProduct.title)).toHaveCount(1);
  await browsePage.clearFilters();
  await expect(browsePage.getProductCardByExactTitle(createdProduct.title)).toHaveCount(1);
});

test('BRS-02 opening details from the browse list clicks a product', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const productPage = new ProductPage(page);

  await browsePage.openProduct(detailProduct.title);

  await expect(page).toHaveURL(productDetailsPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expect(productPage.getDetailTitle()).toHaveText(detailProduct.title);
});

test('BRS-03 view count rises on the details page when a product is opened', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const productPage = new ProductPage(page);
  const viewsBefore = await browsePage.getViewCount(detailProduct.title);

  await browsePage.openProduct(detailProduct.title);

  await expect(page).toHaveURL(productDetailsPattern);
  expect(await productPage.getDetailViewCount()).toBe(viewsBefore + 1);
});

test('BRS-04 view count does not rise on scroll, hover, filter, search or edit page', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const productPage = new ProductPage(page);
  const viewsBefore = await browsePage.getViewCount(detailProduct.title);

  await browsePage.getProductCards().last().scrollIntoViewIfNeeded();
  await browsePage.getProductCardByExactTitle(detailProduct.title).first().hover();
  await browsePage.filterByCategory(browseCategoryFilter);
  await browsePage.clearFilters();
  await browsePage.searchByTitle(browseSearchTitle);
  await browsePage.clearFilters();
  await productPage.navigateWithinApp(detailProduct.editUrlPath);
  await expect(productPage.getEditProductHeading()).toBeVisible();
  await browsePage.open();

  expect(await browsePage.getViewCount(detailProduct.title)).toBe(viewsBefore);
});

test('BRS-05 view count on refresh after refreshing the details page', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const productPage = new ProductPage(page);

  await browsePage.openProduct(detailProduct.title);
  await expect(page).toHaveURL(productDetailsPattern);
  const viewsBeforeRefresh = await productPage.getDetailViewCount();

  await page.reload();

  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  expect(await productPage.getDetailViewCount()).toBe(viewsBeforeRefresh + 1);
});

test('BRS-06 search by known title, part of a title and different letter case', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const {knownTitle, partialTitle, partialTitleExpectedTitles, differentCase} = browseSearchCases;

  for (const keyword of [knownTitle, partialTitle, differentCase]) {
    const expectedTitles = keyword === partialTitle ? partialTitleExpectedTitles : [knownTitle];
    await browsePage.searchByTitle(keyword);
    await expect.soft(browsePage.getProductCards(), keyword).toHaveCount(expectedTitles.length);
    for (const title of expectedTitles) {
      await expect.soft(browsePage.getProductCardByExactTitle(title), keyword).toBeVisible();
    }
    await browsePage.clearFilters();
  }
});

test('BRS-07 search with no match zzzzzz', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.searchByTitle(browseSearchCases.noMatch);

  await expect(browsePage.getNoProductsMessage()).toBeVisible();
  await expect(browsePage.getProductCards()).toHaveCount(0);
});

test('BRS-08 search with special characters percent, script and single space', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  for (const keyword of browseSearchCases.specialCharacters) {
    await browsePage.searchByTitle(keyword);
    await expect.soft(browsePage.getProductCards(), JSON.stringify(keyword)).toHaveCount(0);
    await expect.soft(browsePage.getNoProductsMessage(), JSON.stringify(keyword)).toBeVisible();
    await browsePage.clearFilters();
  }
});

test('BRS-09 filter by each category one at a time', async ({ page }) => {
  test.setTimeout(90000);
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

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
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.searchByTitle(browseCombinedKeyword);
  await browsePage.selectCategory(browseCombinedCategory);
  await browsePage.applyFilters();

  await browsePage.expectOnlyTitles([detailProduct.title]);
});

test('BRS-11 clear filters resets the browse list', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);

  await browsePage.filterByCategory(browseCategoryFilter);
  await expect(browsePage.getProductCards()).toHaveCount(1);

  await browsePage.clearFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseAfterClearCount);
  for (const title of Object.values(browseCategoryExpectations.Toys)) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('BRS-12 pagination is skipped when unavailable and load more reports timeout', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const paginationControls = page
    .getByRole('button', {name: /^(first|previous|next|last)$/i})
    .or(page.getByRole('link', {name: /^(first|previous|next|last)$/i}))
    .or(page.locator('[name*="page" i], [aria-label*="page size" i]'));

  expect(await paginationControls.count()).toBe(0);
  await browsePage.loadMore();
  await expect(browsePage.getToast()).toHaveText(loadMoreTimeoutMessage, {timeout: 10000});
});

test('BRS-13 sorting is skipped when no sort control is offered', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const sortControls = page.locator('[name*="sort" i], [aria-label*="sort" i], th[role="columnheader"]');

  await expect(browsePage.getSearchHeading()).toBeVisible();
  expect(await sortControls.count()).toBe(0);
});

test('BRS-14 product data matches between browse, My Products and details', async ({ page }) => {
  const browsePage = await BrowseProductsPage.openLoggedIn(page, baseUrl, validEmail, validPassword, protectedPattern);
  const productPage = new ProductPage(page);
  const title = comparedProduct.title;

  await browsePage.clearFilters();
  const myCard = productPage.getProductCardByExactTitle(title).first();
  const browseCard = browsePage.getProductCardByExactTitle(title).first();
  await expect(myCard).toBeVisible();
  await expect(browseCard).toBeVisible();
  expect(await browseCard.innerText()).toBe(await myCard.innerText());

  const viewsOnBrowse = await browsePage.getViewsFromCard(browseCard);
  await browseCard.getByText(title, {exact: true}).click();

  await expect(page).toHaveURL(productDetailsPattern);
  await expect.soft(productPage.getDetailTitle()).toHaveText(title);
  await expect.soft(productPage.getDetailCategories()).toContainText(comparedProduct.categories.join(', '));
  await expect.soft(productPage.getDetailPrice()).toContainText(`Purchase Price: $${comparedProduct.purchasePrice}`);
  await expect.soft(productPage.getDetailPrice()).toContainText(`Rent Price: $${comparedProduct.rentPrice} ${comparedProduct.rentDuration.toLowerCase()}`);
  await expect.soft(productPage.getDetailDescription()).toContainText(comparedProduct.description);
  expect(await productPage.getDetailViewCount()).toBe(viewsOnBrowse + 1);
});
