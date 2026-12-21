import { test as setup, expect } from "@playwright/test";
import { AUTH_FILE, newUser } from "./helpers";

// Uses the API, so a broken sign-up page only fails signup.spec.ts.
setup("create a user and save the session", async ({ request }) => {
  const user = newUser();

  const register = await request.post("/api/auth/register", { data: user });
  expect(register.status()).toBe(201);

  const login = await request.post("/api/auth/login", {
    data: { username: user.username, password: user.password },
    maxRedirects: 0,
  });
  expect(login.status()).toBe(307);

  const state = await request.storageState({ path: AUTH_FILE });
  expect(state.cookies.map((cookie) => cookie.name)).toContain("Authorization");
});
