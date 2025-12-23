# Chrome DevTools Protocol Automation Guide

## How I Accessed Chrome DevTools for Automated Testing

This document explains how to programmatically control Chrome browser for testing and automation using the Chrome DevTools Protocol (CDP).

## Step-by-Step Process

### 1. Launch Chrome with Remote Debugging Enabled

The key is to start Chrome with special flags that enable remote debugging:

```bash
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" \
  --remote-debugging-port=9222 \
  --user-data-dir="%TEMP%\chrome-debug-fresh" \
  http://localhost:3005/stores/ahmed-grocery/auth/signup
```

**Flags Explained:**
- `--remote-debugging-port=9222`: Opens a WebSocket server on port 9222 for DevTools Protocol
- `--user-data-dir="%TEMP%\chrome-debug-fresh"`: Uses a temporary profile (avoids conflicts with your main Chrome)
- Final URL: The page to navigate to on startup

### 2. Verify Chrome DevTools Protocol is Accessible

Check if Chrome is ready to receive commands:

```bash
curl http://localhost:9222/json
```

**Expected Response:**
```json
[{
  "description": "",
  "devtoolsFrontendUrl": "https://chrome-devtools-frontend.appspot.com/...",
  "id": "7DA5A42AB2EA4A1776A02EED814D78EA",
  "title": "Grocery PWA Platform",
  "type": "page",
  "url": "http://localhost:3005/stores/ahmed-grocery/auth/signup",
  "webSocketDebuggerUrl": "ws://localhost:9222/devtools/page/..."
}]
```

This gives you:
- **Page ID**: Unique identifier for the tab
- **WebSocket URL**: For real-time communication
- **Current URL**: What page is loaded

### 3. Install Chrome Remote Interface Library

```bash
npm install chrome-remote-interface
```

This npm package provides a Node.js API for Chrome DevTools Protocol.

### 4. Write Automation Script

Create a Node.js script that connects to Chrome and controls the page:

```javascript
const CDP = require('chrome-remote-interface');

async function testSignup() {
  // Connect to Chrome on port 9222
  const client = await CDP({ port: 9222 });

  const { Runtime, Page, Network } = client;

  // Enable necessary domains
  await Runtime.enable();
  await Page.enable();
  await Network.enable();

  // Navigate to a page
  await Page.navigate({ url: 'http://localhost:3005/stores/ahmed-grocery/auth/signup' });
  await Page.loadEventFired();

  // Execute JavaScript on the page
  await Runtime.evaluate({
    expression: `document.querySelector('input[name="email"]').value = 'user2@email.com';`
  });

  // Submit form
  await Runtime.evaluate({
    expression: `document.querySelector('form').submit();`
  });

  // Take screenshot
  const screenshot = await Page.captureScreenshot({ format: 'png' });
  fs.writeFileSync('screenshot.png', Buffer.from(screenshot.data, 'base64'));

  await client.close();
}
```

### 5. Run the Automation

```bash
node scripts/chrome-signup-test.js
```

## Available Chrome DevTools Protocol Domains

The CDP is organized into "domains" - each provides different capabilities:

### **Runtime Domain**
Execute JavaScript on the page:
```javascript
await Runtime.evaluate({
  expression: 'document.title',
  returnByValue: true
});
```

### **Page Domain**
Control page navigation and take screenshots:
```javascript
await Page.navigate({ url: 'https://example.com' });
await Page.captureScreenshot({ format: 'png' });
```

### **Network Domain**
Monitor network requests and responses:
```javascript
Network.requestWillBeSent((params) => {
  console.log('Request:', params.request.url);
});
```

### **DOM Domain**
Query and manipulate the DOM:
```javascript
const { root } = await DOM.getDocument();
const { nodeId } = await DOM.querySelector({
  nodeId: root.nodeId,
  selector: 'input[name="email"]'
});
```

### **Input Domain**
Simulate user input (clicks, typing):
```javascript
await Input.dispatchMouseEvent({
  type: 'mousePressed',
  x: 100,
  y: 100,
  button: 'left',
  clickCount: 1
});
```

## Key Capabilities

### ✅ What You Can Do

1. **Fill Forms**: Set input values programmatically
2. **Click Buttons**: Simulate user interactions
3. **Monitor Network**: Track API calls and responses
4. **Take Screenshots**: Capture visual state
5. **Execute JavaScript**: Run any code in page context
6. **Navigate Pages**: Control browser navigation
7. **Inspect Console**: Read console.log output
8. **Manipulate DOM**: Query and modify elements
9. **Debug**: Set breakpoints, inspect variables
10. **Performance**: Measure page load times

