import { expect, test, type Page } from '@playwright/test';
import { BrowseProductsPage } from '../pages/BrowseProductsPage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage, type ProductFormData } from '../pages/ProductPage';
import testdata from '../utils/testdata.json';

const {
  baseUrl,
  browseAfterClearCount,
  browseBuyRange,
  browseCategoryFilter,
  browseExpectedCount,
  browseRentRange,
  browseSearchTitle,
  browseSeedTitles,
  categories,
  clearableRequiredProductFields,
  deleteBlockedMessage,
  deleteConfirmationMessage,
  deleteProductTitles,
  detailProduct,
  doubleClickProductTitle,
  duplicateProductTitle,
  expectedMyProductCount,
  invalidPurchasePrices,
  loadMoreTimeoutMessage,
  longProductDescription,
  longProductTitle,
  multiSelectCategories,
  myProductsSeedTitles,
  negativeRentPrice,
  nonNumericPrices,
  productAddedMessage,
  productCardOccurrencesPerProduct,
  rentedHistory,
  requiredProductFields,
  scriptMarker,
  seedUserProducts,
  specialProductText,
  updatedProduct,
  updatedSecondProductTitle,
  validEmail,
  validPassword,
  validProduct,
  validPurchasePrices,
} = testdata;

const addProductPathPattern = new RegExp(testdata.addProductPathPattern);
const editProductPathPattern = new RegExp(testdata.editProductPathPattern);
const productDetailsPathPattern = new RegExp(testdata.productDetailsPathPattern);
const protectedPagePattern = new RegExp(testdata.protectedPagePattern);
const [firstSeedProduct, secondSeedProduct] = seedUserProducts;
const updatedSecondProduct: ProductFormData = {...secondSeedProduct, title: updatedSecondProductTitle};

function repeatText(data: {value: string; repeat: number}) {
  return data.value.repeat(data.repeat);
}

function productWith(overrides: Partial<ProductFormData> = {}): ProductFormData {
  return { ...validProduct, ...overrides };
}

function pageUrl(urlPath: string) {
  return `${new URL(baseUrl).origin}${urlPath}`;
}

async function navigateWithinApp(page: Page, urlPath: string) {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, urlPath);
}

async function patchUserProducts(page: Page, updates: {id: number; data: Record<string, unknown>}[]) {
  await page.evaluate((changes) => {
    const key = 'persist:root';
    const root = JSON.parse(sessionStorage.getItem(key) || '{}');
    const products = JSON.parse(root.userProducts || '[]');
    for (const change of changes) {
      const product = products.find((item: {id: number}) => item.id === change.id);
      if (!product) {
        throw new Error(`Product ${change.id} not found`);
      }
      Object.assign(product, change.data);
    }
    root.userProducts = JSON.stringify(products);
    sessionStorage.setItem(key, JSON.stringify(root));
  }, updates);
  await page.goto(baseUrl);
  await navigateWithinApp(page, '/my-products');
  await expect(page).toHaveURL(protectedPagePattern);
}

async function openProductsPage(page: Page) {
  const loginPage = new LoginPage(page);
  await page.goto(baseUrl);
  await loginPage.login(validEmail, validPassword);
  await expect(page).toHaveURL(protectedPagePattern);
  return new ProductPage(page);
}

async function openBrowsePage(page: Page) {
  const productPage = await openProductsPage(page);
  const browsePage = new BrowseProductsPage(page);
  await browsePage.open();
  await expect(browsePage.getSearchHeading()).toBeVisible();
  return {productPage, browsePage};
}

async function expectProductCard(productPage: ProductPage, title: string, expectedText: string[]) {
  const card = productPage.getProductCard(title).first();
  await expect(card).toBeVisible();
  for (const text of expectedText) {
    await expect(card).toContainText(text);
  }
}

