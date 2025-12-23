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
    await new Promise(r => setTimeout(r, 3000));

    // Fill form using native setters
    console.log('\n📝 Filling form...');
    
    const fillResult = await Runtime.evaluate({
      expression: `
        (function() {
          const inputs = document.querySelectorAll('input');
          const selects = document.querySelectorAll('select');
          const textareas = document.querySelectorAll('textarea');
          
          const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          const nativeTextareaSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
          
          let filled = [];
          
          // inputs[0] = Name
          if (inputs[0]) {
            nativeInputSetter.call(inputs[0], 'Test Customer');
            inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
            filled.push('name');
          }
          
          // inputs[1] = Phone
          if (inputs[1]) {
            nativeInputSetter.call(inputs[1], '0555123456');
            inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
            filled.push('phone');
          }
          
          // inputs[2] = Email
          if (inputs[2]) {
            nativeInputSetter.call(inputs[2], 'test@example.com');
            inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
            filled.push('email');
          }
          
          // Wilaya select
          if (selects[0]) {
            selects[0].value = '16';
            selects[0].dispatchEvent(new Event('change', { bubbles: true }));
            filled.push('wilaya');
          }
          
          // Address textarea (first visible one)
          if (textareas[0]) {
            nativeTextareaSetter.call(textareas[0], '123 Rue Test, Alger');
            textareas[0].dispatchEvent(new Event('input', { bubbles: true }));
            filled.push('address');
          }
          
          return 'Filled: ' + filled.join(', ');
        })()
      `
    });
    console.log('   ', fillResult.result.value);

    await new Promise(r => setTimeout(r, 1000));

    // Log current values
    const valuesResult = await Runtime.evaluate({
      expression: `
        (function() {
          const inputs = document.querySelectorAll('input');
          return 'Values - Name: ' + (inputs[0]?.value || 'empty') + 
                 ', Phone: ' + (inputs[1]?.value || 'empty') + 
                 ', Email: ' + (inputs[2]?.value || 'empty');
        })()
      `
    });
    console.log('🔍', valuesResult.result.value);

    // Submit
    console.log('\n🚀 Submitting order...');
    const submitResult = await Runtime.evaluate({
      expression: `
        (function() {
          const btn = Array.from(document.querySelectorAll('button')).find(b => 
            b.textContent && b.textContent.includes('Confirmer')
          );
          if (btn) {
            btn.click();
            return 'Clicked submit button';
          }
          return 'Submit button not found';
        })()
      `
    });
    console.log('   ', submitResult.result.value);

    // Wait for navigation
    console.log('\n⏳ Waiting for redirect...');
    await new Promise(r => setTimeout(r, 8000));

    const urlResult = await Runtime.evaluate({ expression: 'window.location.href' });
    const finalUrl = urlResult.result.value;
    console.log('📍 Final URL:', finalUrl);

    if (finalUrl.includes('chargily') || finalUrl.includes('pay.chargily')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily payment page!');
      const pagePreview = await Runtime.evaluate({
        expression: 'document.body ? document.body.innerText.substring(0, 600) : "No body"'
      });
      console.log('\nChargily page preview:\n', pagePreview.result.value);
    } else if (finalUrl.includes('order-confirmation') || finalUrl.includes('success')) {
      console.log('\n🎉 Order placed successfully!');
    } else {
      console.log('\n⚠️ Still on checkout - checking for errors...');
      const pageContent = await Runtime.evaluate({
        expression: 'document.body ? document.body.innerText.substring(0, 1000) : "No body"'
      });
      console.log('\nPage content:\n', pageContent.result.value);
    }

    console.log('\n✅ Test complete!');

  } catch (err) {
    console.error('❌ Error:', err.message, err.stack);
  } finally {
    if (client) await client.close();
  }
}

completeCheckout();
