// Chrome DevTools Protocol script to test signup
// Run with: node scripts/chrome-signup-test.js

const CDP = require('chrome-remote-interface');
const fs = require('fs');

async function waitForElement(Runtime, selector, timeout = 5000) {
  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    const result = await Runtime.evaluate({
      expression: `!!document.querySelector('${selector}')`
    });
    if (result.result.value) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Element ${selector} not found within ${timeout}ms`);
}

async function testSignup() {
  let client;

  try {
    // Connect to Chrome DevTools Protocol
    client = await CDP({ port: 9222 });

    const { Runtime, Page, Network, Console } = client;

    // Enable necessary domains
    await Runtime.enable();
    await Page.enable();
    await Network.enable();
    await Console.enable();

    console.log('✅ Connected to Chrome DevTools Protocol');

    // Listen to console messages from the page
    Console.messageAdded((params) => {
      console.log(`[Browser Console] ${params.message.level}: ${params.message.text}`);
    });

    // Track network requests
    const networkRequests = [];
    Network.requestWillBeSent((params) => {
      networkRequests.push({
        url: params.request.url,
        method: params.request.method
      });
    });

    Network.responseReceived((params) => {
      if (params.response.url.includes('signup')) {
        console.log(`📡 Response: ${params.response.url} - Status: ${params.response.status}`);
      }
    });

    // Navigate to signup page
    console.log('📍 Navigating to signup page...');
    await Page.navigate({ url: 'http://localhost:3005/stores/ahmed-grocery/auth/signup' });
    await Page.loadEventFired();

    console.log('✅ Page loaded');

    // Wait for React hydration and form to be ready
    console.log('⏳ Waiting for form to be ready...');
    await waitForElement(Runtime, 'input[name="name"]', 10000);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Extra wait for hydration

    console.log('✅ Form is ready');

    // Take a screenshot before filling
    let screenshot = await Page.captureScreenshot({ format: 'png' });
    fs.writeFileSync('signup-before.png', Buffer.from(screenshot.data, 'base64'));
    console.log('📸 Screenshot saved: signup-before.png');

    // Fill out the form with proper React event triggering
    console.log('📝 Filling out signup form...');
    await Runtime.evaluate({
      expression: `
        (function() {
          // Helper to trigger React events
          function setValue(selector, value) {
            const element = document.querySelector(selector);
            if (!element) {
              console.error('Element not found:', selector);
              return false;
            }

            // Set value
            element.value = value;

            // Trigger React events
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));

            return true;
          }

          setValue('input[name="name"]', 'User Two');
          setValue('input[name="email"]', 'user2@email.com');
          setValue('input[name="password"]', 'password123');
          setValue('input[name="confirmPassword"]', 'password123');

          return 'Form filled';
        })()
      `
    });

    console.log('✅ Form filled successfully');

    // Take screenshot after filling
    screenshot = await Page.captureScreenshot({ format: 'png' });
    fs.writeFileSync('signup-filled.png', Buffer.from(screenshot.data, 'base64'));
    console.log('📸 Screenshot saved: signup-filled.png');

    // Verify form values
    const formValues = await Runtime.evaluate({
      expression: `
        (function() {
          return {
            name: document.querySelector('input[name="name"]').value,
            email: document.querySelector('input[name="email"]').value,
            password: document.querySelector('input[name="password"]').value,
            confirmPassword: document.querySelector('input[name="confirmPassword"]').value
          };
        })()
      `
    });

    console.log('📋 Form values:', formValues.result.value);

    // Submit the form
    console.log('🚀 Submitting form...');

    // Track navigation
    let navigationCompleted = false;
    let finalUrl = '';

    Page.frameNavigated((params) => {
      if (params.frame.parentId === undefined) { // Main frame only
        finalUrl = params.frame.url;
        navigationCompleted = true;
        console.log('🔄 Navigation detected:', finalUrl);
      }
    });

    // Click submit button
    await Runtime.evaluate({
      expression: `document.querySelector('button[type="submit"]').click();`
    });

    // Wait for either navigation or error message (max 10 seconds)
    const maxWait = 10000;
    const startTime = Date.now();

    while (Date.now() - startTime < maxWait) {
      if (navigationCompleted) break;

      // Check for error message
      const errorCheck = await Runtime.evaluate({
        expression: `
          (function() {
            const errorDiv = document.querySelector('.bg-red-50');
            return errorDiv ? errorDiv.textContent.trim() : null;
          })()
        `
      });

      if (errorCheck.result.value) {
        console.log('❌ Error message:', errorCheck.result.value);
        break;
      }

      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Get final state
    await new Promise(resolve => setTimeout(resolve, 1000));

    const currentUrl = await Runtime.evaluate({
      expression: 'window.location.href'
    });

    console.log('📍 Final URL:', currentUrl.result.value);

    // Check for success or error
    const pageState = await Runtime.evaluate({
      expression: `
        (function() {
          const errorDiv = document.querySelector('.bg-red-50');
          const successMessage = document.body.textContent.includes('confirmation') ||
                                 document.body.textContent.includes('email');

          return {
            hasError: !!errorDiv,
            errorMessage: errorDiv ? errorDiv.textContent.trim() : null,
            currentUrl: window.location.href,
            pageTitle: document.title,
            bodyText: document.body.textContent.substring(0, 500)
          };
        })()
      `
    });

    console.log('\n📊 Final State:');
    console.log('  URL:', pageState.result.value.currentUrl);
    console.log('  Title:', pageState.result.value.pageTitle);
    console.log('  Has Error:', pageState.result.value.hasError);
    if (pageState.result.value.hasError) {
      console.log('  Error:', pageState.result.value.errorMessage);
    }

    // Take final screenshot
    screenshot = await Page.captureScreenshot({ format: 'png' });
    fs.writeFileSync('signup-result.png', Buffer.from(screenshot.data, 'base64'));
    console.log('\n📸 Final screenshot saved: signup-result.png');

    // Summary
    console.log('\n' + '='.repeat(50));
    if (pageState.result.value.currentUrl.includes('confirm-email')) {
      console.log('✅ SUCCESS: User created! Redirected to confirmation page.');
      console.log('📧 Check Inbucket at http://127.0.0.1:54324 for confirmation email');
    } else if (pageState.result.value.hasError) {
      console.log('❌ FAILED: ' + pageState.result.value.errorMessage);
    } else {
      console.log('⚠️  UNKNOWN: Unexpected state');
      console.log('Page text:', pageState.result.value.bodyText);
    }
    console.log('='.repeat(50));

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    if (client) {
      await client.close();
      console.log('\n👋 Closed DevTools connection');
    }
  }
}

// Run the test
console.log('🚀 Starting Chrome DevTools signup test...\n');
testSignup().catch(console.error);
