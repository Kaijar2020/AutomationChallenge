import {expect, Page, Locator} from "@playwright/test";
import {BasePage} from "./BasePage";

export class LoginPage extends BasePage {

    private emailInput:Locator;
    private signInbtn:Locator;
    private passwordInput:Locator;
    private signUpLink:Locator;


    constructor(page:Page){ 
        super(page);
        this.emailInput = page.locator('input[name="email"]');
        this.passwordInput = page.locator('input[name="password"]');
        this.signInbtn = page.getByRole('button', {name: 'Sign In'});
        this.signUpLink = page.getByRole('link', {name: 'Sign Up'});
    }

    static async openAt(page: Page, baseUrl: string): Promise<LoginPage> {
        const loginPage = new LoginPage(page);
        await loginPage.open(baseUrl);
        return loginPage;
    }

    getEmailInput(): Locator {
        return this.emailInput;
    }

    getPasswordInput(): Locator {
        return this.passwordInput;
    }

    getSignInButton(): Locator {
        return this.signInbtn;
    }

    getSignUpLink(): Locator {
        return this.signUpLink;
    }

    getEmailError(): Locator {
        return this.page.locator('.field').filter({has: this.emailInput}).locator('.ui.pointing.prompt.label');
    }

    getPasswordError(): Locator {
        return this.page.locator('.field').filter({has: this.passwordInput}).locator('.ui.pointing.prompt.label');
    }

    getErrorMessage(): Locator {
        return this.page.locator('.Toastify__toast');
    }

    async open(baseUrl: string) {
        await this.page.goto(baseUrl);
    }

    async submit() {
        await this.signInbtn.click();
    }

    async login(email: string, password: string) {
        await this.emailInput.fill(email);
        await this.passwordInput.fill(password);
        await this.signInbtn.click();
    }

    async loginAs(baseUrl: string, email: string, password: string, protectedPattern: RegExp) {
        await this.open(baseUrl);
        await this.login(email, password);
        await expect(this.page).toHaveURL(protectedPattern);
    }

    async expectLoginForm(loginPagePattern: RegExp) {
        await expect(this.page).toHaveURL(loginPagePattern);
        await expect(this.signInbtn).toBeVisible();
    }

    async expectProtectedPage(protectedPattern: RegExp, heading: string) {
        await expect(this.page).toHaveURL(protectedPattern);
        await expect(this.page.getByText(heading, {exact: true})).toBeVisible();
    }

    async logout() {
        await this.page.getByText('Logout', {exact: true}).click();
        await this.page.getByRole('button', {name: 'Yes I am sure!'}).click();
    }

}
