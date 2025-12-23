const CDP = require('chrome-remote-interface');

async function addProducts() {
  try {
    console.log('🔗 Connecting to Chrome...');
    const targets = await CDP.List({ port: 9222 });
    const pageTarget = targets.find(t => t.type === 'page' && t.url.includes('localhost'));
    
    if (!pageTarget) {
      console.log('❌ No localhost page found');
      return;
    }
    
    const client = await CDP({ target: pageTarget.id, port: 9222 });
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    
    // Navigate to store page to add products
    console.log('📍 Navigating to store page...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 3000));
    
    // Check available products and add to cart
    console.log('\n🛒 Adding products to reach 1000 DZD...');
    
    const result = await Runtime.evaluate({
      expression: `
        (async function() {
          // Get all "Add to cart" buttons
          const buttons = Array.from(document.querySelectorAll('button'));
          const addButtons = buttons.filter(b => 
            b.textContent?.includes('إضافة') || 
            b.textContent?.includes('Add') ||
            b.textContent?.includes('+')
          );
          
          let added = [];
          
          // Find product cards with prices
          const cards = document.querySelectorAll('[class*="product"], [class*="card"]');
          
          // Look for products by checking their parent elements
          for (const btn of addButtons.slice(0, 10)) {
            const parent = btn.closest('div[class*="rounded"]') || btn.parentElement?.parentElement;
            if (parent) {
              const text = parent.innerText || '';
              // Click the button multiple times
              for (let i = 0; i < 3; i++) {
                btn.click();
                await new Promise(r => setTimeout(r, 200));
              }
              added.push(text.substring(0, 50));
            }
          }
          
          return 'Clicked add buttons: ' + added.length;
        })()
      `,
      awaitPromise: true
    });
    
    console.log(result.result.value);
    await new Promise(r => setTimeout(r, 2000));
    
    // Check cart total
    const cartInfo = await Runtime.evaluate({
      expression: `
        (function() {
          // Look for cart total in header or cart icon
          const cartElements = document.body.innerText;
          const match = cartElements.match(/\\d+(?:\\.\\d+)?\\s*(?:DZD|د\\.ج)/g);
          return 'Found prices: ' + (match ? match.join(', ') : 'none');
        })()
      `
    });
    console.log('\n💰 Cart info:', cartInfo.result.value);
    
    // Navigate to checkout
    console.log('\n📍 Navigating to checkout...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 3000));
    
    // Check cart total on checkout page
    const checkoutTotal = await Runtime.evaluate({
      expression: `
        (function() {
          const text = document.body.innerText;
          const lines = text.split('\\n');
          const priceLines = lines.filter(l => l.includes('DZD') || l.includes('د.ج'));
          return priceLines.slice(-5).join(' | ');
        })()
      `
    });
    console.log('💰 Checkout totals:', checkoutTotal.result.value);
    
    await client.close();
    console.log('\n✅ Done! Check if cart total is >= 1000 DZD');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

addProducts();
