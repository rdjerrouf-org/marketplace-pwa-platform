const CDP = require('chrome-remote-interface');

async function testAdminLogin() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome DevTools...');
    client = await CDP({ port: 9222 });
    
    const { Runtime, Page, Network, DOM } = client;
    
    // Enable necessary domains
    await Promise.all([
      Runtime.enable(),
      Page.enable(),
      Network.enable(),
      DOM.enable()
    ]);
    
    console.log('✅ Connected! Navigating to signin page...');
    
    // Navigate to the signin page
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/auth/signin' });
    await Page.loadEventFired();
    
    // Wait for page to fully render
    await new Promise(r => setTimeout(r, 2000));
    
    console.log('📄 Page loaded. Filling in credentials...');
    
    // Fill email
    await Runtime.evaluate({
      expression: `
        const emailInput = document.querySelector('input[type="email"], input[name="email"]');
        if (emailInput) {
          emailInput.value = 'admin@ahmed-grocery.com';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          emailInput.dispatchEvent(new Event('change', { bubbles: true }));
          'Email filled';
        } else {
          'Email input not found';
        }
      `
    }).then(r => console.log('  Email:', r.result.value));
    
    // Fill password
    await Runtime.evaluate({
      expression: `
        const passInput = document.querySelector('input[type="password"], input[name="password"]');
        if (passInput) {
          passInput.value = 'password123';
          passInput.dispatchEvent(new Event('input', { bubbles: true }));
          passInput.dispatchEvent(new Event('change', { bubbles: true }));
          'Password filled';
        } else {
          'Password input not found';
        }
      `
    }).then(r => console.log('  Password:', r.result.value));
    
    // Wait a moment
    await new Promise(r => setTimeout(r, 500));
    
    console.log('🔐 Submitting login form...');
    
    // Submit the form
    await Runtime.evaluate({
      expression: `
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) {
          submitBtn.click();
          'Form submitted';
        } else {
          const form = document.querySelector('form');
          if (form) {
            form.submit();
            'Form submitted via form.submit()';
          } else {
            'No form or button found';
          }
        }
      `
    }).then(r => console.log('  Submit:', r.result.value));
    
    // Wait for navigation/redirect
    console.log('⏳ Waiting for login to complete...');
    await new Promise(r => setTimeout(r, 3000));
    
    // Check current URL
    const currentUrl = await Runtime.evaluate({
      expression: 'window.location.href'
    });
    console.log('📍 Current URL:', currentUrl.result.value);
    
    // Check if we're authenticated (look for any error message or success indicator)
    const pageState = await Runtime.evaluate({
      expression: `
        ({
          url: window.location.href,
          title: document.title,
          hasError: !!document.querySelector('.error, [role="alert"]'),
          errorText: document.querySelector('.error, [role="alert"]')?.textContent || null,
          bodyPreview: document.body?.innerText?.substring(0, 500) || 'No body'
        })
      `
    });
    console.log('📊 Page state:', JSON.stringify(pageState.result.value, null, 2));
    
    // Now navigate to payment settings
    if (!currentUrl.result.value.includes('signin')) {
      console.log('\n🎯 Navigating to payment settings...');
      await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/admin/settings/payments' });
      await Page.loadEventFired();
      await new Promise(r => setTimeout(r, 3000));
      
      const paymentPageState = await Runtime.evaluate({
        expression: `
          ({
            url: window.location.href,
            title: document.title,
            bodyLength: document.body?.innerText?.length || 0,
            formFound: !!document.querySelector('form'),
            inputsFound: document.querySelectorAll('input').length,
            bodyPreview: document.body?.innerText?.substring(0, 1000) || 'No body'
          })
        `
      });
      console.log('💳 Payment settings page:', JSON.stringify(paymentPageState.result.value, null, 2));
    } else {
      console.log('❌ Login seems to have failed - still on signin page');
    }
    
    console.log('\n✨ Test complete! Browser remains open for inspection.');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

testAdminLogin();