async function expectProductDetails(productPage: ProductPage, product: ProductFormData) {
  await expect(productPage.getDetailTitle()).toHaveText(product.title);
  await expect(productPage.getDetailCategories()).toContainText(product.categories.join(', '));
  await expect(productPage.getDetailPrice()).toContainText(`Purchase Price: $${product.purchasePrice}`);
  await expect(productPage.getDetailPrice()).toContainText(`Rent Price: $${product.rentPrice} ${product.rentDuration.toLowerCase()}`);
  await expect(productPage.getDetailDescription()).toHaveText(product.description);
}

async function expectStillOnForm(page: Page, productPage: ProductPage) {
  await expect(page).toHaveURL(addProductPathPattern);
  await expect(productPage.getAddProductHeading()).toBeVisible();
  await expect(productPage.getToast()).toHaveCount(0);
}

async function expectStillOnEdit(page: Page, productPage: ProductPage) {
  await expect(page).toHaveURL(editProductPathPattern);
  await expect(productPage.getEditProductHeading()).toBeVisible();
}

async function expectSaved(page: Page, productPage: ProductPage, title: string) {
  await expect(page).toHaveURL(protectedPagePattern);
  await expect(productPage.getToast()).toHaveText(productAddedMessage);
  await expect(productPage.getProductCard(title).first()).toBeVisible();
}

test('TC-PRD-01 create a product with valid data', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: 'Valid Product QA' });

  await productPage.createProduct(product);

  await expectSaved(page, productPage, product.title);
  await expectProductCard(productPage, product.title, [
    'Categories: Electronics',
    'Price: $100',
    'Rent: $10 daily',
    product.description,
  ]);
});

for (const category of categories) {
  test(`TC-PRD-02 create a product in category: ${category}`, async ({ page }) => {
    const productPage = await openProductsPage(page);
    const product = productWith({ title: `Category Product ${category}`, categories: [category] });

    await productPage.createProduct(product);

    await expectSaved(page, productPage, product.title);
    await expectProductCard(productPage, product.title, [`Categories: ${category}`]);
  });
}

test('TC-PRD-03 save multiple selected categories', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: 'Multi Category Product', categories: multiSelectCategories });

  await productPage.createProduct(product);

  await expectSaved(page, productPage, product.title);
  await expectProductCard(productPage, product.title, [`Categories: ${multiSelectCategories.join(', ')}`]);
});

test('TC-PRD-04 empty form shows a required message on every field', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.openAddProductForm();
  await productPage.submitProduct();

  for (const field of requiredProductFields) {
    await expect(productPage.getFieldError(field), `${field} error`).toBeVisible();
  }
  await expectStillOnForm(page, productPage);
});

for (const field of requiredProductFields) {
  test(`TC-PRD-04 omitting ${field} is rejected`, async ({ page }) => {
    const productPage = await openProductsPage(page);
    let overrides: Partial<ProductFormData> = { title: `Omit ${field} Product` };

    if (field === 'categories') overrides.categories = [];
    if (field === 'description') overrides.description = '';
    if (field === 'purchase_price') overrides.purchasePrice = '';
    if (field === 'rent_price') overrides.rentPrice = '';
    if (field === 'rent_duration_type') overrides.rentDuration = '';
    if (field === 'title') overrides.title = '';

    await productPage.createProduct(productWith(overrides));

    await expect(productPage.getFieldError(field)).toBeVisible();
    await expectStillOnForm(page, productPage);
  });
}

for (const price of invalidPurchasePrices) {
  test(`TC-PRD-05 purchase price ${price} is rejected`, async ({ page }) => {
    const productPage = await openProductsPage(page);
    const product = productWith({ title: `Invalid Price ${price}`, purchasePrice: price });

    await productPage.createProduct(product);

    await expect(productPage.getFieldError('purchase_price')).toBeVisible();
    await expectStillOnForm(page, productPage);
  });
}

for (const price of validPurchasePrices) {
  test(`TC-PRD-05 purchase price ${price} is accepted`, async ({ page }) => {
    const productPage = await openProductsPage(page);
    const product = productWith({ title: `Valid Price ${price}`, purchasePrice: price });

    await productPage.createProduct(product);

    await expectSaved(page, productPage, product.title);
    await expectProductCard(productPage, product.title, [`Price: $${price}`]);
  });
}

