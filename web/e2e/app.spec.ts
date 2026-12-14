import { test, expect } from "@playwright/test";

const FULL =
  process.env.E2E_FULL === "1" || Boolean(process.env.E2E_EMAIL);
const PASSWORD = "Password123!";
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test.describe("public and auth flows", () => {
  test("protected home redirects to login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Welcome back" }),
    ).toBeVisible();
  });

  test("admin page is protected", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("settings page is protected", async ({ page }) => {
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("notifications page is protected", async ({ page }) => {
    await page.goto("/notifications");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("login page renders its form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Create one" }),
    ).toBeVisible();
  });

  test("register page renders its form", async ({ page }) => {
    await page.goto("/register");
    await expect(
      page.getByRole("heading", { name: "Create your account" }),
    ).toBeVisible();
    await expect(page.getByLabel("First name")).toBeVisible();
    await expect(page.getByLabel("Last name")).toBeVisible();
    await expect(page.getByLabel("Confirm password")).toBeVisible();
  });

  test("invalid credentials show an error (hits Supabase Auth)", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`);
    await page.getByLabel("Password").fill("WrongPassword123!");
    await page.getByRole("button", { name: "Log in" }).click();

    await expect(
      page.getByText("Email or password is incorrect."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("register validates mismatched passwords", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("First name").fill("E2E");
    await page.getByLabel("Last name").fill("Tester");
    await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Confirm password").fill("Different123!");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(
      page.getByText("Password confirmation does not match."),
    ).toBeVisible();
  });
});

test.describe("authenticated letter lifecycle", () => {
  test.skip(
    !FULL,
    "Set E2E_FULL=1 (email confirmation off) or E2E_EMAIL/E2E_PASSWORD (confirmed user).",
  );

  test("register or login, create, comment, like, edit, then delete a letter", async ({
    page,
  }) => {
    const stamp = Date.now();
    const email = process.env.E2E_EMAIL ?? `e2e.${stamp}@example.com`;
    const password = process.env.E2E_PASSWORD ?? PASSWORD;
    const isExistingUser = Boolean(process.env.E2E_EMAIL);
    const title = `E2E letter ${stamp}`;
    const editedTitle = `${title} edited`;

    if (isExistingUser) {
      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Log in" }).click();
    } else {
      await page.goto("/register");
      await page.getByLabel("First name").fill("E2E");
      await page.getByLabel("Last name").fill("Tester");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByLabel("Confirm password").fill(password);
      await page.getByRole("button", { name: "Create account" }).click();
    }

    await expect(page).toHaveURL("/", { timeout: 30_000 });
    await expect(
      page.getByRole("heading", { name: /^Hi,/ }),
    ).toBeVisible();

    await page.goto("/letters/new");
    await page.getByLabel("Title").fill(title);
    await page.locator(".tiptap").click();
    await page.keyboard.type("This is an automated E2E letter.");
    await page
      .locator('input[name="unlock_date"]')
      .fill(new Date().toISOString().slice(0, 10));
    await page.getByLabel("Public (anonymous)").check();
    await page
      .getByLabel("Attachment (optional, max 2 MB)")
      .setInputFiles({
        name: "capsule.png",
        mimeType: "image/png",
        buffer: Buffer.from(PNG_BASE64, "base64"),
      });
    await page.getByRole("button", { name: "Create letter" }).click();

    await expect(page).toHaveURL(/\/letters\?success=/);
    await expect(
      page.getByText("Letter created successfully."),
    ).toBeVisible();

    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(/\/letters\/\d+/);
    const letterId = page.url().split("/").pop();

    await expect(
      page.getByRole("heading", { name: title }),
    ).toBeVisible();
    await expect(
      page.getByText("This is an automated E2E letter."),
    ).toBeVisible();
    await expect(page.locator("article img")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Open attachment" }),
    ).toBeVisible();

    await page.locator(".tiptap").click();
    await page.keyboard.type("Automated E2E comment.");
    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByText("Comment posted.")).toBeVisible();
    await expect(page.getByText("Automated E2E comment.")).toBeVisible();

    const commentBlock = page
      .locator("div.rounded-xl", { hasText: "Automated E2E comment." })
      .last();
    await commentBlock.getByRole("button", { name: "Reply" }).click();
    await page.getByLabel("Reply").fill("Automated E2E reply.");
    await page.getByRole("button", { name: "Post reply" }).click();
    await expect(page.getByText("Reply posted.")).toBeVisible();
    await expect(page.getByText("Automated E2E reply.")).toBeVisible();

    await page.getByRole("button", { name: /^Like/ }).click();
    await expect(
      page.getByRole("button", { name: /^Liked/ }),
    ).toBeVisible();

    await page.goto(`/letters/${letterId}/edit`);
    await page.getByLabel("Title").fill(editedTitle);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/\/letters\?success=/);
    await expect(
      page.getByText("Letter updated successfully."),
    ).toBeVisible();

    await page.goto("/letters");
    page.on("dialog", (dialog) => dialog.accept());
    const card = page.locator("article", { hasText: editedTitle });
    await card.getByRole("button", { name: `Delete ${editedTitle}` }).click();

    await expect(
      page.getByText("Letter deleted successfully."),
    ).toBeVisible();
    await expect(page.locator("article", { hasText: editedTitle })).toHaveCount(
      0,
    );
  });
});
