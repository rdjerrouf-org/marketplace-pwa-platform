# Email Notifications System

## Overview

Automated email notifications for payment events using the Chargily payment integration. Customers and store admins receive timely notifications about payment status changes.

## Features

- ✅ **Bilingual Templates** - Full Arabic (RTL) and French support
- ✅ **Professional HTML Emails** - Beautiful, responsive email designs
- ✅ **Multiple Providers** - Supports Resend (production) and log mode (development)
- ✅ **Automatic Sending** - Triggered by Chargily webhooks
- ✅ **Customer Notifications** - Success, failure, and expiration emails
- ✅ **Admin Notifications** - New paid order alerts for store owners
- ✅ **Retry Links** - Failed/expired payments include retry buttons

## Email Types

### 1. Payment Success Email (Customer)

**Triggered**: When `checkout.paid` webhook received
**Recipients**: Customer email from order
**Languages**: Arabic/French (based on locale)

**Content**:
- ✓ Success confirmation
- Order number and details
- Payment amount (formatted in DZD)
- Payment method (EDAHABIA/CIB/Card)
- Link to view order details
- Store information

**Subject**:
- Arabic: `✓ تم تأكيد الدفع - طلب [ORDER_NUMBER]`
- French: `✓ Paiement confirmé - Commande [ORDER_NUMBER]`

### 2. Payment Failed Email (Customer)

**Triggered**: When `checkout.failed` webhook received
**Recipients**: Customer email from order
**Languages**: Arabic/French

**Content**:
- ✗ Failure notification
- Order number
- Explanation that order is still pending
- Retry payment button/link
- Support information

**Subject**:
- Arabic: `✗ فشل الدفع - طلب [ORDER_NUMBER]`
- French: `✗ Échec du paiement - Commande [ORDER_NUMBER]`

### 3. Payment Expired Email (Customer)

**Triggered**: When `checkout.expired` webhook received
**Recipients**: Customer email from order
**Languages**: Arabic/French

**Content**:
- ⏰ Expiration notification
- Explanation that payment link expired
- Create new payment link button
- Order still available for payment

**Subject**:
- Arabic: `⏰ انتهت صلاحية رابط الدفع - طلب [ORDER_NUMBER]`
- French: `⏰ Lien de paiement expiré - Commande [ORDER_NUMBER]`

### 4. New Order Notification (Store Admin)

**Triggered**: When `checkout.paid` webhook received
**Recipients**: Store admin emails
**Language**: French

**Content**:
- 🔔 New paid order alert
- Order number
- Customer name
- Payment amount
- Payment method
- Link to admin dashboard

**Subject**: `🔔 Nouvelle commande payée - [ORDER_NUMBER]`

## Configuration

### Environment Variables

Add to `.env.local`:

```bash
# Email Configuration
EMAIL_PROVIDER=log                    # Options: log, resend
EMAIL_FROM=noreply@your-domain.com   # From email address
EMAIL_FROM_NAME=Your Store Name       # From name

# For Production with Resend
# EMAIL_PROVIDER=resend
# RESEND_API_KEY=re_your_api_key_here
```

### Email Providers

#### Development Mode (log)

- **Default for local development**
- Emails logged to console instead of sending
- No API key required
- Perfect for testing templates

```bash
EMAIL_PROVIDER=log
```

Console output example:
```
📧 ========== EMAIL (DEV MODE) ==========
📧 To: customer@example.com
📧 From: Store Name <noreply@store.com>
📧 Subject: ✓ Paiement confirmé - Commande ORD-123
📧 Text Preview:
Paiement réussi !
Bonjour Customer Name...
📧 ======================================
```

#### Production with Resend

- **Recommended for production**
- Free tier: 3,000 emails/month
- Easy setup and reliable delivery

1. **Sign up**: https://resend.com
2. **Get API key**: Dashboard → API Keys → Create
3. **Configure**:
```bash
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_abc123...
EMAIL_FROM=noreply@your-verified-domain.com
EMAIL_FROM_NAME=Your Store Name
```

## Implementation

### File Structure

```
lib/
├── email/
│   ├── templates.ts   # HTML email templates
│   └── service.ts     # Email sending service

app/api/webhooks/chargily/
└── route.ts          # Webhook handler with email integration
```

### Email Templates (`lib/email/templates.ts`)

Functions:
- `getPaymentSuccessEmail(data)` - Returns success email HTML/text
- `getPaymentFailedEmail(data)` - Returns failure email HTML/text
- `getStoreAdminNotificationEmail(data)` - Returns admin email HTML/text
- `formatPrice(amount)` - Formats prices in DZD