for (const price of nonNumericPrices) {
  test(`TC-PRD-06 non-numeric price ${price} is rejected`, async ({ page }) => {
    const productPage = await openProductsPage(page);
    const product = productWith({ title: `Non Numeric ${price}`, purchasePrice: price });

    await productPage.createProduct(product);

    await expect(productPage.getFieldError('purchase_price')).toBeVisible();
    await expectStillOnForm(page, productPage);
  });
}

test('TC-PRD-07 rent price without period is rejected', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: 'Rent Price No Period', rentDuration: '' });

  await productPage.createProduct(product);

  await expect(productPage.getFieldError('rent_duration_type')).toBeVisible();
  await expectStillOnForm(page, productPage);
});

test('TC-PRD-07 period without rent price is rejected', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: 'Period No Rent Price', rentPrice: '' });

  await productPage.createProduct(product);

  await expect(productPage.getFieldError('rent_price')).toBeVisible();
  await expectStillOnForm(page, productPage);
});

test('TC-PRD-07 negative rent price is rejected', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: 'Negative Rent Price', rentPrice: negativeRentPrice });

  await productPage.createProduct(product);

  await expect(productPage.getFieldError('rent_price')).toBeVisible();
  await expectStillOnForm(page, productPage);
});

test('TC-PRD-08 very long title and description are handled without layout break', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({
    title: repeatText(longProductTitle),
    description: repeatText(longProductDescription),
  });

  await productPage.createProduct(product);

  await expectSaved(page, productPage, product.title);
  await expectProductCard(productPage, product.title, [repeatText(longProductTitle), repeatText(longProductDescription)]);
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
});

test('TC-PRD-09 special characters and script tags are saved as plain text', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const dialogs: string[] = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });
  const product = productWith({
    title: specialProductText,
    description: specialProductText,
  });

  await productPage.createProduct(product);

  await expectSaved(page, productPage, product.title);
  await expectProductCard(productPage, product.title, [specialProductText]);
  expect(dialogs).toEqual([]);
  const injectedScripts = await page.locator('script').evaluateAll(
    (nodes, marker) => nodes.filter((node) => node.textContent?.includes(marker)).length,
    scriptMarker
  );
  expect(injectedScripts).toBe(0);
});

test('TC-PRD-10 duplicate title creates and displays both products', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: duplicateProductTitle });

  await productPage.createProduct(product);
  await productPage.createProduct(product);

  await expect(page).toHaveURL(protectedPagePattern);
  await expect(productPage.getProductCard(product.title)).toHaveCount(productCardOccurrencesPerProduct * 2);
});

test('TC-PRD-11 double click on Submit creates only one product', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const product = productWith({ title: doubleClickProductTitle });

  await productPage.openAddProductForm();
  await productPage.fillProductForm(product);
  await productPage.getSubmitProductButton().dblclick();
  await page.getByText('My Products', { exact: true }).click();

  await expect(productPage.getProductCard(product.title)).toHaveCount(productCardOccurrencesPerProduct);
});

test('TC-PRD-12 My Products lists only my products', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await expect.soft(productPage.getProductCards()).toHaveCount(expectedMyProductCount);
  for (const title of myProductsSeedTitles) {
    await expect.soft(productPage.getProductCard(title)).toHaveCount(1);
  }
  await expect.soft(productPage.getProductCard(detailProduct.title)).toHaveCount(0);
});

test('TC-PRD-13 product details page shows the saved product data', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await page.getByText('Browse Products', { exact: true }).click();
  await productPage.openProductDetails(detailProduct.title);

  await expect(page).toHaveURL(productDetailsPathPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expect(productPage.getDetailTitle()).toHaveText(detailProduct.title);
  await expect(productPage.getDetailCategories()).toContainText(detailProduct.categories.join(', '));
  await expect(productPage.getDetailPrice()).toContainText(`Purchase Price: $${detailProduct.purchasePrice}`);
  await expect(productPage.getDetailPrice()).toContainText(`Rent Price: $${detailProduct.rentPrice} ${detailProduct.rentDuration}`);
  await expect(productPage.getDetailDescription()).toHaveText(detailProduct.description);
  await expect(productPage.getDetailViews()).toHaveText(`Views: ${detailProduct.views}`);
});

