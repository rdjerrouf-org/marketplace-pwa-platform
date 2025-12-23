const CDP = require('chrome-remote-interface');

async function paymentTest() {
  let client;
  try {
    console.log('�� Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    console.log('✅ Connected!\n');

    // Check current page
    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('📍 Current URL:', url.result.value);

    // If on checkout, get detailed form structure
    const formAnalysis = await Runtime.evaluate({
      expression: `
        (function() {
          // Find payment method buttons (they're divs with onClick)
          const paymentDivs = document.querySelectorAll('[class*="cursor-pointer"]');
          const paymentOptions = [];
          paymentDivs.forEach((div, i) => {
            const text = div.innerText;
            if (text && (text.includes('livraison') || text.includes('EDAHABIA') || text.includes('carte') || text.includes('استلام') || text.includes('بطاقة'))) {
              paymentOptions.push({index: i, text: text.substring(0, 100)});
            }
          });
          
          // Get inputs
          const inputs = document.querySelectorAll('input');
          const inputInfo = [];
          inputs.forEach((inp, i) => {
            inputInfo.push({
              index: i, 
              type: inp.type, 
              value: inp.value?.substring(0, 20) || '',
              placeholder: inp.placeholder?.substring(0, 30) || ''
            });
          });
          
          return JSON.stringify({
            paymentOptions: paymentOptions,
            inputs: inputInfo,
            pageUrl: window.location.href
          });
        })()
      `
    });
    const analysis = JSON.parse(formAnalysis.result.value);
    console.log('\n📋 Form Analysis:');
    console.log('   Inputs:', analysis.inputs);
    console.log('   Payment options:', analysis.paymentOptions);

    // Fill form fields properly - targeting by visible label
    console.log('\n📝 Filling form with direct DOM manipulation...');
    
    await Runtime.evaluate({
      expression: `
        (function() {
          // Get all text inputs and textareas
          const allInputs = document.querySelectorAll('input[type="text"], input[type="tel"], input[type="email"], textarea, select');
          const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          const nativeTextareaSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
          
          allInputs.forEach((input, index) => {
            const type = input.type || input.tagName.toLowerCase();
            let value = '';
            
            if (type === 'text' && index === 0) value = 'Test Customer';
            else if (type === 'tel') value = '0555123456';
            else if (type === 'email') value = 'test@example.com';
            else if (type === 'textarea') value = '123 Rue Test, Alger';
            else if (type === 'select-one' || input.tagName === 'SELECT') {
              input.value = '16';
              input.dispatchEvent(new Event('change', { bubbles: true }));
              return;
            }
            
            if (value) {
              const setter = input.tagName === 'TEXTAREA' ? nativeTextareaSetter : nativeInputSetter;
              setter.call(input, value);
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          return 'Form filled';
        })()
      `
    });
    
    await new Promise(r => setTimeout(r, 500));

    // Verify form values
    const values = await Runtime.evaluate({
      expression: `
        (function() {
          const inputs = document.querySelectorAll('input[type="text"], input[type="tel"], input[type="email"]');
          return Array.from(inputs).map(i => i.value).join(' | ');
        })()
      `
    });
    console.log('   Values:', values.result.value);

    // Click on card/online payment option
    console.log('\n💳 Selecting card payment...');
    const paymentClick = await Runtime.evaluate({
      expression: `
        (function() {
          // Find the card payment option by looking for CreditCard icon or EDAHABIA text
          const divs = document.querySelectorAll('div[class*="cursor-pointer"], div[class*="border-2"]');
          for (const div of divs) {
            const text = div.innerText || '';
            if (text.includes('EDAHABIA') || text.includes('CIB') || text.includes('carte') || text.includes('بطاقة')) {
              div.click();
              return 'Clicked card payment: ' + text.substring(0, 50);
            }
          }
          return 'Card payment option not found';
        })()
      `
    });
    console.log('   ', paymentClick.result.value);
    
    await new Promise(r => setTimeout(r, 500));

    // Submit
    console.log('\n🚀 Submitting order...');
    await Runtime.evaluate({
      expression: `
        const submitBtn = Array.from(document.querySelectorAll('button')).find(b => 
          b.textContent?.includes('Confirmer') || b.textContent?.includes('أكد')
        );
        if (submitBtn) submitBtn.click();
      `
    });

    // Wait for redirect
    console.log('   Waiting for redirect...');
    await new Promise(r => setTimeout(r, 10000));

    url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('\n📍 Final URL:', url.result.value);

    if (url.result.value.includes('chargily') || url.result.value.includes('pay.')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily payment!');
      const chargilyPage = await Runtime.evaluate({
        expression: 'document.body?.innerText?.substring(0, 800) || "No content"'
      });
      console.log('\nChargily page:\n', chargilyPage.result.value);
    } else {
      const content = await Runtime.evaluate({
        expression: 'document.body?.innerText?.substring(0, 1000) || "No content"'
      });
      console.log('\nPage content:', content.result.value);
    }

  } catch (err) {
    console.error('❌ Error:', err.message, err.stack);
  } finally {
    if (client) await client.close();
  }
}

paymentTest();
