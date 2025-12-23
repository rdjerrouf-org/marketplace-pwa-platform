const CDP = require('chrome-remote-interface');

async function fillChargilyCredentials() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome DevTools...');
    client = await CDP({ port: 9222 });
    
    const { Runtime, Page } = client;
    await Promise.all([Runtime.enable(), Page.enable()]);
    
    console.log('✅ Connected!\n');
    
    // First, let's understand the form structure
    const formStructure = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          allInputs: Array.from(document.querySelectorAll('input')).map((input, i) => ({
            index: i,
            type: input.type,
            id: input.id,
            name: input.name,
            placeholder: input.placeholder,
            value: input.type === 'password' ? '(hidden)' : input.value?.substring(0, 20),
            parentText: input.closest('div')?.innerText?.substring(0, 50)
          })),
          allButtons: Array.from(document.querySelectorAll('button')).map((btn, i) => ({
            index: i,
            type: btn.type,
            text: btn.textContent?.substring(0, 50)
          }))
        })
      `
    });
    
    const structure = JSON.parse(formStructure.result.value);
    console.log('📋 Form Structure:');
    console.log('Inputs:', JSON.stringify(structure.allInputs, null, 2));
    console.log('Buttons:', JSON.stringify(structure.allButtons, null, 2));
    
    console.log('\n📝 Filling credentials...');
    
    // Click Test Mode button (first button with "Test" in it)
    const modeClick = await Runtime.evaluate({
      expression: `
        const buttons = Array.from(document.querySelectorAll('button'));
        const testBtn = buttons.find(b => b.textContent?.includes('Test Mode'));
        if (testBtn) {
          testBtn.click();
          'Clicked: ' + testBtn.textContent?.substring(0, 30);
        } else {
          'Test Mode button not found';
        }
      `
    });
    console.log('  Mode:', modeClick.result.value);
    await new Promise(r => setTimeout(r, 300));
    
    // Fill the password input (API key)
    const apiKeyFill = await Runtime.evaluate({
      expression: `
        const passwordInput = document.querySelector('input[type="password"]');
        if (passwordInput) {
          passwordInput.focus();
          passwordInput.value = 'test_sk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
          passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
          passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
          'API key filled';
        } else {
          'Password input not found';
        }
      `
    });
    console.log('  API Key:', apiKeyFill.result.value);
    await new Promise(r => setTimeout(r, 300));
    
    // Fill email input
    const emailFill = await Runtime.evaluate({
      expression: `
        const emailInput = document.querySelector('input[type="email"]');
        if (emailInput) {
          emailInput.focus();
          emailInput.value = 'test@ahmed-grocery.com';
          emailInput.dispatchEvent(new Event('input', { bubbles: true }));
          emailInput.dispatchEvent(new Event('change', { bubbles: true }));
          'Email filled: ' + emailInput.value;
        } else {
          'Email input not found';
        }
      `
    });
    console.log('  Email:', emailFill.result.value);
    await new Promise(r => setTimeout(r, 500));
    
    // Verify form values
    const preSubmit = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          passwordLen: document.querySelector('input[type="password"]')?.value?.length || 0,
          emailValue: document.querySelector('input[type="email"]')?.value || 'none'
        })
      `
    });
    console.log('\n🔍 Pre-submit:', JSON.parse(preSubmit.result.value));
    
    // Click save button
    console.log('\n💾 Clicking save...');
    const saveClick = await Runtime.evaluate({
      expression: `
        const buttons = Array.from(document.querySelectorAll('button'));
        const saveBtn = buttons.find(b => 
          b.textContent?.includes('حفظ') || 
          b.textContent?.includes('Enregistrer') ||
          b.textContent?.includes('Save')
        );
        if (saveBtn) {
          saveBtn.click();
          'Clicked: ' + saveBtn.textContent?.substring(0, 50);
        } else {
          'Save button not found';
        }
      `
    });
    console.log('  Save:', saveClick.result.value);
    
    // Wait for response
    console.log('\n⏳ Waiting...');
    await new Promise(r => setTimeout(r, 3000));
    
    // Check result
    const result = await Runtime.evaluate({
      expression: `
        JSON.stringify({
          toasts: Array.from(document.querySelectorAll('[data-sonner-toast], [role="status"]')).map(t => t.textContent),
          url: window.location.href
        })
      `
    });
    
    const resultData = JSON.parse(result.result.value);
    console.log('\n📊 Result:', resultData);
    console.log('\n✅ Done!');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

fillChargilyCredentials();