### Email Service (`lib/email/service.ts`)

Functions:
- `sendEmail(params)` - Core sending function
- `sendPaymentSuccessEmail(data)` - Send success notification
- `sendPaymentFailedEmail(data)` - Send failure notification
- `sendPaymentExpiredEmail(data)` - Send expiration notification
- `sendStoreAdminNotification(data)` - Send admin alert

### Webhook Integration

Emails are automatically sent from webhook handlers:

```typescript
// checkout.paid handler
const order = await fetchOrderDetails(orderId)
await sendPaymentSuccessEmail({
  to: order.customer_email,
  customerName: order.customer_name,
  orderNumber: order.order_number,
  orderTotal: order.total,
  // ... other fields
})
```

## Testing

### Local Testing

1. **Start dev server**: `npm run dev`
2. **Trigger webhook**: Use curl or Playwright tests
3. **Check console**: Email preview logged to terminal

```bash
# Test success email
curl -X POST http://localhost:3000/api/webhooks/chargily \
  -H "Content-Type: application/json" \
  -H "signature: test-sig" \
  -d '{
    "type": "checkout.paid",
    "data": {
      "id": "checkout_123",
      "payment_method": "edahabia",
      "metadata": {
        "order_id": "order-uuid",
        "tenant_id": "tenant-uuid",
        "order_number": "ORD-001"
      }
    }
  }'
```

### Testing with Resend (Sandbox)

Resend provides test mode for email testing:

1. Set `RESEND_API_KEY` to test key
2. Use test email: `delivered@resend.dev`
3. Check Resend dashboard for delivery

## Database Requirements

Email notifications fetch data from:

**Tables**:
- `orders` - Customer details, order info
- `tenants` - Store name, slug
- `store_admins` - Admin user IDs
- `profiles` - Admin email addresses

**Required Fields**:
- `orders.customer_email` - Customer email address
- `orders.customer_name` - Customer full name
- `orders.order_number` - Order reference
- `orders.total` - Order total amount
- `tenants.name` - Store name
- `tenants.slug` - Store URL slug

## Email Design

### Visual Features

- ✅ Responsive HTML templates
- ✅ Inline CSS for email client compatibility
- ✅ Professional gradient headers
- ✅ Clear call-to-action buttons
- ✅ RTL support for Arabic
- ✅ Accessible text alternatives
- ✅ Mobile-friendly design

### Brand Colors

- Success: Green gradient (`#10b981` → `#059669`)
- Failure: Red (`#ef4444`)
- Info: Blue (`#3b82f6`)
- Neutral: Gray backgrounds

## Monitoring

### Logs

Email sending is logged in webhook handler:

```
✅ Webhook: Payment processed successfully
📧 Email notifications sent successfully
```

Failures logged:
```
📧 Failed to send customer email: [error]
📧 Failed to send admin email: [error]
```

### Resend Dashboard

Production monitoring:
- Delivery status
- Open rates
- Bounce rates
- Failed sends

## Troubleshooting

### Emails Not Sending

**Check**:
1. `EMAIL_PROVIDER` is set correctly
2. `RESEND_API_KEY` is valid (if using Resend)
3. `EMAIL_FROM` is verified domain (Resend)
4. Customer email exists in order
5. Console logs for errors

### Template Issues

**Check**:
1. Locale parameter passed correctly
2. All template data fields provided
3. Price formatting (integer DZD, not decimal)

### Admin Emails Not Received

**Check**:
1. Store has admins in `store_admins` table
2. Admin users have email in `profiles` table
3. Check admin email logs in console

## Production Checklist

- [ ] Sign up for Resend account
- [ ] Verify sending domain in Resend
- [ ] Set `EMAIL_PROVIDER=resend`
- [ ] Add `RESEND_API_KEY` to production env
- [ ] Update `EMAIL_FROM` to verified domain
- [ ] Update `EMAIL_FROM_NAME` to store name
- [ ] Test with real email addresses
- [ ] Monitor Resend dashboard for delivery
- [ ] Set up domain SPF/DKIM records (Resend provides)

## Future Enhancements

- [ ] SMS notifications for order updates
- [ ] Email templates for order status changes
- [ ] Scheduled reminder emails
- [ ] Newsletter/promotional emails
- [ ] Email preference management
- [ ] Unsubscribe functionality
- [ ] Email analytics dashboard
- [ ] A/B testing for templates

## Support

**Resend Documentation**: https://resend.com/docs
**Email Templates**: `lib/email/templates.ts`
**Service Configuration**: `lib/email/service.ts`

---

**Last Updated**: December 19, 2024
**Status**: ✅ Production Ready
