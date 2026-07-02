/**
 * Email Service for sending transactional emails
 * Supports Resend (production) and development/fallback modes
 */

import {
  getPaymentSuccessEmail,
  getPaymentFailedEmail,
  getStoreAdminNotificationEmail,
} from './templates'

interface SendEmailParams {
  to: string
  subject: string
  html: string
  text: string
  from?: string
}

interface EmailServiceConfig {
  provider: 'resend' | 'log' | 'supabase'
  apiKey?: string
  fromEmail?: string
  fromName?: string
}

/**
 * Get email service configuration from environment
 */
function getEmailConfig(): EmailServiceConfig {
  const provider = process.env.EMAIL_PROVIDER || 'log'
  const apiKey = process.env.RESEND_API_KEY || process.env.EMAIL_API_KEY
  const fromEmail = process.env.EMAIL_FROM || 'noreply@example.com'
  const fromName = process.env.EMAIL_FROM_NAME || 'Marketplace Platform'

  return {
    provider: provider as EmailServiceConfig['provider'],
    apiKey,
    fromEmail,
    fromName,
  }
}

/**
 * Send email using Resend API
 */
async function sendViaResend(params: SendEmailParams, apiKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: params.from,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('📧 Resend API error:', error)
      return false
    }

    const result = await response.json()
    console.log('📧 Email sent via Resend:', result.id)
    return true
  } catch (error) {
    console.error('📧 Failed to send email via Resend:', error)
    return false
  }
}

/**
 * Log email instead of sending (development mode)
 */
function logEmail(params: SendEmailParams): boolean {
  console.log('\n📧 ========== EMAIL (DEV MODE) ==========')
  console.log('📧 To:', params.to)
  console.log('📧 From:', params.from)
  console.log('📧 Subject:', params.subject)
  console.log('📧 Text Preview:')
  console.log(params.text.substring(0, 200) + '...')
  console.log('📧 ======================================\n')
  return true
}

/**
 * Send email using configured provider
 */
export async function sendEmail(params: SendEmailParams): Promise<boolean> {
  const config = getEmailConfig()

  // Set default from address
  const from = params.from || `${config.fromName} <${config.fromEmail}>`

  const emailParams = { ...params, from }

  // Route to appropriate provider
  switch (config.provider) {
    case 'resend':
      if (!config.apiKey) {
        console.error('📧 Resend API key not configured, falling back to log mode')
        return logEmail(emailParams)
      }
      return await sendViaResend(emailParams, config.apiKey)

    case 'log':
    default:
      return logEmail(emailParams)
  }
}

/**
 * Send payment success notification to customer
 */
export async function sendPaymentSuccessEmail(data: {
  to: string
  customerName: string
  orderNumber: string
  orderTotal: number
  paymentMethod: string
  storeName: string
  storeUrl: string
  orderUrl: string
  locale?: 'ar' | 'fr'
}): Promise<boolean> {
  const { subject, html, text } = getPaymentSuccessEmail(data)

  return await sendEmail({
    to: data.to,
    subject,
    html,
    text,
  })
}

/**
 * Send payment failed notification to customer
 */
export async function sendPaymentFailedEmail(data: {
  to: string
  customerName: string
  orderNumber: string
  orderTotal: number
  storeName: string
  storeUrl: string
  retryUrl: string
  locale?: 'ar' | 'fr'
}): Promise<boolean> {
  const { subject, html, text } = getPaymentFailedEmail(data)

  return await sendEmail({
    to: data.to,
    subject,
    html,
    text,
  })
}

/**
 * Send new order notification to store admin
 */
export async function sendStoreAdminNotification(data: {
  to: string | string[]
  orderNumber: string
  customerName: string
  orderTotal: number
  paymentMethod: string
  orderUrl: string
  storeName: string
}): Promise<boolean> {
  const { subject, html, text } = getStoreAdminNotificationEmail(data)

  // If multiple admins, send to first one (could be enhanced to send to all)
  const recipient = Array.isArray(data.to) ? data.to[0] : data.to

  return await sendEmail({
    to: recipient,
    subject,
    html,
    text,
  })
}

/**
 * Send payment expired notification to customer
 */
export async function sendPaymentExpiredEmail(data: {
  to: string
  customerName: string
  orderNumber: string
  storeName: string
  retryUrl: string
  locale?: 'ar' | 'fr'
}): Promise<boolean> {
  const isArabic = data.locale === 'ar'

  const subject = isArabic
    ? `⏰ انتهت صلاحية رابط الدفع - طلب ${data.orderNumber}`
    : `⏰ Lien de paiement expiré - Commande ${data.orderNumber}`

  const text = isArabic
    ? `عزيزي ${data.customerName},\n\nانتهت صلاحية رابط الدفع لطلبك ${data.orderNumber}.\n\nيمكنك إنشاء رابط جديد: ${data.retryUrl}\n\n${data.storeName}`
    : `Bonjour ${data.customerName},\n\nLe lien de paiement pour votre commande ${data.orderNumber} a expiré.\n\nCréer un nouveau lien: ${data.retryUrl}\n\n${data.storeName}`

  const html = `
    <p>${isArabic ? 'عزيزي' : 'Bonjour'} ${data.customerName},</p>
    <p>${isArabic ? 'انتهت صلاحية رابط الدفع لطلبك' : 'Le lien de paiement pour votre commande'} ${data.orderNumber} ${isArabic ? '' : 'a expiré'}.</p>
    <p><a href="${data.retryUrl}" style="color: #3b82f6;">${isArabic ? 'إنشاء رابط جديد' : 'Créer un nouveau lien'}</a></p>
    <p>${data.storeName}</p>
  `

  return await sendEmail({
    to: data.to,
    subject,
    html,
    text,
  })
}
