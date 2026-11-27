import {Page, Locator} from "@playwright/test";

export class LoginPage {

    private page:Page;
    private emailInput:Locator;
    private signInbtn:Locator;
    private passwordInput:Locator;
    private signUpLink:Locator;


    constructor(page:Page){ 
        this.page = page;
        this.emailInput = page.locator('input[name="email"]');
        this.passwordInput = page.locator('input[name="password"]');
        this.signInbtn = page.getByRole('button', {name: 'Sign In'});
        this.signUpLink = page.getByRole('link', {name: 'Sign Up'});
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

    async submit() {
        await this.signInbtn.click();
    }

    async login(email: string, password: string) {
        await this.emailInput.fill(email);
        await this.passwordInput.fill(password);
        await this.signInbtn.click();
    }

}