import { test, expect, type Page } from "@playwright/test";
import { AUTH_FILE, createPost, deletePost, newPost } from "./helpers";

test.use({ storageState: AUTH_FILE });

test.describe("Create post", () => {
  const createdIds: number[] = [];

  test.afterEach(async ({ request }) => {
    for (const id of createdIds.splice(0)) await deletePost(request, id);
  });

  async function writePost(page: Page, post: ReturnType<typeof newPost>) {
    await page.getByPlaceholder("What’s your story called?").fill(post.title);
    await page
      .getByPlaceholder("Give a sneak peek of what’s inside...")
      .fill(post.summary);

    // Lexical is not a normal input: focus it and use the keyboard.
    const editor = page.locator("[contenteditable='true']");
    await editor.click();
    await page.keyboard.type(post.content);
    await expect(editor).toHaveText(post.content);
  }

  async function submit(page: Page) {
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page).toHaveURL(/\/post\/\d+$/);
    createdIds.push(Number(page.url().split("/").pop()));
  }

  test("publishes a post and shows it on the home page", async ({ page }) => {
    const post = newPost();

    await page.goto("/post/create");
    await writePost(page, post);
    await submit(page);

    await expect(
      page.getByRole("heading", { name: post.title })
    ).toBeVisible();
    await expect(page.locator("#post-content")).toHaveText(post.content);

    await page.goto("/");
    await expect(page.getByRole("link", { name: post.title })).toBeVisible();
  });

  // Known bug: PostCards reads its list from sessionStorage and does not fetch
  // again, so a tab that already loaded the home page never sees newer posts.
  // Change `test.fixme` to `test` once that is fixed.
  test.fixme("shows a new post to someone who already visited the home page", async ({
    page,
    request,
  }) => {
    const olderPost = await createPost(request);
    createdIds.push(olderPost.id);
    const post = newPost();

    await page.goto("/");
    await expect(
      page.getByRole("link", { name: olderPost.title })
    ).toBeVisible();
    await page.getByRole("link", { name: "Create" }).click();
    await writePost(page, post);
    await submit(page);

    await page.goto("/");
    await expect(page.getByRole("link", { name: post.title })).toBeVisible();
  });

  test("rejects content that is too short", async ({ page }) => {
    await page.goto("/post/create");
    await writePost(page, { ...newPost(), content: "Too short" });
    await page.getByRole("button", { name: "Submit" }).click();

    await expect(
      page.getByText("Content must be at least 30 characters.")
    ).toBeVisible();
    await expect(page).toHaveURL("/post/create");
  });
});