### ❌ Common Pitfalls

1. **Timing Issues**: Pages need time to load
   - Solution: Use `Page.loadEventFired()` or wait for specific elements

2. **Form Submission Redirects**: Form submits may navigate away
   - Solution: Listen to `Page.frameNavigated` events

3. **React/Next.js Hydration**: Client-side JavaScript may override values
   - Solution: Wait for hydration, then fill forms

4. **CORS and Security**: Some operations blocked by security policies
   - Solution: Use proper user-data-dir and flags

## Troubleshooting

### Chrome Won't Start with Debugging
```bash
# Kill existing Chrome processes
taskkill //F //IM chrome.exe

# Wait a moment
timeout /t 2

# Restart with debugging
start chrome.exe --remote-debugging-port=9222 ...
```

### Can't Connect to Port 9222
```bash
# Check if port is in use
netstat -ano | findstr :9222

# Or check with curl
curl http://localhost:9222/json
```

### Script Errors with "Cannot read properties"
- Chrome navigated away before script finished
- Add proper waits and navigation event listeners
- Check if elements exist before accessing them

## Advanced Techniques

### 1. Wait for Specific Elements
```javascript
async function waitForElement(selector, timeout = 5000) {
  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    const result = await Runtime.evaluate({
      expression: `!!document.querySelector('${selector}')`
    });
    if (result.result.value) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Element ${selector} not found`);
}
```

### 2. Listen for Navigation Events
```javascript
Page.frameNavigated(async (params) => {
  console.log('Navigated to:', params.frame.url);
});
```

### 3. Intercept Network Requests
```javascript
await Network.setRequestInterception({
  patterns: [{ urlPattern: '*' }]
});

Network.requestIntercepted(async (params) => {
  // Modify or block requests
  await Network.continueInterceptedRequest({
    interceptionId: params.interceptionId
  });
});
```

## Real-World Example: Testing Signup Flow

```javascript
const CDP = require('chrome-remote-interface');

async function testCompleteSignupFlow() {
  const client = await CDP({ port: 9222 });
  const { Runtime, Page, Network } = client;

  await Runtime.enable();
  await Page.enable();
  await Network.enable();

  try {
    // 1. Navigate to signup
    console.log('📍 Navigating to signup page...');
    await Page.navigate({
      url: 'http://localhost:3005/stores/ahmed-grocery/auth/signup'
    });
    await Page.loadEventFired();

    // 2. Wait for React hydration
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 3. Fill form fields
    console.log('📝 Filling form...');
    await Runtime.evaluate({
      expression: `
        document.querySelector('input[name="name"]').value = 'User Two';
        document.querySelector('input[name="email"]').value = 'user2@email.com';
        document.querySelector('input[name="password"]').value = 'password123';
        document.querySelector('input[name="confirmPassword"]').value = 'password123';
      `
    });

    // 4. Listen for form submission
    let formSubmitted = false;
    Page.frameNavigated(() => {
      formSubmitted = true;
    });

    // 5. Submit form
    console.log('🚀 Submitting form...');
    await Runtime.evaluate({
      expression: `document.querySelector('button[type="submit"]').click();`
    });

    // 6. Wait for navigation
    await new Promise(resolve => setTimeout(resolve, 3000));

    // 7. Check result
    const currentUrl = await Runtime.evaluate({
      expression: 'window.location.href'
    });

    console.log('✅ Final URL:', currentUrl.result.value);

    // 8. Take screenshot
    const screenshot = await Page.captureScreenshot({ format: 'png' });
    require('fs').writeFileSync('signup-result.png',
      Buffer.from(screenshot.data, 'base64'));
    console.log('📸 Screenshot saved');

  } finally {
    await client.close();
  }
}

testCompleteSignupFlow().catch(console.error);
```

## Resources

- [Chrome DevTools Protocol Documentation](https://chromedevtools.github.io/devtools-protocol/)
- [chrome-remote-interface npm package](https://www.npmjs.com/package/chrome-remote-interface)
- [Puppeteer](https://pptr.dev/) - Higher-level API built on CDP
- [Playwright](https://playwright.dev/) - Cross-browser automation

## Summary

**The key steps are:**

1. ✅ Launch Chrome with `--remote-debugging-port=9222`
2. ✅ Verify connection with `curl http://localhost:9222/json`
3. ✅ Install `chrome-remote-interface` npm package
4. ✅ Write Node.js script using CDP API
5. ✅ Run script to automate browser interactions

This approach gives you full programmatic control over Chrome for testing, automation, and debugging!
