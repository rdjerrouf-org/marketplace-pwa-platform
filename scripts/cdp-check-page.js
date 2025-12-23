const CDP = require('chrome-remote-interface');

async function checkPaymentSettings() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome DevTools...');
    client = await CDP({ port: 9222 });
    
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    
    console.log('✅ Connected!');
    
    // Check current URL first
    const currentUrl = await Runtime.evaluate({
      expression: 'window.location.href'
    });
    console.log('📍 Current URL:', currentUrl.result.value);
    
    // Navigate directly to payment settings
    console.log('🎯 Navigating to payment settings...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/admin/settings/payments' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 3000));
    
    // Get the final URL
    const finalUrl = await Runtime.evaluate({
      expression: 'window.location.href'
    });
    console.log('📍 Final URL:', finalUrl.result.value);
    
    // Get page content details
    const pageInfo = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          title: document.title,
          url: window.location.href,
          bodyText: document.body?.innerText?.substring(0, 2000) || 'Empty',
          formCount: document.querySelectorAll('form').length,
          inputCount: document.querySelectorAll('input').length,
          buttonCount: document.querySelectorAll('button').length,
          h1Text: document.querySelector('h1')?.textContent || 'No H1',
          h2Text: document.querySelector('h2')?.textContent || 'No H2'
        })
      `
    });
    
    const info = JSON.parse(pageInfo.result.value);
    console.log('\n📊 Page Details:');
    console.log('  Title:', info.title);
    console.log('  H1:', info.h1Text);
    console.log('  H2:', info.h2Text);
    console.log('  Forms:', info.formCount);
    console.log('  Inputs:', info.inputCount);
    console.log('  Buttons:', info.buttonCount);
    console.log('\n📝 Body Preview:');
    console.log(info.bodyText);
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

checkPaymentSettings();