test('TC-PRD-14 product opened by valid direct URL loads', async ({ page }) => {
  const productPage = new ProductPage(page);

  await page.goto(pageUrl(detailProduct.detailUrlPath));

  await expect(page).toHaveURL(pageUrl(detailProduct.detailUrlPath));
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expect(productPage.getDetailTitle()).toHaveText(detailProduct.title);
});

test('TC-PRD-15 product opened by invalid direct URL shows not found', async ({ page }) => {
  const productPage = new ProductPage(page);

  await page.goto(pageUrl(detailProduct.invalidDetailUrlPath));

  await expect(page).toHaveURL(pageUrl(detailProduct.invalidDetailUrlPath));
  await expect(productPage.getToast()).toContainText(detailProduct.notFoundMessage);
  await expect(page.locator('body')).not.toContainText('404');
});

// Update product test cases begin

test('TC-PRD-16 edit every field and changes persist in My Products, browse list and details', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.openEditProduct(firstSeedProduct.title);
  await expect(productPage.getEditProductHeading()).toBeVisible();
  await productPage.fillEditForm(updatedProduct);
  await productPage.getUpdateProductButton().click();

  await page.getByText('My Products', { exact: true }).click();
  const cardText = [
    `Categories: ${updatedProduct.categories.join(', ')}`,
    `Price: $${updatedProduct.purchasePrice}`,
    `Rent: $${updatedProduct.rentPrice} ${updatedProduct.rentDuration.toLowerCase()}`,
    updatedProduct.description,
  ];
  await expectProductCard(productPage, updatedProduct.title, cardText);
  await expect(productPage.getProductCardByExactTitle(updatedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);

  await page.getByText('Browse Products', { exact: true }).click();
  await expectProductCard(productPage, updatedProduct.title, cardText);

  await productPage.openProductDetails(updatedProduct.title);
  await expect(page).toHaveURL(productDetailsPathPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await expectProductDetails(productPage, updatedProduct);
});

test('TC-PRD-17 edit page pre-fills all saved values', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.openEditProduct(firstSeedProduct.title);

  await expectStillOnEdit(page, productPage);
  await expect(productPage.getProductTitleInput()).toHaveValue(firstSeedProduct.title);
  for (const category of firstSeedProduct.categories) {
    await expect(productPage.getCategoriesDropdown()).toContainText(category);
  }
  await expect(productPage.getDescriptionInput()).toHaveValue(firstSeedProduct.description);
  await expect(productPage.getPurchasePriceInput()).toHaveValue(firstSeedProduct.purchasePrice);
  await expect(productPage.getRentPriceInput()).toHaveValue(firstSeedProduct.rentPrice);
  await expect(productPage.getRentDurationDropdown()).toContainText(firstSeedProduct.rentDuration);
});

test('TC-PRD-18 edit saves to the right product only', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.openEditProduct(secondSeedProduct.title);
  await expect(productPage.getProductTitleInput()).toHaveValue(secondSeedProduct.title);
  await productPage.fillEditForm(updatedSecondProduct);
  await productPage.getUpdateProductButton().click();

  await page.getByText('My Products', { exact: true }).click();
  await expect(productPage.getProductCardByExactTitle(updatedSecondProductTitle)).toHaveCount(productCardOccurrencesPerProduct);
  await expect(productPage.getProductCardByExactTitle(secondSeedProduct.title)).toHaveCount(0);
  await expectProductCard(productPage, firstSeedProduct.title, [
    `Categories: ${firstSeedProduct.categories.join(', ')}`,
    `Price: $${firstSeedProduct.purchasePrice}`,
    `Rent: $${firstSeedProduct.rentPrice} ${firstSeedProduct.rentDuration.toLowerCase()}`,
    firstSeedProduct.description,
  ]);
});

