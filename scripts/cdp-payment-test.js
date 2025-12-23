const CDP = require('chrome-remote-interface');

async function testPaymentFlow() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    console.log('✅ Connected!\n');

    // Step 1: Go to store page
    console.log('1️⃣ Navigating to ahmed-grocery store...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));
    
    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   URL:', url.result.value);

    // Step 2: Check if products are visible
    const products = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          productCards: document.querySelectorAll('[data-testid="product-card"], .product-card, article').length,
          addButtons: document.querySelectorAll('button').length,
          pageText: document.body?.innerText?.substring(0, 500)
        })
      `
    });
    console.log('   Products found:', JSON.parse(products.result.value).productCards);

    // Step 3: Try to add a product to cart
    console.log('\n2️⃣ Adding product to cart...');
    const addResult = await Runtime.evaluate({
      expression: `
        // Find add to cart button
        const buttons = Array.from(document.querySelectorAll('button'));
        const addBtn = buttons.find(b => 
          b.textContent?.includes('إضافة') || 
          b.textContent?.includes('Ajouter') ||
          b.textContent?.includes('Add') ||
          b.textContent?.includes('+')
        );
        if (addBtn) {
          addBtn.click();
          'Clicked: ' + addBtn.textContent?.substring(0, 30);
        } else {
          'Add button not found. Buttons: ' + buttons.slice(0, 5).map(b => b.textContent?.substring(0, 20)).join(', ');
        }
      `
    });
    console.log('   Result:', addResult.result.value);
    await new Promise(r => setTimeout(r, 1000));

    // Step 4: Go to cart/checkout
    console.log('\n3️⃣ Going to checkout...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));

    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   URL:', url.result.value);

    const checkoutPage = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          title: document.querySelector('h1')?.textContent || 'No H1',
          forms: document.querySelectorAll('form').length,
          paymentOptions: document.body?.innerText?.includes('EDAHABIA') || document.body?.innerText?.includes('Chargily'),
          bodySnippet: document.body?.innerText?.substring(0, 800)
        })
      `
    });
    const checkout = JSON.parse(checkoutPage.result.value);
    console.log('   H1:', checkout.title);
    console.log('   Forms:', checkout.forms);
    console.log('   Payment options visible:', checkout.paymentOptions);
    console.log('\n   Page content:\n', checkout.bodySnippet);

    console.log('\n✅ Test complete! Browser stays open.');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

testPaymentFlow();
