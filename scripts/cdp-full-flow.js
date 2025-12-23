const CDP = require('chrome-remote-interface');

async function fullPaymentFlow() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    console.log('✅ Connected!\n');

    // Step 1: Login first
    console.log('1️⃣ Logging in...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/auth/signin' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));

    // Check if already logged in (redirected away from signin)
    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    if (!url.result.value.includes('signin')) {
      console.log('   Already logged in! URL:', url.result.value);
    } else {
      // Fill login
      await Runtime.evaluate({
        expression: `
          const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          const emailInput = document.querySelector('input[type="email"]');
          const passInput = document.querySelector('input[type="password"]');
          if (emailInput) {
            nativeInputSetter.call(emailInput, 'admin@ahmed-grocery.com');
            emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (passInput) {
            nativeInputSetter.call(passInput, 'password123');
            passInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
        `
      });
      await new Promise(r => setTimeout(r, 500));
      
      // Submit login
      await Runtime.evaluate({
        expression: `document.querySelector('button[type="submit"]')?.click()`
      });
      
      console.log('   Login form submitted, waiting...');
      await new Promise(r => setTimeout(r, 3000));
      
      url = await Runtime.evaluate({ expression: 'window.location.href' });
      console.log('   URL after login:', url.result.value);
    }

    // Step 2: Go to store and add product
    console.log('\n2️⃣ Adding product to cart...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));

    await Runtime.evaluate({
      expression: `
        const addBtn = Array.from(document.querySelectorAll('button')).find(b => 
          b.textContent?.includes('Ajouter') || b.textContent?.includes('إضافة')
        );
        if (addBtn) addBtn.click();
      `
    });
    console.log('   Product added');
    await new Promise(r => setTimeout(r, 1000));

    // Step 3: Go to checkout
    console.log('\n3️⃣ Going to checkout...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 3000));

    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   URL:', url.result.value);

    // Check if redirected to signin
    if (url.result.value.includes('signin')) {
      console.log('   ❌ Not authenticated - need to login first');
      return;
    }

    // Step 4: Fill checkout form
    console.log('\n4️⃣ Filling checkout form...');
    await Runtime.evaluate({
      expression: `
        const inputs = document.querySelectorAll('input');
        const selects = document.querySelectorAll('select');
        const textareas = document.querySelectorAll('textarea');
        const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const nativeTextareaSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        
        if (inputs[0]) { nativeInputSetter.call(inputs[0], 'Test Customer'); inputs[0].dispatchEvent(new Event('input', { bubbles: true })); }
        if (inputs[1]) { nativeInputSetter.call(inputs[1], '0555123456'); inputs[1].dispatchEvent(new Event('input', { bubbles: true })); }
        if (inputs[2]) { nativeInputSetter.call(inputs[2], 'test@example.com'); inputs[2].dispatchEvent(new Event('input', { bubbles: true })); }
        if (selects[0]) { selects[0].value = '16'; selects[0].dispatchEvent(new Event('change', { bubbles: true })); }
        if (textareas[0]) { nativeTextareaSetter.call(textareas[0], '123 Rue Test, Alger'); textareas[0].dispatchEvent(new Event('input', { bubbles: true })); }
      `
    });
    console.log('   Form filled');
    await new Promise(r => setTimeout(r, 500));

    // Check for payment options
    const paymentCheck = await Runtime.evaluate({
      expression: `
        (function() {
          const radios = document.querySelectorAll('input[type="radio"]');
          const text = document.body?.innerText || '';
          return {
            hasRadios: radios.length,
            hasOnlinePayment: text.includes('EDAHABIA') || text.includes('CIB') || text.includes('ligne'),
            hasCashOption: text.includes('espèces') || text.includes('cash') || text.includes('نقدي')
          };
        })()
      `
    });
    console.log('   Payment options:', paymentCheck.result.value);

    // Select online payment if available
    await Runtime.evaluate({
      expression: `
        const radios = document.querySelectorAll('input[type="radio"]');
        for (const radio of radios) {
          const label = radio.closest('label')?.innerText || '';
          if (label.includes('EDAHABIA') || label.includes('CIB') || label.includes('ligne') || radio.value === 'online') {
            radio.click();
            break;
          }
        }
      `
    });
    await new Promise(r => setTimeout(r, 500));

    // Step 5: Submit order
    console.log('\n5️⃣ Submitting order...');
    await Runtime.evaluate({
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => 
          b.textContent?.includes('Confirmer') || b.textContent?.includes('أكد')
        );
        if (btn) btn.click();
      `
    });
    
    console.log('   Waiting for redirect...');
    await new Promise(r => setTimeout(r, 8000));

    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('\n📍 Final URL:', url.result.value);

    if (url.result.value.includes('chargily') || url.result.value.includes('pay.')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily payment!');
    } else {
      const content = await Runtime.evaluate({
        expression: 'document.body?.innerText?.substring(0, 600) || "No content"'
      });
      console.log('\nPage content:', content.result.value);
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

fullPaymentFlow();
