import {expect, Page, Locator} from "@playwright/test";
import {BasePage} from "./BasePage";
import {LoginPage} from "./LoginPage";

export interface ProductFormData {
    title: string;
    categories: string[];
    description: string;
    purchasePrice: string;
    rentPrice: string;
    rentDuration: string;
}

export class ProductPage extends BasePage {

    private searchHeading:Locator;
    private titleInput:Locator;
    private categoryDropdown:Locator;
    private buyFilterCheckbox:Locator;
    private buyFilterLabel:Locator;
    private rentFilterCheckbox:Locator;
    private rentFilterLabel:Locator;
    private clearButton:Locator;
    private filterButton:Locator;
    private productCards:Locator;
    private loadMoreButton:Locator;
    private addProductButton:Locator;
    private addProductHeading:Locator;
    private productTitleInput:Locator;
    private categoriesDropdown:Locator;
    private descriptionInput:Locator;
    private purchasePriceInput:Locator;
    private rentPriceInput:Locator;
    private rentDurationDropdown:Locator;
    private submitProductButton:Locator;
    private deleteModal:Locator;
    private deleteConfirmationMessage:Locator;
    private cancelDeleteButton:Locator;
    private confirmDeleteButton:Locator;
    private toast:Locator;
    private editProductHeading:Locator;
    private productDetailsHeading:Locator;
    private detailTitle:Locator;
    private detailViews:Locator;
    private detailCategories:Locator;
    private detailPrice:Locator;
    private detailDescription:Locator;


    constructor(page:Page){
        super(page);
        this.searchHeading = page.getByRole('heading', {name: 'SEARCH'});
        this.titleInput = page.locator('input[name="title"]');
        this.categoryDropdown = page.locator('[name="category"][role="listbox"]');
        this.buyFilterCheckbox = page.locator('input[name="is_buy_filter_turned_on"]');
        this.buyFilterLabel = page.getByText('Buy Filters', {exact: true});
        this.rentFilterCheckbox = page.locator('input[name="is_rent_filter_turned_on"]');
        this.rentFilterLabel = page.getByText('Rent Filters', {exact: true});
        this.clearButton = page.getByRole('button', {name: 'Clear'});
        this.filterButton = page.getByRole('button', {name: 'Filter'});
        this.productCards = page.locator('.ui.container').filter({has: page.getByText(/^Categories:/)});
        this.loadMoreButton = page.getByRole('button', {name: 'Load More'});
        this.addProductButton = page.getByRole('button', {name: 'Add Product'});
        this.addProductHeading = page.getByRole('heading', {name: 'ADD PRODUCT'});
        this.productTitleInput = page.locator('input[name="title"]');
        this.categoriesDropdown = page.locator('[name="categories"][role="listbox"]');
        this.descriptionInput = page.locator('textarea[name="description"]');
        this.purchasePriceInput = page.locator('input[name="purchase_price"]');
        this.rentPriceInput = page.locator('input[name="rent_price"]');
        this.rentDurationDropdown = page.locator('[name="rent_duration_type"][role="listbox"]');
        this.submitProductButton = page.getByRole('button', {name: 'Add Product'});
        this.deleteModal = page.locator('.ui.modal');
        this.deleteConfirmationMessage = this.deleteModal.locator('.description');
        this.cancelDeleteButton = this.deleteModal.getByRole('button', {name: 'Cancel'});
        this.confirmDeleteButton = this.deleteModal.getByRole('button', {name: 'Yes, delete'});
        this.toast = page.locator('.Toastify__toast');
        this.editProductHeading = page.getByRole('heading', {name: 'EDIT PRODUCT'});
        this.productDetailsHeading = page.getByRole('heading', {name: 'PRODUCT DETAILS'});
        this.detailTitle = page.locator('.sc-bBHHxi');
        this.detailViews = page.getByText(/^Views:/);
        this.detailCategories = page.getByText(/^Categories:/);
        this.detailPrice = page.getByText(/^Purchase Price:/);
        this.detailDescription = page.locator('.sc-AjmGg');
    }

    static async openLoggedIn(
        page: Page,
        baseUrl: string,
        email: string,
        password: string,
        protectedPattern: RegExp
    ): Promise<ProductPage> {
        const loginPage = new LoginPage(page);
        await loginPage.loginAs(baseUrl, email, password, protectedPattern);
        return new ProductPage(page);
    }

    static productWith(validProduct: ProductFormData, overrides: Partial<ProductFormData> = {}): ProductFormData {
        return {...validProduct, ...overrides};
    }

    static repeatText(data: {value: string; repeat: number}): string {
        return data.value.repeat(data.repeat);
    }

    getSearchHeading(): Locator {
        return this.searchHeading;
    }

    getTitleInput(): Locator {
        return this.titleInput;
    }

