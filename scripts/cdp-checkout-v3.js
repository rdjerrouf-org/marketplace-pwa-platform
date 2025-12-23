const CDP = require('chrome-remote-interface');

async function completeCheckout() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    console.log('✅ Connected!\n');

    // Navigate to checkout
    console.log('📍 Navigating to checkout...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));

    // Fill all form fields by index
    console.log('\n📝 Filling form fields by index...');
    
    await Runtime.evaluate({
      expression: `
        const inputs = document.querySelectorAll('input');
        const selects = document.querySelectorAll('select');
        const textareas = document.querySelectorAll('textarea');
        
        const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const nativeTextareaSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        
        // inputs[0] = Name (text)
        if (inputs[0]) {
          nativeInputSetter.call(inputs[0], 'Test Customer');
          inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
        }
        
        // inputs[1] = Phone (tel)
        if (inputs[1]) {
          nativeInputSetter.call(inputs[1], '0555123456');
          inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
        }
        
        // inputs[2] = Email
        if (inputs[2]) {
          nativeInputSetter.call(inputs[2], 'test@example.com');
          inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
        }
        
        // selects[0] = Wilaya
        if (selects[0]) {
          selects[0].value = '16';
          selects[0].dispatchEvent(new Event('change', { bubbles: true }));
        }
        
        // textareas[0] = Address (skip any hidden ones)
        const visibleTextareas = Array.from(textareas).filter(t => t.offsetParent !== null);
        if (visibleTextareas[0]) {
          nativeTextareaSetter.call(visibleTextareas[0], '123 Rue Test, Alger');
          visibleTextareas[0].dispatchEvent(new Event('input', { bubbles: true }));
        }
        
        'Fields filled'
      `
    });
    console.log('   ✓ All fields filled');

    await new Promise(r => setTimeout(r, 500));

    // Verify
    const values = await Runtime.evaluate({
      expression: `
        const inputs = document.querySelectorAll('input');
        JSON.stringify({
          name: inputs[0]?.value,
          phone: inputs[1]?.value,
          email: inputs[2]?.value,
          wilaya: document.querySelector('select')?.value,
          address: document.querySelector('textarea')?.value
        })
      `
    });
    console.log('\n🔍 Form values:', JSON.parse(values.result.value));

    // Submit
    console.log('\n🚀 Submitting order...');
    await Runtime.evaluate({
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Confirmer'));
        if (btn) {
          btn.click();
          'clicked';
        }
      `
    });

    // Wait for redirect
    console.log('⏳ Waiting for redirect...');
    await new Promise(r => setTimeout(r, 6000));

    const url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('📍 Final URL:', url.result.value);

    if (url.result.value.includes('chargily') || url.result.value.includes('pay.')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily payment page!');
      
      // Get the Chargily page content
      const chargilyPage = await Runtime.evaluate({
        expression: `document.body?.innerText?.substring(0, 500)`
      });
      console.log('\nChargily page:', chargilyPage.result.value);
    } else {
      const pageContent = await Runtime.evaluate({
        expression: `document.body?.innerText?.substring(0, 800)`
      });
      console.log('\nPage content:', pageContent.result.value);
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

completeCheckout();
