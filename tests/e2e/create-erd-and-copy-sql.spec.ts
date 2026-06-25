import { test, expect } from "@playwright/test";

test("create an ERD and copy SQL", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  page.on("dialog", async (dialog) => dialog.accept());

  await page.goto("/");

  await page.getByRole("button", { name: "+ Add" }).click();
  await page.getByText("new_table", { exact: true }).first().click();
  await page.getByLabel("Table Name").fill("users");

  await page.getByRole("button", { name: "📋 Copy" }).click();
  await expect.poll(async () => page.evaluate(() => navigator.clipboard.readText())).toContain("CREATE TABLE");
  await expect.poll(async () => page.evaluate(() => navigator.clipboard.readText())).toContain("users");
});
