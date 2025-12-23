# Chrome DevTools Quick Start Guide

## 🚀 How I Did It - Step by Step

### Step 1: Launch Chrome with Debugging (Windows)

```bash
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" ^
  --remote-debugging-port=9222 ^
  --user-data-dir="%TEMP%\chrome-debug" ^
  http://localhost:3005
```

**On Mac/Linux:**
```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome \
  --remote-debugging-port=9222 \
  --user-data-dir=/tmp/chrome-debug \
  http://localhost:3005 &
```

### Step 2: Verify It's Working

```bash
curl http://localhost:9222/json
```

You should see JSON with page information!

### Step 3: Install the Library

```bash
npm install chrome-remote-interface
```

### Step 4: Create a Test Script

**`test-chrome.js`:**
```javascript
const CDP = require('chrome-remote-interface');

async function test() {
  // Connect
  const client = await CDP({ port: 9222 });
  const { Runtime, Page } = client;

  await Runtime.enable();
  await Page.enable();

  // Execute JavaScript
  const result = await Runtime.evaluate({
    expression: 'document.title'
  });

  console.log('Page title:', result.result.value);

  // Take screenshot
  const screenshot = await Page.captureScreenshot();
  require('fs').writeFileSync('screenshot.png',
    Buffer.from(screenshot.data, 'base64'));

  await client.close();
}

test();
```

### Step 5: Run It!

```bash
node test-chrome.js
```

---

## 📋 Common Tasks

### Fill a Form

```javascript
await Runtime.evaluate({
  expression: `
    const input = document.querySelector('input[name="email"]');
    input.value = 'test@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  `
});
```

### Click a Button

```javascript
await Runtime.evaluate({
  expression: `document.querySelector('button[type="submit"]').click()`
});
```

### Wait for Element

```javascript
async function waitFor(Runtime, selector) {
  while (true) {
    const exists = await Runtime.evaluate({
      expression: `!!document.querySelector('${selector}')`
    });
    if (exists.result.value) return;
    await new Promise(r => setTimeout(r, 100));
  }
}

await waitFor(Runtime, '#my-element');
```

### Get Current URL

```javascript
const url = await Runtime.evaluate({
  expression: 'window.location.href'
});
console.log(url.result.value);
```

### Take Screenshot

```javascript
const screenshot = await Page.captureScreenshot({ format: 'png' });
fs.writeFileSync('page.png', Buffer.from(screenshot.data, 'base64'));
```

### Monitor Network

```javascript
await Network.enable();

Network.responseReceived((params) => {
  console.log('Response:', params.response.url, params.response.status);
});
```

---

## 🎯 Complete Example: Form Automation

```javascript
const CDP = require('chrome-remote-interface');
const fs = require('fs');

async function fillAndSubmitForm() {
  const client = await CDP({ port: 9222 });
  const { Runtime, Page, Network } = client;

  try {
    await Runtime.enable();
    await Page.enable();
    await Network.enable();

    console.log('✅ Connected');

    // Navigate
    await Page.navigate({ url: 'http://localhost:3005/signup' });
    await Page.loadEventFired();
    console.log('✅ Page loaded');

    // Wait for form
    await new Promise(r => setTimeout(r, 2000));

    // Fill form
    await Runtime.evaluate({
      expression: `
        function fill(name, value) {
          const el = document.querySelector(\`input[name="\${name}"]\`);
          el.value = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }

        fill('name', 'John Doe');
        fill('email', 'john@example.com');
        fill('password', 'password123');
      `
    });
    console.log('✅ Form filled');

    // Submit
    await Runtime.evaluate({
      expression: `document.querySelector('form').submit()`
    });
    console.log('✅ Form submitted');

    // Wait and check
    await new Promise(r => setTimeout(r, 3000));

    const finalUrl = await Runtime.evaluate({
      expression: 'window.location.href'
    });
    console.log('📍 Final URL:', finalUrl.result.value);

    // Screenshot
    const screenshot = await Page.captureScreenshot({ format: 'png' });
    fs.writeFileSync('result.png', Buffer.from(screenshot.data, 'base64'));
    console.log('📸 Screenshot saved');

  } finally {
    await client.close();
  }
}

fillAndSubmitForm().catch(console.error);
```

---

## 🐛 Troubleshooting

### Can't connect to port 9222?

```bash
# Windows
taskkill //F //IM chrome.exe

# Mac/Linux
killall -9 "Google Chrome"

# Then restart Chrome with debugging flags
```

### Element not found?

- Add `await new Promise(r => setTimeout(r, 2000))` after page load
- Use `waitFor()` function to wait for elements
- Check selector in browser console first

### React form not working?

Always trigger events:
```javascript
element.dispatchEvent(new Event('input', { bubbles: true }));
element.dispatchEvent(new Event('change', { bubbles: true }));
```

---

## 📚 What's Available?

### Core Domains:

- **Runtime** - Execute JavaScript
- **Page** - Navigate, screenshot, lifecycle
- **Network** - Monitor HTTP traffic
- **DOM** - Query and manipulate DOM
- **Input** - Simulate mouse/keyboard
- **Console** - Read console messages
- **Debugger** - Breakpoints, stepping
- **Performance** - Performance metrics

### Useful Methods:

```javascript
// Runtime
Runtime.evaluate({ expression: 'code' })

// Page
Page.navigate({ url })
Page.loadEventFired()
Page.captureScreenshot({ format: 'png' })

// Network
Network.enable()
Network.responseReceived((params) => {})

// Console
Console.enable()
Console.messageAdded((params) => {})
```

---

## 🎓 Key Concepts

### 1. Connect to Chrome
```javascript
const client = await CDP({ port: 9222 });
```

### 2. Enable Domains
```javascript
await Runtime.enable();
await Page.enable();
```

### 3. Execute Commands
```javascript
await Page.navigate({ url: '...' });
```

### 4. Listen to Events
```javascript
Network.responseReceived((params) => {
  console.log(params.response.url);
});
```

### 5. Close Connection
```javascript
await client.close();
```

---

## 📖 More Resources

- **Detailed Docs**: See `chrome-devtools-automation.md`
- **Complete Summary**: See `chrome-devtools-summary.md`
- **Official Protocol**: https://chromedevtools.github.io/devtools-protocol/
- **npm Package**: https://www.npmjs.com/package/chrome-remote-interface

---

## ✨ That's It!

You now know how to:
- ✅ Launch Chrome with debugging
- ✅ Connect via Node.js
- ✅ Execute JavaScript on pages
- ✅ Fill and submit forms
- ✅ Take screenshots
- ✅ Monitor network traffic

**Happy automating!** 🎉