test('TC-PRD-19 edit applies the same required-field validation as create', async ({ page }) => {
  const productPage = await openProductsPage(page);

  for (const field of clearableRequiredProductFields) {
    await page.getByText('My Products', { exact: true }).click();
    await productPage.openEditProduct(firstSeedProduct.title);
    await productPage.clearProductField(field);
    await productPage.getUpdateProductButton().click();

    await expect.soft(productPage.getFieldError(field), `${field} error`).toBeVisible();
    await expect.soft(page).toHaveURL(editProductPathPattern);
    await expect.soft(productPage.getEditProductHeading()).toBeVisible();
  }
});

test('TC-PRD-20 edit rejects zero and negative prices like create', async ({ page }) => {
  const productPage = await openProductsPage(page);

  for (const price of invalidPurchasePrices) {
    await page.getByText('My Products', { exact: true }).click();
    await productPage.openEditProduct(firstSeedProduct.title);
    await productPage.getPurchasePriceInput().fill(price);
    await productPage.getUpdateProductButton().click();

    await expect(productPage.getFieldError('purchase_price'), `purchase price ${price} error`).toBeVisible();
    await expectStillOnEdit(page, productPage);
  }

  for (const price of invalidPurchasePrices) {
    await page.getByText('My Products', { exact: true }).click();
    await productPage.openEditProduct(firstSeedProduct.title);
    await productPage.getRentPriceInput().fill(price);
    await productPage.getUpdateProductButton().click();

    await expect(productPage.getFieldError('rent_price'), `rent price ${price} error`).toBeVisible();
    await expectStillOnEdit(page, productPage);
  }
});

test('TC-PRD-21 cancelling an edit leaves the saved values unchanged', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.openEditProduct(firstSeedProduct.title);
  await productPage.getProductTitleInput().fill('Cancelled Edit Title');
  await page.getByText('My Products', { exact: true }).click();

  await expect(productPage.getProductCard('Cancelled Edit Title')).toHaveCount(0);
  await expectProductCard(productPage, firstSeedProduct.title, [
    firstSeedProduct.title,
    `Categories: ${firstSeedProduct.categories.join(', ')}`,
    `Price: $${firstSeedProduct.purchasePrice}`,
    `Rent: $${firstSeedProduct.rentPrice} ${firstSeedProduct.rentDuration.toLowerCase()}`,
    firstSeedProduct.description,
  ]);
});

test('TC-PRD-22 delete confirmation removes the product from My Products and Browse Products', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await page.getByText('Browse Products', { exact: true }).click();
  await expect.soft(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(1);
  await page.getByText('My Products', { exact: true }).click();

  await productPage.openDeleteConfirmation(firstSeedProduct.title);
  await expect(productPage.getDeleteModal()).toBeVisible();
  await expect(productPage.getDeleteConfirmationMessage()).toHaveText(deleteConfirmationMessage);
  await productPage.confirmDelete();

  await expect(productPage.getDeleteModal()).toBeHidden();
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);
  await page.getByText('Browse Products', { exact: true }).click();
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);
});

test('TC-PRD-23 cancelling delete keeps the product', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.openDeleteConfirmation(firstSeedProduct.title);
  await expect(productPage.getDeleteModal()).toBeVisible();
  await productPage.cancelDelete();

  await expect(productPage.getDeleteModal()).toBeHidden();
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
});

test('TC-PRD-24 deleting the middle product removes only that product', async ({ page }) => {
  const productPage = await openProductsPage(page);
  const [firstExtraTitle, middleTitle, lastExtraTitle] = deleteProductTitles;

  for (const title of deleteProductTitles) {
    await productPage.createProduct(productWith({ title }));
  }

  await page.getByText('My Products', { exact: true }).click();
  await productPage.deleteProduct(middleTitle);

  await expect(productPage.getProductCardByExactTitle(middleTitle)).toHaveCount(0);
  for (const title of [firstExtraTitle, lastExtraTitle, firstSeedProduct.title, secondSeedProduct.title]) {
    await expect(productPage.getProductCardByExactTitle(title)).toHaveCount(productCardOccurrencesPerProduct);
  }
});