    getCategoryDropdown(): Locator {
        return this.categoryDropdown;
    }

    getCategoryOption(category: string): Locator {
        return this.categoryDropdown.getByRole('option', {name: category, exact: true});
    }

    getBuyFilterCheckbox(): Locator {
        return this.buyFilterCheckbox;
    }

    getBuyFilterLabel(): Locator {
        return this.buyFilterLabel;
    }

    getRentFilterCheckbox(): Locator {
        return this.rentFilterCheckbox;
    }

    getRentFilterLabel(): Locator {
        return this.rentFilterLabel;
    }

    getClearButton(): Locator {
        return this.clearButton;
    }

    getFilterButton(): Locator {
        return this.filterButton;
    }

    getProductCards(): Locator {
        return this.productCards;
    }

    getProductCard(title: string): Locator {
        return this.productCards.filter({hasText: title});
    }

    getProductCardByExactTitle(title: string): Locator {
        return this.productCards.filter({has: this.page.getByText(title, {exact: true})});
    }

    getDeleteButton(title: string): Locator {
        return this.getProductCardByExactTitle(title).first().locator('button.ui.icon.button');
    }

    getDeleteModal(): Locator {
        return this.deleteModal;
    }

    getDeleteConfirmationMessage(): Locator {
        return this.deleteConfirmationMessage;
    }

    getCancelDeleteButton(): Locator {
        return this.cancelDeleteButton;
    }

    getConfirmDeleteButton(): Locator {
        return this.confirmDeleteButton;
    }

    getLoadMoreButton(): Locator {
        return this.loadMoreButton;
    }

    getAddProductButton(): Locator {
        return this.addProductButton;
    }

    getAddProductHeading(): Locator {
        return this.addProductHeading;
    }

    getProductTitleInput(): Locator {
        return this.productTitleInput;
    }

    getCategoriesDropdown(): Locator {
        return this.categoriesDropdown;
    }

    getProductCategoryOption(category: string): Locator {
        return this.categoriesDropdown.getByRole('option', {name: category, exact: true});
    }

    getDescriptionInput(): Locator {
        return this.descriptionInput;
    }

    getPurchasePriceInput(): Locator {
        return this.purchasePriceInput;
    }

    getRentPriceInput(): Locator {
        return this.rentPriceInput;
    }

    getRentDurationDropdown(): Locator {
        return this.rentDurationDropdown;
    }

    getRentDurationOption(duration: string): Locator {
        return this.rentDurationDropdown.getByRole('option', {name: duration, exact: true});
    }

    getSubmitProductButton(): Locator {
        return this.submitProductButton;
    }

    getToast(): Locator {
        return this.toast;
    }

    getEditProductHeading(): Locator {
        return this.editProductHeading;
    }

    getUpdateProductButton(): Locator {
        return this.submitProductButton;
    }

    getProductDetailsHeading(): Locator {
        return this.productDetailsHeading;
    }

    getDetailTitle(): Locator {
        return this.detailTitle;
    }

    getDetailViews(): Locator {
        return this.detailViews;
    }

    async getDetailViewCount(): Promise<number> {
        return BasePage.parseViews(await this.detailViews.innerText());
    }

    getDetailCategories(): Locator {
        return this.detailCategories;
    }

    getDetailPrice(): Locator {
        return this.detailPrice;
    }

    getDetailDescription(): Locator {
        return this.detailDescription;
    }

    getFieldError(field: string): Locator {
        let target:Locator;
        if (field === 'title') {
            target = this.productTitleInput;
        } else if (field === 'categories') {
            target = this.categoriesDropdown;
        } else if (field === 'description') {
            target = this.descriptionInput;
        } else if (field === 'purchase_price') {
            target = this.purchasePriceInput;
        } else if (field === 'rent_price') {
            target = this.rentPriceInput;
        } else if (field === 'rent_duration_type') {
            target = this.rentDurationDropdown;
        } else {
            throw new Error(`Unknown field: ${field}`);
        }
        return this.page.locator('.field').filter({has: target}).locator('.ui.pointing.prompt.label');
    }

    async selectCategory(category: string) {
        await this.categoryDropdown.click();
        await this.getCategoryOption(category).click();
    }

    async setBuyFilter(checked: boolean) {
        if (await this.buyFilterCheckbox.isChecked() !== checked) {
            await this.buyFilterLabel.click();
        }
    }

    async setRentFilter(checked: boolean) {
        if (await this.rentFilterCheckbox.isChecked() !== checked) {
            await this.rentFilterLabel.click();
        }
    }

    async filter() {
        await this.filterButton.click();
    }

    async clear() {
        await this.clearButton.click();
    }

    async loadMore() {
        await this.loadMoreButton.click();
    }

