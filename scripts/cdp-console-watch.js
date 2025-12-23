const CDP = require('chrome-remote-interface');

async function watchConsole() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome...');
    client = await CDP({ port: 9222 });
    const { Runtime, Page, Console, Log } = client;
    
    await Promise.all([Runtime.enable(), Page.enable(), Console.enable(), Log.enable()]);
    
    // Capture console messages
    Runtime.consoleAPICalled(({ type, args }) => {
      const values = args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
      console.log(`[CONSOLE.${type.toUpperCase()}]`, values);
    });
    
    // Capture exceptions
    Runtime.exceptionThrown(({ exceptionDetails }) => {
      console.log('[EXCEPTION]', exceptionDetails.text, exceptionDetails.exception?.description || '');
    });
    
    // Capture network errors via Log
    Log.entryAdded(({ entry }) => {
      if (entry.level === 'error' || entry.level === 'warning') {
        console.log(`[${entry.level.toUpperCase()}]`, entry.text);
      }
    });

    console.log('✅ Connected! Watching console...');
    console.log('📍 Current page - checking URL...\n');
    
    const url = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('Current URL:', url.result.value);
    
    // Check current page state
    const pageState = await Runtime.evaluate({
      expression: `
        (function() {
          const inputs = document.querySelectorAll('input');
          const textarea = document.querySelector('textarea');
          const select = document.querySelector('select');
          return JSON.stringify({
            url: window.location.href,
            inputCount: inputs.length,
            name: inputs[0]?.value || '',
            phone: inputs[1]?.value || '',
            email: inputs[2]?.value || '',
            wilaya: select?.value || '',
            address: textarea?.value || '',
            buttons: Array.from(document.querySelectorAll('button')).map(b => b.textContent?.trim()).slice(0,5)
          }, null, 2);
        })()
      `
    });
    console.log('\n📋 Page State:', pageState.result.value);
    
    console.log('\n⏳ Listening for 60 seconds... Fill the form manually in the browser.');
    console.log('   I will capture all console output and errors.\n');
    
    // Keep listening
    await new Promise(r => setTimeout(r, 60000));
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (client) await client.close();
  }
}

watchConsole();