test('TC-PRD-25 deleted product old URL shows not found', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await productPage.deleteProduct(firstSeedProduct.title);
  await navigateWithinApp(page, `/product-details/${firstSeedProduct.id}`);

  await expect(page).toHaveURL(protectedPagePattern);
  await expect(productPage.getToast()).toContainText(detailProduct.notFoundMessage);
  await expect(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(0);
});

test('TC-PRD-26 deleting a sold product is blocked', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await patchUserProducts(page, [{id: firstSeedProduct.id, data: {is_purchased: true}}]);
  await productPage.deleteProduct(firstSeedProduct.title);

  await expect.soft(productPage.getProductCardByExactTitle(firstSeedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
  await expect.soft(productPage.getToast()).toContainText(deleteBlockedMessage);
});

test('TC-PRD-27 deleting a rented product is blocked', async ({ page }) => {
  const productPage = await openProductsPage(page);

  await patchUserProducts(page, [{id: secondSeedProduct.id, data: {rent_history: rentedHistory}}]);
  await productPage.deleteProduct(secondSeedProduct.title);

  await expect.soft(productPage.getProductCardByExactTitle(secondSeedProduct.title)).toHaveCount(productCardOccurrencesPerProduct);
  await expect.soft(productPage.getToast()).toContainText(deleteBlockedMessage);
});

test('TC-PRD-28 browse page lists the seeded products', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);

  await expect(browsePage.getProductCards()).toHaveCount(browseExpectedCount);
  expect(await browsePage.getProductTitles()).toEqual(browseSeedTitles);
});

test('TC-PRD-29 search filters products by title', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);

  await browsePage.searchByTitle(browseSearchTitle);

  await expect(browsePage.getProductCards()).toHaveCount(1);
  await expect(browsePage.getProductCardByExactTitle(browseSearchTitle)).toBeVisible();
});

test('TC-PRD-30 category filter shows only matching products', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);

  await browsePage.filterByCategory(browseCategoryFilter);

  await expect(browsePage.getProductCards()).toHaveCount(1);
  await expect(browsePage.getProductCardByExactTitle('Ikea couch')).toBeVisible();
});

test('TC-PRD-31 buy price filter shows only products in range', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);

  await browsePage.setBuyRange(browseBuyRange.min, browseBuyRange.max);
  await browsePage.applyFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseBuyRange.expectedTitles.length);
  for (const title of browseBuyRange.expectedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('TC-PRD-32 rent filter and duration show only matching products', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);

  await browsePage.setRentRange(browseRentRange.min, browseRentRange.max, browseRentRange.duration);
  await browsePage.applyFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseRentRange.expectedTitles.length);
  for (const title of browseRentRange.expectedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('TC-PRD-33 clearing filters restores all products', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);

  await browsePage.filterByCategory(browseCategoryFilter);
  await expect(browsePage.getProductCards()).toHaveCount(1);

  await browsePage.clearFilters();

  await expect(browsePage.getProductCards()).toHaveCount(browseAfterClearCount);
  for (const title of browseSeedTitles) {
    await expect(browsePage.getProductCardByExactTitle(title)).toBeVisible();
  }
});

test('TC-PRD-34 load more reports timeout and adds no products', async ({ page }) => {
  const {browsePage} = await openBrowsePage(page);
  const initialCount = await browsePage.getProductCards().count();

  await browsePage.loadMore();

  await expect(browsePage.getToast()).toHaveText(loadMoreTimeoutMessage, {timeout: 10000});
  expect(await browsePage.getProductCards().count()).toBe(initialCount);
});

test('TC-PRD-35 opening details increments the browse view count', async ({ page }) => {
  const {productPage, browsePage} = await openBrowsePage(page);
  const title = detailProduct.title;
  const viewsBefore = await browsePage.getViewCount(title);

  await browsePage.openProduct(title);

  await expect(page).toHaveURL(productDetailsPathPattern);
  await expect(productPage.getProductDetailsHeading()).toBeVisible();
  await browsePage.open();
  expect(await browsePage.getViewCount(title)).toBe(viewsBefore + 1);
});
