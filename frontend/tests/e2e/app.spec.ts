import { expect, test } from "@playwright/test";

test.describe("AI Smart Vote public & responsive workflows", () => {
  test("renders the landing page and sends FAQ links to the dedicated page", async ({
    page,
  }) => {
    await page.route("**/api/v1/health", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "ok", service: "api" }),
      });
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Public transparency & citizen safeguards/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Review how voter eligibility is handled separately/i),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Election Transparency/ }).last()).toHaveAttribute(
      "href",
      "/transparency",
    );
    await expect(page.getByText(/Frequently Asked Questions/i)).toHaveCount(0);
    await expect(page.getByTestId("api-status")).toHaveCount(0);
    await expect(page.getByText(/Pending Independent Certification/i)).toHaveCount(0);
    await expect(page.getByText(/Not yet certified or legally authorized/i)).toHaveCount(0);
    await expect(
      page.getByText(/No blockchain|Privacy-separated ballot architecture/i),
    ).toHaveCount(0);

    await page.getByRole("link", { name: "AI Verification" }).first().click();
    await expect(page).toHaveURL(/\/ai-verification$/);
    await expect(
      page.getByRole("heading", { name: /Engineered for clarity/i }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Register" }).first().click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(
      page.getByRole("heading", { name: "Create your citizen account", level: 1 }),
    ).toBeVisible();
    await expect(page.getByLabel("Email address", { exact: true })).toHaveAttribute("required", "");
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
    await expect(page.getByLabel("Indian mobile number (optional)")).not.toHaveAttribute("required", "");

    await page.getByRole("link", { name: "Sign in to AI Smart Vote" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel("Email address", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();

    await page.goto("/");
    await page.getByRole("link", { name: "FAQ", exact: true }).click();
    await expect(page).toHaveURL(/\/faq$/);
    await expect(
      page.getByRole("heading", { name: /Frequently Asked Questions/i }),
    ).toBeVisible();
  });

  test("mobile navigation works and the home page has no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "Transparency", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Close menu" }).click();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});
