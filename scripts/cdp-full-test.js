const CDP = require('chrome-remote-interface');

async function fullLoginAndNavigate() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome DevTools...');
    client = await CDP({ port: 9222 });
    
    const { Runtime, Page, Network } = client;
    await Promise.all([Runtime.enable(), Page.enable(), Network.enable()]);
    
    console.log('✅ Connected!\n');
    
    // Step 1: Navigate to signin
    console.log('1️⃣ Navigating to signin page...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/auth/signin' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));
    
    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   Current URL:', url.result.value);
    
    // Step 2: Fill and submit form
    console.log('\n2️⃣ Filling login form...');
    
    await Runtime.evaluate({
      expression: `
        const emailInput = document.querySelector('input[type="email"], input[name="email"]');
        if (emailInput) {
          emailInput.focus();
          emailInput.value = 'admin@ahmed-grocery.com';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          emailInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Email filled');
    
    await Runtime.evaluate({
      expression: `
        const passInput = document.querySelector('input[type="password"], input[name="password"]');
        if (passInput) {
          passInput.focus();
          passInput.value = 'password123';
          passInput.dispatchEvent(new Event('input', { bubbles: true }));
          passInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Password filled');
    
    await new Promise(r => setTimeout(r, 500));
    
    console.log('\n3️⃣ Submitting form...');
    await Runtime.evaluate({
      expression: `document.querySelector('button[type="submit"]').click()`
    });
    
    // Wait for redirect
    console.log('   Waiting for authentication...');
    await new Promise(r => setTimeout(r, 4000));
    
    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   Current URL:', url.result.value);
    
    // Step 3: Navigate to payment settings
    console.log('\n4️⃣ Navigating to payment settings...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/admin/settings/payments' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 4000));
    
    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   Final URL:', url.result.value);
    
    // Get page content
    const pageInfo = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          title: document.title,
          h1: document.querySelector('h1')?.textContent || 'No H1',
          h2: document.querySelector('h2')?.textContent || 'No H2',
          forms: document.querySelectorAll('form').length,
          inputs: document.querySelectorAll('input').length,
          labels: Array.from(document.querySelectorAll('label')).map(l => l.textContent).slice(0, 10),
          bodyText: document.body?.innerText?.substring(0, 3000) || 'Empty'
        })
      `
    });
    
    const info = JSON.parse(pageInfo.result.value);
    console.log('\n📊 Page Details:');
    console.log('   Title:', info.title);
    console.log('   H1:', info.h1);
    console.log('   H2:', info.h2);
    console.log('   Forms:', info.forms);
    console.log('   Inputs:', info.inputs);
    console.log('   Labels:', info.labels);
    console.log('\n📝 Body Content:');
    console.log(info.bodyText);
    
    console.log('\n✅ Done! Browser stays open - you can interact with it.');
    
  } catch (err) {
    console.error('❌ Error:', err.message, err.stack);
  } finally {
    if (client) await client.close();
  }
}

fullLoginAndNavigate();
