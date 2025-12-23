const CDP = require('chrome-remote-interface');

async function typeText(client, text) {
  const { Input } = client;
  for (const char of text) {
    await Input.dispatchKeyEvent({ type: 'keyDown', text: char });
    await Input.dispatchKeyEvent({ type: 'keyUp', text: char });
  }
}

async function keyboardTest() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page, Input, DOM } = client;
    await Promise.all([Runtime.enable(), Page.enable(), DOM.enable(), Input.enable()]);
    console.log('✅ Connected!\n');

    // Navigate to checkout
    console.log('📍 Navigating to checkout...');
    await Page.navigate({ url: 'http://localhost:3000/stores/ahmed-grocery/checkout' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 3000));

    // Focus on name input and type
    console.log('\n📝 Typing in form fields...');
    
    // Name field
    await Runtime.evaluate({
      expression: `document.querySelectorAll('input')[0].focus()`
    });
    await new Promise(r => setTimeout(r, 200));
    await typeText(client, 'Test Customer');
    console.log('   ✓ Name typed');

    // Phone field
    await Runtime.evaluate({
      expression: `document.querySelectorAll('input')[1].focus()`
    });
    await new Promise(r => setTimeout(r, 200));
    await typeText(client, '0555123456');
    console.log('   ✓ Phone typed');

    // Email field
    await Runtime.evaluate({
      expression: `document.querySelectorAll('input')[2].focus()`
    });
    await new Promise(r => setTimeout(r, 200));
    await typeText(client, 'test@example.com');
    console.log('   ✓ Email typed');

    // Wilaya select
    await Runtime.evaluate({
      expression: `
        const select = document.querySelector('select');
        if (select) {
          select.value = '16';
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      `
    });
    console.log('   ✓ Wilaya selected');

    // Address textarea
    await Runtime.evaluate({
      expression: `document.querySelector('textarea').focus()`
    });
    await new Promise(r => setTimeout(r, 200));
    await typeText(client, '123 Rue Test');
    console.log('   ✓ Address typed');

    await new Promise(r => setTimeout(r, 500));

    // Check form values
    const values = await Runtime.evaluate({
      expression: `
        (function() {
          const inputs = document.querySelectorAll('input');
          return 'Name: ' + inputs[0]?.value + ' | Phone: ' + inputs[1]?.value + ' | Email: ' + inputs[2]?.value;
        })()
      `
    });
    console.log('\n🔍 Form values:', values.result.value);

    // Click card payment
    console.log('\n💳 Selecting card payment...');
    await Runtime.evaluate({
      expression: `
        const divs = document.querySelectorAll('div[class*="cursor-pointer"]');
        for (const div of divs) {
          if (div.innerText?.includes('EDAHABIA')) {
            div.click();
            break;
          }
        }
      `
    });
    await new Promise(r => setTimeout(r, 300));

    // Submit
    console.log('\n🚀 Submitting...');
    await Runtime.evaluate({
      expression: `
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Confirmer'));
        if (btn) btn.click();
      `
    });

    // Wait
    console.log('   Waiting for redirect...');
    await new Promise(r => setTimeout(r, 10000));

    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('\n📍 Final URL:', url.result.value);

    if (url.result.value.includes('chargily')) {
      console.log('\n🎉 SUCCESS! Redirected to Chargily!');
    } else {
      const content = await Runtime.evaluate({
        expression: 'document.body?.innerText?.substring(0, 600)'
      });
      console.log('\nPage:', content.result.value);
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

keyboardTest();
