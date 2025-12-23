const CDP = require('chrome-remote-interface');

async function watchConsole() {
  try {
    console.log('🔗 Finding browser targets...');
    
    // List all available targets
    const targets = await CDP.List({ port: 9222 });
    console.log('\n📋 Available targets:');
    targets.forEach((t, i) => {
      console.log(`  ${i}: [${t.type}] ${t.title?.substring(0, 50)} - ${t.url?.substring(0, 60)}`);
    });
    
    // Find the page target (not devtools)
    const pageTarget = targets.find(t => 
      t.type === 'page' && 
      !t.url.includes('devtools://') && 
      !t.url.includes('chrome://') &&
      t.url.includes('localhost')
    );
    
    if (!pageTarget) {
      console.log('\n❌ No localhost page found. Please open http://localhost:3000/stores/ahmed-grocery/checkout in Chrome.');
      return;
    }
    
    console.log('\n✅ Found page target:', pageTarget.url);
    
    // Connect to the specific target
    const client = await CDP({ target: pageTarget.id, port: 9222 });
    const { Runtime, Page, Console, Log, Network } = client;
    
    await Promise.all([
      Runtime.enable(), 
      Page.enable(), 
      Console.enable(), 
      Log.enable(),
      Network.enable()
    ]);
    
    // Capture console messages
    Runtime.consoleAPICalled(({ type, args }) => {
      const values = args.map(a => a.value || a.description || JSON.stringify(a)).join(' ');
      console.log(`[CONSOLE.${type.toUpperCase()}]`, values);
    });
    
    // Capture exceptions
    Runtime.exceptionThrown(({ exceptionDetails }) => {
      console.log('[EXCEPTION]', exceptionDetails.text, exceptionDetails.exception?.description || '');
    });
    
    // Capture network requests
    Network.requestWillBeSent(({ request }) => {
      if (request.url.includes('/api/') || request.url.includes('chargily')) {
        console.log('[REQUEST]', request.method, request.url);
      }
    });
    
    Network.responseReceived(({ response }) => {
      if (response.url.includes('/api/') || response.url.includes('chargily')) {
        console.log('[RESPONSE]', response.status, response.url);
      }
    });

    // Log errors
    Log.entryAdded(({ entry }) => {
      if (entry.level === 'error' || entry.level === 'warning') {
        console.log(`[${entry.level.toUpperCase()}]`, entry.text);
      }
    });

    console.log('\n✅ Connected and listening!');
    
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
            address: textarea?.value || ''
          }, null, 2);
        })()
      `
    });
    console.log('\n📋 Current form state:', pageState.result.value);
    
    console.log('\n⏳ Watching for 120 seconds...');
    console.log('   👉 Please fill the form manually in Chrome and click submit.');
    console.log('   👉 I will capture all console logs, errors, and API calls.\n');
    
    await new Promise(r => setTimeout(r, 120000));
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

watchConsole();
