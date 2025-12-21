import { test } from '@playwright/test'

test('check authentication session after login', async ({ page }) => {
  console.log('🔐 Navigating to sign-in page...')
  await page.goto('http://localhost:3003/stores/ahmed-grocery/auth/signin')

  console.log('🔐 Filling credentials...')
  await page.fill('input[name="email"]', 'user1@example.com')
  await page.fill('input[name="password"]', 'password123')

  console.log('🔐 Submitting login form...')
  await page.click('button[type="submit"]')

  // Wait for redirect
  await page.waitForURL('**/stores/ahmed-grocery', { timeout: 10000 })
  console.log('✅ Redirected to store page successfully')

  // Check cookies
  const cookies = await page.context().cookies()
  const authCookies = cookies.filter(c =>
    c.name.includes('auth') ||
    c.name.includes('supabase') ||
    c.name.includes('sb-')
  )

  console.log('\n📊 Authentication Cookies:')
  authCookies.forEach(cookie => {
    console.log(`  - ${cookie.name}: ${cookie.value.substring(0, 50)}...`)
  })

  console.log('\n✅ Total auth-related cookies:', authCookies.length)

  if (authCookies.length > 0) {
    console.log('\n🎉 USER IS AUTHENTICATED! Session cookies exist.')
    console.log('   Problem: The UI doesn\'t show logged-in state.')
  } else {
    console.log('\n❌ No auth cookies found - session may not have persisted')
  }
})
