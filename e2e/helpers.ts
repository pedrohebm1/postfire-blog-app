import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const AUTH_FILE = "playwright/.auth/user.json";

let counter = 0;

/** Short id that is different on every call, run and worker. */
function uniqueId() {
  const time = Date.now().toString(36).slice(-6);
  const random = Math.random().toString(36).slice(2, 5).padEnd(3, "0");
  return `${time}${random}${(counter++ % 36).toString(36)}`;
}

/** Usernames must have 5-13 characters, so a full timestamp does not fit. */
export function newUser() {
  const username = `e2e${uniqueId()}`;
  return { username, email: `${username}@test.dev`, password: "Test1234!" };
}

export function newPost() {
  return {
    title: `E2E post ${uniqueId()}`,
    summary: "A post written by Playwright",
    // Content must have at least 30 characters.
    content: "Hello from Playwright, this is an end-to-end test post.",
  };
}

/** Creates a post through the API, for tests that only need one to exist. */
export async function createPost(request: APIRequestContext) {
  const post = newPost();
  const response = await request.post("/api/posts/create", {
    multipart: {
      title: post.title,
      summary: post.summary,
      content: `<p>${post.content}</p>`,
      allowcomments: "true",
    },
  });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  return { ...post, id: id as number };
}

export async function fillSignupForm(
  page: Page,
  user: ReturnType<typeof newUser>
) {
  // Text typed before React hydrates is lost, so repeat until the rules pass.
  await expect(async () => {
    await page.getByPlaceholder("Enter your username").fill(user.username);
    await page.getByPlaceholder("Enter your email").fill(user.email);
    await page.getByPlaceholder("Enter your password").fill(user.password);
    await page.getByPlaceholder("Repeat your password").fill(user.password);
    await expect(page.locator("form li.text-green-600")).toHaveCount(4, {
      timeout: 1_000,
    });
  }).toPass();
}

export async function deletePost(request: APIRequestContext, id: number) {
  const response = await request.delete(`/api/posts/delete/${id}`);
  expect(response.ok()).toBe(true);
}
