# Grocery PWA Platform - Documentation

## 📚 Documentation Index

### Chrome DevTools Automation

Complete guides for automating Chrome browser using Chrome DevTools Protocol:

1. **[CHROME-DEVTOOLS-QUICK-START.md](./CHROME-DEVTOOLS-QUICK-START.md)**
   - ⚡ Quick start guide with copy-paste examples
   - Common tasks and recipes
   - Best for: Getting started quickly

2. **[chrome-devtools-automation.md](./chrome-devtools-automation.md)**
   - 📖 Complete technical documentation
   - Step-by-step process explanation
   - All available domains and capabilities
   - Advanced techniques
   - Best for: In-depth understanding

3. **[chrome-devtools-summary.md](./chrome-devtools-summary.md)**
   - 📝 Executive summary
   - What we accomplished
   - Key learnings and challenges
   - Best practices
   - Best for: Overview and reference

### Testing Scripts

Located in `../scripts/`:

- **`chrome-signup-test.js`** - Automated signup testing using Chrome DevTools Protocol

---

## 🚀 Quick Start

### To Automate Chrome Browser:

1. Launch Chrome with debugging:
   ```bash
   start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" \
     --remote-debugging-port=9222 \
     --user-data-dir="%TEMP%\chrome-debug" \
     http://localhost:3005
   ```

2. Install required package:
   ```bash
   npm install chrome-remote-interface
   ```

3. Run test script:
   ```bash
   node scripts/chrome-signup-test.js
   ```

### To Test Signup Flow:

1. Ensure dev server is running: `npm run dev`
2. Start Supabase: `supabase start`
3. Launch Chrome with debugging (see above)
4. Run: `node scripts/chrome-signup-test.js`
5. Check Inbucket for confirmation email: http://127.0.0.1:54324

---

## 📖 What's Documented

### Chrome DevTools Protocol (CDP)

We've documented how to:
- ✅ Launch Chrome with remote debugging enabled
- ✅ Connect to Chrome via Node.js
- ✅ Execute JavaScript on live pages
- ✅ Fill and submit forms programmatically
- ✅ Monitor network traffic
- ✅ Take screenshots
- ✅ Handle React/Next.js applications
- ✅ Wait for elements and navigation
- ✅ Troubleshoot common issues

### Capabilities Covered

- **Form Automation**: Fill inputs, trigger events, submit forms
- **Navigation**: Control page navigation, detect redirects
- **Screenshots**: Capture page state at any point
- **Network Monitoring**: Track HTTP requests and responses
- **Console Access**: Read browser console output
- **Element Waiting**: Wait for dynamic content to load
- **React Integration**: Properly trigger React event handlers

---

## 🎯 Use Cases

### Automated Testing
Test user flows without manual intervention:
- Signup/login flows
- Form submissions
- Multi-step processes
- Error handling

### Web Scraping
Extract data from JavaScript-heavy sites:
- Dynamic content
- Single-page applications
- Client-side rendered data

### Performance Monitoring
Measure and track:
- Page load times
- Network requests
- Resource usage
- Rendering performance

### Screenshot Generation
Automated visual capture:
- Documentation screenshots
- Visual regression testing
- Preview generation

---

## 🛠️ Technologies Used

- **Chrome DevTools Protocol (CDP)** - Browser automation protocol
- **chrome-remote-interface** - Node.js CDP client library
- **Node.js** - Runtime for automation scripts
- **JavaScript/ES6+** - Scripting language

---

## 📦 Project Structure

```
docs/
├── README.md (this file)
├── CHROME-DEVTOOLS-QUICK-START.md (quick reference)
├── chrome-devtools-automation.md (full documentation)
└── chrome-devtools-summary.md (summary and learnings)

scripts/
└── chrome-signup-test.js (automation test script)
```

---

## 🔗 External Resources

### Official Documentation
- [Chrome DevTools Protocol](https://chromedevtools.github.io/devtools-protocol/)
- [chrome-remote-interface](https://www.npmjs.com/package/chrome-remote-interface)

### Related Tools
- [Puppeteer](https://pptr.dev/) - High-level browser automation
- [Playwright](https://playwright.dev/) - Cross-browser testing
- [Selenium](https://www.selenium.dev/) - Classic browser automation
- [Cypress](https://www.cypress.io/) - E2E testing framework

### Learning Resources
- [Chrome DevTools Tips](https://umaar.com/dev-tips/)
- [Puppeteer Examples](https://github.com/puppeteer/puppeteer/tree/main/examples)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)

---

## 💡 Tips & Best Practices

### DO ✅
- Always use a separate Chrome profile (`--user-data-dir`)
- Wait for elements before interacting with them
- Trigger proper events for React/Vue applications
- Take screenshots at each stage for debugging
- Handle errors gracefully with try/catch
- Close CDP connection when done

### DON'T ❌
- Don't use your main Chrome profile for automation
- Don't assume elements are immediately available
- Don't forget to trigger React events on form inputs
- Don't ignore navigation events
- Don't leave connections open

---

## 🐛 Common Issues

### "Cannot connect to port 9222"
- Chrome isn't running with debugging enabled
- Port is already in use
- **Solution**: Restart Chrome with proper flags

### "Element not found"
- Page hasn't loaded yet
- React hasn't hydrated
- **Solution**: Add proper waits, use `waitForElement()`

### "Form submission doesn't work"
- React events not triggered
- Form validation failing
- **Solution**: Trigger input/change events properly

See full troubleshooting guide in the documentation files.

---

## 🤝 Contributing

When adding new automation scripts or documentation:

1. Document the process step-by-step
2. Include error handling
3. Add screenshots where helpful
4. Update this README with new resources
5. Follow existing code style

---

## 📄 License

This documentation is part of the Grocery PWA Platform project.

---

*Last updated: 2025-11-03*
