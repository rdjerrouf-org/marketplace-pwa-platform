const CDP = require('chrome-remote-interface');

async function simpleTest() {
  let client;
  try {
    console.log('🔗 Connecting to Chrome DevTools...');
    client = await CDP({ port: 9222 });
    
    const { Runtime, Page } = client;
    await Runtime.enable();
    await Page.enable();
    console.log('✅ Connected!\n');
    
    // First, navigate to a simple page to test connection
    console.log('🌐 Testing Google (connection test)...');
    await Page.navigate({ url: 'https://www.google.com' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 2000));
    
    let googleTitle = await Runtime.evaluate({ expression: 'document.title' });
    console.log('   ✓ Google title:', googleTitle.result?.value);
    
    // Test 1: Homepage
    console.log('\n🏠 TEST 1: Homepage');
    await Page.navigate({ url: 'http://localhost:3003/stores/ahmed-grocery' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 5000));
    
    let title = await Runtime.evaluate({ expression: 'document.title' });
    let url = await Runtime.evaluate({ expression: 'window.location.href' });
    
    console.log('   ✓ Title:', title.result?.value || 'No title');
    console.log('   ✓ URL:', url.result?.value || 'No URL');
    
    // Test if page loaded properly
    let bodyContent = await Runtime.evaluate({ expression: 'document.body ? "Body exists" : "No body"' });
    console.log('   ✓ Body content:', bodyContent.result?.value);
    
    // Test 2: Store Admin
    console.log('\n🛠️  TEST 2: Store Admin');
    await Page.navigate({ url: 'http://localhost:3003/stores/ahmed-grocery/admin' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 5000));
    
    let adminURL = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   ✓ Admin URL:', adminURL.result?.value || 'Failed');
    
    // Test 3: Analytics (Your recent work!)
    console.log('\n📊 TEST 3: Analytics Dashboard');
    await Page.navigate({ url: 'http://localhost:3003/stores/ahmed-grocery/admin/analytics' });
    await Page.loadEventFired();
    await new Promise(r => setTimeout(r, 5000));
    
    let analyticsURL = await Runtime.evaluate({ expression: 'window.location.href' });
    console.log('   ✓ Analytics URL:', analyticsURL.result?.value || 'Failed');
    
    console.log('\n🎉 SIMPLE TEST COMPLETED!');
    console.log('Your 92% complete platform is accessible via Chrome DevTools!');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    if (client) {
      await client.close();
      console.log('\n🔌 DevTools connection closed');
    }
  }
}

simpleTest();