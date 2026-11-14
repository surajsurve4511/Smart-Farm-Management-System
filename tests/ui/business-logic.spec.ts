/**
 * Real-World User Behavioral Business Logic Test Suite
 * Checks rendered business workflows; does not certify agronomic or veterinary advice.
 * Codex, 2026-10-29.
 */
import { test, expect, type Page } from "@playwright/test"

async function signIn(page: Page) {
  await page.goto("/login")
  await page.getByText("Just exploring? Try the demo account").click()
  await page.getByRole("button", { name: "Use demo credentials" }).click()
  await expect(page.getByLabel('Email address')).toHaveValue('farmer@smartfarm.in')
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('password123')
  await page.getByRole("button", { name: "Back to my farm" }).click()
  await expect(page).toHaveURL("/dashboard")
}

test.describe("Real-World Agricultural Problem-Solving & Business Logic", () => {

  test("Scenario 1: Personal Plants - Potted Flora Care & 1-Tap Hydration Log", async ({ page }) => {
    await signIn(page)

    // Navigate to growing spaces
    await page.goto("/dashboard/farms")
    await expect(page.getByRole("heading", { name: "Growing Spaces & Plots" })).toBeVisible()

    // Switch to Potted Greenery tab
    await page.getByRole("button", { name: /Potted Greenery & Plants/i }).click()
    await expect(page.getByText("Individual Plant Care & Hydration Ledger")).toBeVisible()

    // Add a new potted plant
    await page.getByRole("button", { name: "Add Potted Plant" }).click()
    await page.getByPlaceholder("e.g. Balcony Monstera #1").fill("Urban Peace Lily")
    await page.getByPlaceholder("e.g. Monstera Deliciosa").fill("Spathiphyllum")
    await page.getByRole("button", { name: "Save Plant" }).click()

    // Verify plant card appears
    await expect(page.getByText("Urban Peace Lily")).toBeVisible()
    await expect(page.getByText("Spathiphyllum")).toBeVisible()

    // Perform 1-tap "Watered Today" action
    const waterButton = page.locator('[data-testid="water-plant-button"]').first()
    await expect(waterButton).toBeVisible()
    await waterButton.click()

    // Verify health status reflects thriving
    await expect(page.getByText("Thriving").first()).toBeVisible()
  })

  test("Scenario 2: Homestead Garden - Companion Planting Synergy & Allelopathic Antagonism Matrix", async ({ page }) => {
    await signIn(page)

    // Navigate to Crop Guidance
    await page.goto("/dashboard/crop-guidance")
    await expect(page.getByRole("heading", { name: "Agronomy & Crop Intelligence" })).toBeVisible()

    // Switch to Companion Matrix tab
    await page.getByRole("button", { name: "Companion Matrix & Allelopathy" }).click()
    await expect(page.getByText("Interactive Companion Planting & Antagonism Matrix")).toBeVisible()

    // Test Antagonistic Pairing: Select Tomato + Fennel
    // Ensure Tomato is selected
    const tomatoChip = page.getByRole("button", { name: /Tomato/i }).first()
    if (!(await tomatoChip.textContent())?.includes("✓")) {
      await tomatoChip.click()
    }

    // Select Fennel
    const fennelChip = page.getByRole("button", { name: /Fennel/i }).first()
    if (!(await fennelChip.textContent())?.includes("✓")) {
      await fennelChip.click()
    }

    // Verify system detects critical biological antagonism
    await expect(page.getByText("Critical Incompatible Antagonism")).toBeVisible()
    await expect(page.getByText(/Fennel secretes allelopathic root exudates/i).first()).toBeVisible()

    // Remove Fennel and select Basil to test Synergy
    await fennelChip.click()
    const basilChip = page.getByRole("button", { name: /Basil/i }).first()
    if (!(await basilChip.textContent())?.includes("✓")) {
      await basilChip.click()
    }

    // Verify system detects high synergy
    await expect(page.getByText("High Biological Synergy")).toBeVisible()
    await expect(page.getByText(/masks tomato scent from thrips/i).first()).toBeVisible()
  })

  test("Scenario 3: Commercial Nursery - Plug-Tray Propagation Batches & Live VPD Engine", async ({ page }) => {
    await signIn(page)

    // Navigate to Inventory & Nursery
    await page.goto("/dashboard/inventory")
    await expect(page.getByRole("heading", { name: "Inventory & Nursery Operations" })).toBeVisible()

    // Switch to Nursery Batches tab
    await page.getByRole("button", { name: /Nursery Plug-Tray Batches & VPD/i }).click()
    await expect(page.getByText("Greenhouse Vapor Pressure Deficit (VPD) Engine")).toBeVisible()

    // Verify computed VPD gauge displays target
    await expect(page.getByText("Computed Leaf VPD")).toBeVisible()
    await expect(page.getByText("Target Range: 0.8 - 1.2 kPa")).toBeVisible()

    // Register a new plug-tray batch
    await page.getByRole("button", { name: "Register Batch" }).first().click()
    await page.getByPlaceholder("e.g. Cabbage Pride F1").fill("Broccoli Green Magic F1")
    await page.locator(".fixed").getByRole("button", { name: "Register Batch" }).click()

    // Verify batch appears in table
    await expect(page.getByText("Broccoli Green Magic F1")).toBeVisible()
    await expect(page.getByText("Sowing").first()).toBeVisible()

    // Advance batch stage
    const advanceButton = page.getByRole("button", { name: /Advance Stage/i }).first()
    await expect(advanceButton).toBeVisible()
    await advanceButton.click()
    await expect(page.getByText("Germination").first()).toBeVisible()
  })

  test("Scenario 4: Animal Husbandry - Veterinary Drug Withdrawal & Food Safety Quarantine", async ({ page }) => {
    await signIn(page)

    // Navigate to Livestock
    await page.goto("/dashboard/livestock")
    await expect(page.getByRole("heading", { name: "Livestock & Animal Health" })).toBeVisible()

    // Add dairy animal
    await page.getByRole("button", { name: "Add Animal" }).click()
    await page.getByPlaceholder("45000").fill("55000")
    await page.getByPlaceholder("60000").fill("70000")
    await page.getByPlaceholder("8").fill("14")
    await page.locator(".fixed").getByRole("button", { name: "Add Animal" }).click()

    // Verify animal appears
    await expect(page.getByText("14 L").first()).toBeVisible()

    // Log veterinary antibiotic medication with mandatory withdrawal period
    await page.getByRole("button", { name: "Log Medication" }).click()
    await expect(page.getByText("Log Veterinary Medication")).toBeVisible()
    await page.getByPlaceholder("e.g. 15 ml IM").fill("20 ml Intramuscular")
    await page.getByRole("button", { name: "Log & Enforce Quarantine" }).click()

    // Verify animal card reflects quarantine
    await expect(page.getByText("FSSAI Drug Withdrawal Active").first()).toBeVisible()
    await expect(page.getByText(/Quarantine until:/i).first()).toBeVisible()
    await expect(page.getByText("1 Animals").first()).toBeVisible()
  })

  test("Scenario 5: Crop Protection - CIB&RC Agrochemical Pre-Spray Incompatibility Blocker", async ({ page }) => {
    await signIn(page)

    // Navigate to Crop Guidance
    await page.goto("/dashboard/crop-guidance")

    // Switch to CIB&RC Pre-Spray Safety tab
    await page.getByRole("button", { name: "CIB&RC Pre-Spray Safety" }).click()
    await expect(page.getByText("CIB&RC Agrochemical Pre-Spray Tank-Mix Safety Engine")).toBeVisible()

    // Verify Copper Oxychloride + Chlorpyrifos triggers PROHIBITED safety warning
    await expect(page.getByText(/PROHIBITED TANK MIX/i)).toBeVisible()
    await expect(page.getByText(/Alkaline Hydrolysis & Phytotoxic Degradation/i)).toBeVisible()
    await expect(page.getByText(/Alkaline copper fungicides/i)).toBeVisible()
    await expect(page.getByText(/DO NOT MIX: Apply these chemicals separately/i)).toBeVisible()
  })
})
