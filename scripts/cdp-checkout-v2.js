const CDP = require('chrome-remote-interface');

async function typeIntoInput(Runtime, selector, value) {
  // Use Input.insertText for more reliable input
  await Runtime.evaluate({
    expression: `
      const input = document.querySelector('${selector}');
      if (input) {
        input.focus();
        input.value = '';
        // Simulate typing
        for (const char of '${value}') {
          input.value += char;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.blur();
      }
    `
  });
}

async function completeCheckout() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page, Input, DOM } = client;
    await Promise.all([Runtime.enable(), Page.enable(), DOM.enable()]);
    console.log('✅ Connected!\n');

    // Navigate to checkout
    console.log('📍 Navigating to checkout...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));

    // Get all inputs to understand form structure
    const formInfo = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          inputs: Array.from(document.querySelectorAll('input, select, textarea')).map(el => ({
            tag: el.tagName,
            type: el.type,
            name: el.name,
            id: el.id,
            placeholder: el.placeholder
          }))
        })
      `
    });
    console.log('Form inputs:', JSON.parse(formInfo.result.value).inputs);

    // Fill form using native setter (bypass React)
    console.log('\n📝 Filling form with native setter...');
    
    // Name
    await Runtime.evaluate({
      expression: `
        const input = document.querySelector('input[name="name"]') || document.querySelectorAll('input[type="text"]')[0];
        if (input) {
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          nativeInputValueSetter.call(input, 'Test Customer');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Name');

    // Phone
    await Runtime.evaluate({
      expression: `
        const input = document.querySelector('input[name="phone"]') || document.querySelector('input[type="tel"]');
        if (input) {
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          nativeInputValueSetter.call(input, '0555123456');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Phone');

    // Email
    await Runtime.evaluate({
      expression: `
        const input = document.querySelector('input[type="email"]');
        if (input) {
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          nativeInputValueSetter.call(input, 'test@example.com');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Email');

    // Address - might be textarea
    await Runtime.evaluate({
      expression: `
        const input = document.querySelector('textarea') || document.querySelector('input[name="address"]');
        if (input) {
          const proto = input.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(proto, 'value').set;
          nativeInputValueSetter.call(input, '123 Rue Test, Alger');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Address');

    // Wilaya
    await Runtime.evaluate({
      expression: `
        const select = document.querySelector('select');
        if (select) {
          select.value = '16';
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Wilaya');

    await new Promise(r => setTimeout(r, 500));

    // Verify values
    const values = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          name: (document.querySelector('input[name="name"]') || document.querySelectorAll('input[type="text"]')[0])?.value,
          phone: (document.querySelector('input[name="phone"]') || document.querySelector('input[type="tel"]'))?.value,
          email: document.querySelector('input[type="email"]')?.value,
          wilaya: document.querySelector('select')?.value
        })
      `
    });
    console.log('\n🔍 Form values:', JSON.parse(values.result.value));

    // Submit
    console.log('\n🚀 Submitting...');
    await Runtime.evaluate({
      expression: `
        const btn = document.querySelector('button[type="submit"]') || Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Confirmer'));
        if (btn) btn.click();
      `
    });

    // Wait for response
    await new Promise(r => setTimeout(r, 5000));

    const url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('📍 Final URL:', url.result.value);

    if (url.result.value.includes('chargily') || url.result.value.includes('pay.')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily!');
    } else {
      const errors = await Runtime.evaluate({
        expression: `
          Array.from(document.querySelectorAll('.text-red-500, .text-destructive, [role="alert"]')).map(el => el.textContent).join(', ')
        `
      });
      console.log('Errors:', errors.result.value || 'None visible');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

completeCheckout();
