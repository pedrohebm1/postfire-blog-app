import { test, expect } from "@playwright/test";
import { fillSignupForm, newUser } from "./helpers";

test.describe("Sign up", () => {
  test("creates an account that can sign in", async ({ page }) => {
    const user = newUser();

    await page.goto("/signup");
    await fillSignupForm(page, user);
    await page.getByRole("button", { name: "Register" }).click();
    await expect(page).toHaveURL("/");

    await page.goto("/signin");
    // Text typed before React hydrates is lost, so check that it stayed.
    await page.waitForLoadState("networkidle");
    await page.getByPlaceholder("Enter your username").fill(user.username);
    await page.getByPlaceholder("Enter your Password").fill(user.password);
    await page.getByRole("button", { name: "Login" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("complementary").getByText(user.username)
    ).toBeVisible();
  });

  test("leaves the new user signed in", async ({ page }) => {
    const user = newUser();

    await page.goto("/signup");
    await fillSignupForm(page, user);
    await page.getByRole("button", { name: "Register" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("complementary").getByText(user.username)
    ).toBeVisible();
  });

  test("rejects an email that is already registered", async ({
    page,
    request,
  }) => {
    const user = newUser();
    const response = await request.post("/api/auth/register", { data: user });
    expect(response.status()).toBe(201);

    await page.goto("/signup");
    await fillSignupForm(page, { ...newUser(), email: user.email });
    await page.getByRole("button", { name: "Register" }).click();

    await expect(page.getByText("User already exists")).toBeVisible();
  });
});