    async openAddProductForm() {
        await this.addProductButton.click();
    }

    async selectProductCategory(category: string) {
        await this.categoriesDropdown.click();
        await this.getProductCategoryOption(category).click();
        await this.page.keyboard.press('Escape');
    }

    async selectRentDuration(duration: string) {
        await this.rentDurationDropdown.click();
        await this.getRentDurationOption(duration).click();
    }

    async submitProduct() {
        await this.submitProductButton.click();
    }

    async fillProductForm(product: ProductFormData) {
        await this.productTitleInput.fill(product.title);
        await this.descriptionInput.fill(product.description);
        await this.purchasePriceInput.fill(product.purchasePrice);
        await this.rentPriceInput.fill(product.rentPrice);
        for (const category of product.categories) {
            await this.selectProductCategory(category);
        }
        if (product.rentDuration) {
            await this.selectRentDuration(product.rentDuration);
        }
    }

    async createProduct(product: ProductFormData) {
        await this.openAddProductForm();
        await this.fillProductForm(product);
        await this.submitProduct();
    }

    async clearProductCategories() {
        const deleteIcons = this.categoriesDropdown.locator('a.ui.label .delete.icon');
        while (await deleteIcons.count()) {
            await deleteIcons.first().click();
        }
    }

    async setProductCategories(categories: string[]) {
        await this.clearProductCategories();
        for (const category of categories) {
            await this.selectProductCategory(category);
        }
    }

    async fillEditForm(product: ProductFormData) {
        await this.productTitleInput.fill(product.title);
        await this.setProductCategories(product.categories);
        await this.descriptionInput.fill(product.description);
        await this.purchasePriceInput.fill(product.purchasePrice);
        await this.rentPriceInput.fill(product.rentPrice);
        await this.selectRentDuration(product.rentDuration);
    }

    async clearProductField(field: string) {
        if (field === 'title') {
            await this.productTitleInput.fill('');
        } else if (field === 'categories') {
            await this.clearProductCategories();
        } else if (field === 'description') {
            await this.descriptionInput.fill('');
        } else if (field === 'purchase_price') {
            await this.purchasePriceInput.fill('');
        } else if (field === 'rent_price') {
            await this.rentPriceInput.fill('');
        } else {
            throw new Error(`Unknown field: ${field}`);
        }
    }

    async openEditProduct(title: string) {
        await this.getProductCard(title).first().getByText(title, {exact: true}).click();
    }

    async openProductDetails(title: string) {
        await this.getProductCard(title).first().getByText(title, {exact: true}).click();
    }

    async openDeleteConfirmation(title: string) {
        await this.getDeleteButton(title).click();
    }

    async confirmDelete() {
        await this.confirmDeleteButton.click();
    }

    async cancelDelete() {
        await this.cancelDeleteButton.click();
    }

    async deleteProduct(title: string) {
        await this.openDeleteConfirmation(title);
        await this.confirmDelete();
    }

    async patchUserProducts(updates: {id: number; data: Record<string, unknown>}[], baseUrl: string, protectedPattern: RegExp) {
        await this.page.evaluate((changes) => {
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
        await this.page.goto(baseUrl);
        await this.navigateWithinApp('/my-products');
        await expect(this.page).toHaveURL(protectedPattern);
    }

    async expectProductCard(title: string, expectedText: string[]) {
        const card = this.getProductCard(title).first();
        await expect(card).toBeVisible();
        for (const text of expectedText) {
            await expect(card).toContainText(text);
        }
    }

    async expectProductDetails(product: ProductFormData) {
        await expect(this.getDetailTitle()).toHaveText(product.title);
        await expect(this.getDetailCategories()).toContainText(product.categories.join(', '));
        await expect(this.getDetailPrice()).toContainText(`Purchase Price: $${product.purchasePrice}`);
        await expect(this.getDetailPrice()).toContainText(`Rent Price: $${product.rentPrice} ${product.rentDuration.toLowerCase()}`);
        await expect(this.getDetailDescription()).toHaveText(product.description);
    }

    async expectStillOnForm(addProductPattern: RegExp) {
        await expect(this.page).toHaveURL(addProductPattern);
        await expect(this.getAddProductHeading()).toBeVisible();
        await expect(this.getToast()).toHaveCount(0);
    }

    async expectStillOnEdit(editProductPattern: RegExp) {
        await expect(this.page).toHaveURL(editProductPattern);
        await expect(this.getEditProductHeading()).toBeVisible();
    }

    async expectSaved(protectedPattern: RegExp, productAddedMessage: string, title: string) {
        await expect(this.page).toHaveURL(protectedPattern);
        await expect(this.getToast()).toHaveText(productAddedMessage);
        await expect(this.getProductCard(title).first()).toBeVisible();
    }

}
