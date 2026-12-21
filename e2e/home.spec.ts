import { test, expect } from "@playwright/test";
import { AUTH_FILE, createPost, deletePost } from "./helpers";

test.describe("Home page", () => {
  test("shows the navbar and the signed-out sidebar", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("link", { name: "Postfire" })).toBeVisible();

    const sidebar = page.getByRole("complementary");
    await expect(sidebar.getByRole("link", { name: "Create" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(
      sidebar.getByRole("link", { name: "Register now" })
    ).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Login" })).toBeVisible();
  });

  test("sends signed-out visitors to sign in when they try to post", async ({
    page,
  }) => {
    await page.goto("/post/create");
    await expect(page).toHaveURL("/signin");
  });
});

test.describe("Home page posts", () => {
  test.use({ storageState: AUTH_FILE });

  let post: Awaited<ReturnType<typeof createPost>>;

  test.beforeEach(async ({ request }) => {
    post = await createPost(request);
  });

  test.afterEach(async ({ request }) => {
    await deletePost(request, post.id);
  });

  test("lists a post and opens it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: post.title }).click();

    await expect(page).toHaveURL(`/post/${post.id}`);
    await expect(
      page.getByRole("heading", { name: post.title })
    ).toBeVisible();
    await expect(page.locator("#post-content")).toHaveText(post.content);
  });
});
