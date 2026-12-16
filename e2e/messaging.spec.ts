import { expect, test } from '@playwright/test'
import { API_URL } from '../playwright.config'

// Next.js adds a hidden role="alert" route announcer: always target our alerts by content.
const alert = (page: import('@playwright/test').Page, text: string | RegExp) =>
  page.getByRole('alert').filter({ hasText: text })

// Every test starts from the original seed data.
test.beforeEach(async ({ request }) => {
  await request.post(`${API_URL}/__reset`)
})

test.describe('messaging', () => {
  test('lists conversations, opens one and sends a message @mobile', async ({ page, isMobile }) => {
    await page.goto('/')

    const nav = page.getByRole('navigation', { name: 'Conversations' })
    const items = nav.getByRole('link', { name: /Elodie|Jeremie|Patrick/ })
    await expect(items).toHaveText([/Elodie/, /Jeremie/, /Patrick/]) // most recent first

    await nav.getByRole('link', { name: /Patrick/ }).click()
    await expect(page).toHaveURL(/\/conversations\/2$/)
    await expect(page.getByRole('heading', { name: 'Patrick' })).toBeVisible()

    const input = page.getByRole('textbox', { name: 'Message à Patrick' })
    await input.fill('Toujours disponible ?')
    await input.press('Enter')

    const log = page.getByRole('log')
    await expect(log.getByText('Toujours disponible ?')).toBeVisible()
    await expect(log.getByRole('listitem').last()).toContainText(/\d{2}:\d{2}/) // confirmed

    if (isMobile) {
      // one pane at a time: back to the list
      await page.getByRole('link', { name: 'Retour aux conversations' }).click()
      await expect(page).toHaveURL(/\/$/)
    }
    // the conversation moved to the top of the list
    await expect(nav.getByRole('link').filter({ hasText: /Elodie|Jeremie|Patrick/ }).first()).toContainText(
      'Patrick',
    )

    // persisted by the API
    await page.goto('/conversations/2')
    await expect(page.getByRole('log').getByText('Toujours disponible ?')).toBeVisible()
  })

  test('creates a new conversation (bonus 1)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Nouvelle conversation' }).click()

    const dialog = page.getByRole('dialog', { name: 'Nouvelle conversation' })
    await expect(dialog.getByRole('searchbox')).toBeFocused()
    await expect(dialog.getByRole('button', { name: /Jeremie/ })).toContainText('Conversation existante')

    await dialog.getByRole('searchbox').fill('cam')
    await dialog.getByRole('button', { name: /Camille/ }).click()

    await expect(page).toHaveURL(/\/conversations\/\d+$/)
    await expect(page.getByText('Dites bonjour à Camille')).toBeVisible()
    await expect(page.getByRole('navigation').getByRole('link', { name: /Camille/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('opens the existing conversation instead of creating a duplicate', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Nouvelle conversation' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Elodie/ }).click()

    await expect(page).toHaveURL(/\/conversations\/3$/)
    await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(3 + 1) // 3 conversations + logo
  })
})

test.describe('server failures (bonus 2)', () => {
  test('shows a friendly error when the API is down, then recovers', async ({ page }) => {
    await page.route('**/conversations/1', (route) => route.fulfill({ status: 503 }))
    await page.goto('/')

    await expect(alert(page, 'Nos serveurs font une petite pause')).toBeVisible()
    await expect(page.getByText(/Nouvelle tentative dans \d+ s/)).toBeVisible()

    await page.unroute('**/conversations/1')
    await page.getByRole('button', { name: 'Réessayer maintenant' }).click()
    await expect(page.getByRole('link', { name: /Jeremie/ })).toBeVisible()
  })

  test('keeps a message that failed to send and lets the user retry it', async ({ page }) => {
    await page.goto('/conversations/1')
    await expect(page.getByRole('log')).toBeVisible()

    await page.route('**/messages/1', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status: 503 }) : route.continue(),
    )
    const input = page.getByRole('textbox', { name: 'Message à Jeremie' })
    await input.fill('Message important')
    await input.press('Enter')

    await expect(alert(page, "Échec de l'envoi")).toBeVisible()

    await page.unroute('**/messages/1')
    await page.getByRole('button', { name: 'Réessayer', exact: true }).click()
    await expect(alert(page, "Échec de l'envoi")).toHaveCount(0)
    await expect(page.getByRole('log').getByText('Message important')).toBeVisible()
  })

  test('warns when the browser goes offline', async ({ page, context }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Jeremie/ })).toBeVisible()

    await context.setOffline(true)
    await expect(page.getByText('Vous êtes hors ligne')).toBeVisible()

    await context.setOffline(false)
    await expect(page.getByText('Vous êtes hors ligne')).toHaveCount(0)
  })
})

test.describe('keyboard and security', () => {
  test('can be used with the keyboard only', async ({ page }) => {
    await page.goto('/conversations/1')
    await expect(page.getByRole('log')).toBeVisible()

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Aller au contenu principal' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()

    const newButton = page.getByRole('button', { name: 'Nouvelle conversation' })
    await newButton.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(newButton).toBeFocused()
  })

  test("cannot open someone else's conversation by changing the URL", async ({ page }) => {
    await page.goto('/conversations/999')
    await expect(page.getByRole('heading', { name: 'Conversation introuvable' })).toBeVisible()
  })

  test('renders HTML sent in a message as plain text', async ({ page }) => {
    let alerted = false
    page.on('dialog', async (dialog) => {
      alerted = true
      await dialog.dismiss()
    })
    await page.goto('/conversations/1')
    const input = page.getByRole('textbox', { name: 'Message à Jeremie' })
    await input.fill('<img src=x onerror="alert(1)">')
    await input.press('Enter')

    await expect(page.getByRole('log').getByText('<img src=x onerror="alert(1)">')).toBeVisible()
    expect(alerted).toBe(false)
  })
})

test.describe('theme', () => {
  test('follows the OS, persists a manual choice and applies it before React loads @mobile', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark') // OS setting

    const toggle = page.getByRole('button', { name: /^Thème/ })
    await toggle.click() // automatique → clair
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#ffffff')

    // No flash: block every app script. Only the inline <head> script can set the
    // theme now, and it must already be the saved one.
    await page.route('**/_next/static/**/*.js', (route) => route.abort())
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })
})
