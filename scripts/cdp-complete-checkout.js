const CDP = require('chrome-remote-interface');

async function completeCheckout() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    console.log('✅ Connected!\n');

    // Check current page
    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('📍 Current URL:', url.result.value);

    // If not on checkout, navigate there
    if (!url.result.value.includes('checkout')) {
      await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
      await Page.loadEventFired();
      await new Promise(r => setTimeout(r, 2000));
    }

    // Fill in customer info
    console.log('\n📝 Filling customer information...');
    
    // Full name
    await Runtime.evaluate({
      expression: `
        const nameInput = document.querySelector('input[name="name"], input[placeholder*="nom"], input[id*="name"]');
        if (nameInput) {
          nameInput.value = 'Test Customer';
          nameInput.dispatchEvent(new Event('input', { bubbles: true }));
          nameInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Name filled');

    // Phone
    await Runtime.evaluate({
      expression: `
        const phoneInput = document.querySelector('input[name="phone"], input[type="tel"], input[placeholder*="phone"], input[placeholder*="téléphone"]');
        if (phoneInput) {
          phoneInput.value = '0555123456';
          phoneInput.dispatchEvent(new Event('input', { bubbles: true }));
          phoneInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Phone filled');

    // Email (optional)
    await Runtime.evaluate({
      expression: `
        const emailInput = document.querySelector('input[type="email"], input[name="email"]');
        if (emailInput) {
          emailInput.value = 'test@example.com';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          emailInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Email filled');

    // Address
    await Runtime.evaluate({
      expression: `
        const addressInput = document.querySelector('input[name="address"], textarea[name="address"], input[placeholder*="adresse"]');
        if (addressInput) {
          addressInput.value = '123 Test Street, Alger';
          addressInput.dispatchEvent(new Event('input', { bubbles: true }));
          addressInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Address filled');

    // Select Wilaya (Alger - 16)
    await Runtime.evaluate({
      expression: `
        const wilayaSelect = document.querySelector('select[name="wilaya"], select');
        if (wilayaSelect) {
          wilayaSelect.value = '16';
          wilayaSelect.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Wilaya selected (Alger)');

    await new Promise(r => setTimeout(r, 500));

    // Check for payment method options
    console.log('\n💳 Looking for payment options...');
    const paymentInfo = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          radios: Array.from(document.querySelectorAll('input[type="radio"]')).map(r => ({
            name: r.name,
            value: r.value,
            id: r.id,
            checked: r.checked,
            label: r.closest('label')?.textContent || document.querySelector('label[for="' + r.id + '"]')?.textContent || 'no label'
          })),
          paymentButtons: Array.from(document.querySelectorAll('button')).filter(b => 
            b.textContent?.toLowerCase().includes('pay') || 
            b.textContent?.includes('دفع') ||
            b.textContent?.includes('Payer') ||
            b.textContent?.includes('Commander')
          ).map(b => b.textContent?.substring(0, 50)),
          allButtons: Array.from(document.querySelectorAll('button')).map(b => b.textContent?.substring(0, 30))
        })
      `
    });
    const payment = JSON.parse(paymentInfo.result.value);
    console.log('   Radio buttons:', payment.radios);
    console.log('   Payment buttons:', payment.paymentButtons);
    console.log('   All buttons:', payment.allButtons);

    // Select online payment if available
    console.log('\n🔄 Selecting online payment...');
    await Runtime.evaluate({
      expression: `
        const radios = document.querySelectorAll('input[type="radio"]');
        for (const radio of radios) {
          const label = radio.closest('label')?.textContent || '';
          if (label.includes('EDAHABIA') || label.includes('CIB') || label.includes('Chargily') || label.includes('ligne') || label.includes('online') || radio.value === 'online') {
            radio.click();
            radio.dispatchEvent(new Event('change', { bubbles: true }));
            break;
          }
        }
        'Done'
      `
    });

    await new Promise(r => setTimeout(r, 500));

    // Submit the order
    console.log('\n🚀 Submitting order...');
    const submitResult = await Runtime.evaluate({
      expression: `
        const buttons = Array.from(document.querySelectorAll('button[type="submit"], button'));
        const submitBtn = buttons.find(b => 
          b.textContent?.includes('Commander') || 
          b.textContent?.includes('Payer') ||
          b.textContent?.includes('Confirmer') ||
          b.textContent?.includes('أكد') ||
          b.textContent?.includes('Place Order')
        );
        if (submitBtn) {
          submitBtn.click();
          'Clicked: ' + submitBtn.textContent?.substring(0, 50);
        } else {
          'Submit button not found. Available: ' + buttons.map(b => b.textContent?.substring(0, 20)).join(', ');
        }
      `
    });
    console.log('   Result:', submitResult.result.value);

    // Wait for redirect
    console.log('\n⏳ Waiting for redirect...');
    await new Promise(r => setTimeout(r, 5000));

    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('📍 Final URL:', url.result.value);

    // Check if redirected to Chargily
    if (url.result.value.includes('chargily') || url.result.value.includes('pay.')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily payment page!');
    } else {
      const pageContent = await Runtime.evaluate({
        expression: `document.body?.innerText?.substring(0, 1000)`
      });
      console.log('\n📄 Current page content:', pageContent.result.value);
    }

    console.log('\n✅ Test complete! Browser stays open for inspection.');

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

completeCheckout();
