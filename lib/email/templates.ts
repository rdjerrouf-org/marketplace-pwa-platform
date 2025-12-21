/**
 * Email Templates for Payment Notifications
 * Bilingual support (Arabic/French) for customer communications
 */

interface PaymentSuccessEmailData {
  customerName: string
  orderNumber: string
  orderTotal: number
  paymentMethod: string
  storeName: string
  storeUrl: string
  orderUrl: string
  locale?: 'ar' | 'fr'
}

interface PaymentFailedEmailData {
  customerName: string
  orderNumber: string
  orderTotal: number
  storeName: string
  storeUrl: string
  retryUrl: string
  locale?: 'ar' | 'fr'
}

interface PaymentExpiredEmailData {
  customerName: string
  orderNumber: string
  storeName: string
  retryUrl: string
  locale?: 'ar' | 'fr'
}

interface StoreAdminNotificationData {
  orderNumber: string
  customerName: string
  orderTotal: number
  paymentMethod: string
  orderUrl: string
  storeName: string
}

/**
 * Format price in Algerian Dinar
 */
function formatPrice(amount: number): string {
  return new Intl.NumberFormat('fr-DZ', {
    style: 'currency',
    currency: 'DZD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Payment Success Email - Customer
 */
export function getPaymentSuccessEmail(data: PaymentSuccessEmailData): {
  subject: string
  html: string
  text: string
} {
  const isArabic = data.locale === 'ar'
  const dir = isArabic ? 'rtl' : 'ltr'
  const align = isArabic ? 'right' : 'left'

  const subject = isArabic
    ? `✓ تم تأكيد الدفع - طلب ${data.orderNumber}`
    : `✓ Paiement confirmé - Commande ${data.orderNumber}`

  const html = `
    <!DOCTYPE html>
    <html dir="${dir}" lang="${isArabic ? 'ar' : 'fr'}">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">

              <!-- Header with success icon -->
              <tr>
                <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 20px; text-align: center;">
                  <div style="width: 64px; height: 64px; background-color: rgba(255,255,255,0.2); border-radius: 50%; margin: 0 auto 20px; display: inline-flex; align-items: center; justify-content: center;">
                    <span style="font-size: 32px; color: white;">✓</span>
                  </div>
                  <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">
                    ${isArabic ? 'تم الدفع بنجاح!' : 'Paiement réussi !'}
                  </h1>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding: 40px 30px; text-align: ${align};">
                  <p style="font-size: 16px; color: #374151; margin: 0 0 20px; line-height: 1.6;">
                    ${isArabic ? `عزيزي ${data.customerName},` : `Bonjour ${data.customerName},`}
                  </p>

                  <p style="font-size: 16px; color: #374151; margin: 0 0 30px; line-height: 1.6;">
                    ${isArabic
                      ? 'تم استلام دفعتك بنجاح. شكراً لثقتك بنا!'
                      : 'Nous avons bien reçu votre paiement. Merci pour votre confiance !'}
                  </p>

                  <!-- Order Details Box -->
                  <div style="background-color: #f9fafb; border-${align}: 4px solid #10b981; padding: 20px; margin-bottom: 30px; border-radius: 4px;">
                    <h2 style="margin: 0 0 15px; font-size: 18px; color: #111827;">
                      ${isArabic ? 'تفاصيل الطلب' : 'Détails de la commande'}
                    </h2>

                    <table width="100%" cellpadding="8" cellspacing="0" style="font-size: 14px;">
                      <tr>
                        <td style="color: #6b7280; text-align: ${align};">
                          ${isArabic ? 'رقم الطلب:' : 'N° de commande:'}
                        </td>
                        <td style="color: #111827; font-weight: bold; text-align: ${align};">
                          ${data.orderNumber}
                        </td>
                      </tr>
                      <tr>
                        <td style="color: #6b7280; text-align: ${align};">
                          ${isArabic ? 'المبلغ المدفوع:' : 'Montant payé:'}
                        </td>
                        <td style="color: #111827; font-weight: bold; text-align: ${align};">
                          ${formatPrice(data.orderTotal)}
                        </td>
                      </tr>
                      <tr>
                        <td style="color: #6b7280; text-align: ${align};">
                          ${isArabic ? 'طريقة الدفع:' : 'Méthode de paiement:'}
                        </td>
                        <td style="color: #111827; text-align: ${align};">
                          ${data.paymentMethod === 'edahabia' ? 'EDAHABIA' : data.paymentMethod === 'cib' ? 'CIB' : 'Carte bancaire'}
                        </td>
                      </tr>
                    </table>
                  </div>

                  <p style="font-size: 16px; color: #374151; margin: 0 0 30px; line-height: 1.6;">
                    ${isArabic
                      ? 'سيتم معالجة طلبك وشحنه في أقرب وقت ممكن. سنرسل لك إشعاراً عندما يكون جاهزاً للتسليم.'
                      : 'Votre commande sera traitée et expédiée dans les plus brefs délais. Nous vous enverrons une notification lorsqu\'elle sera prête à être livrée.'}
                  </p>

                  <!-- CTA Button -->
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${data.orderUrl}" style="display: inline-block; background-color: #10b981; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
                      ${isArabic ? 'عرض تفاصيل الطلب' : 'Voir les détails de la commande'}
                    </a>
                  </div>

                  <p style="font-size: 14px; color: #6b7280; margin: 30px 0 0; line-height: 1.6;">
                    ${isArabic
                      ? 'إذا كان لديك أي أسئلة، لا تتردد في الاتصال بنا.'
                      : 'Si vous avez des questions, n\'hésitez pas à nous contacter.'}
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0 0 10px; font-size: 16px; font-weight: bold; color: #111827;">
                    ${data.storeName}
                  </p>
                  <p style="margin: 0; font-size: 14px; color: #6b7280;">
                    <a href="${data.storeUrl}" style="color: #10b981; text-decoration: none;">
                      ${isArabic ? 'زيارة المتجر' : 'Visiter le magasin'}
                    </a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  const text = isArabic
    ? `تم الدفع بنجاح!\n\nعزيزي ${data.customerName},\n\nتم استلام دفعتك بنجاح. شكراً لثقتك بنا!\n\nتفاصيل الطلب:\nرقم الطلب: ${data.orderNumber}\nالمبلغ المدفوع: ${formatPrice(data.orderTotal)}\nطريقة الدفع: ${data.paymentMethod}\n\nعرض تفاصيل الطلب: ${data.orderUrl}\n\n${data.storeName}`
    : `Paiement réussi !\n\nBonjour ${data.customerName},\n\nNous avons bien reçu votre paiement. Merci pour votre confiance !\n\nDétails de la commande:\nN° de commande: ${data.orderNumber}\nMontant payé: ${formatPrice(data.orderTotal)}\nMéthode de paiement: ${data.paymentMethod}\n\nVoir les détails: ${data.orderUrl}\n\n${data.storeName}`

  return { subject, html, text }
}

/**
 * Payment Failed Email - Customer
 */
export function getPaymentFailedEmail(data: PaymentFailedEmailData): {
  subject: string
  html: string
  text: string
} {
  const isArabic = data.locale === 'ar'
  const dir = isArabic ? 'rtl' : 'ltr'
  const align = isArabic ? 'right' : 'left'

  const subject = isArabic
    ? `✗ فشل الدفع - طلب ${data.orderNumber}`
    : `✗ Échec du paiement - Commande ${data.orderNumber}`

  const html = `
    <!DOCTYPE html>
    <html dir="${dir}" lang="${isArabic ? 'ar' : 'fr'}">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">

              <!-- Header -->
              <tr>
                <td style="background-color: #ef4444; padding: 40px 20px; text-align: center;">
                  <div style="width: 64px; height: 64px; background-color: rgba(255,255,255,0.2); border-radius: 50%; margin: 0 auto 20px; display: inline-flex; align-items: center; justify-content: center;">
                    <span style="font-size: 32px; color: white;">✗</span>
                  </div>
                  <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">
                    ${isArabic ? 'فشل الدفع' : 'Échec du paiement'}
                  </h1>
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding: 40px 30px; text-align: ${align};">
                  <p style="font-size: 16px; color: #374151; margin: 0 0 20px; line-height: 1.6;">
                    ${isArabic ? `عزيزي ${data.customerName},` : `Bonjour ${data.customerName},`}
                  </p>

                  <p style="font-size: 16px; color: #374151; margin: 0 0 30px; line-height: 1.6;">
                    ${isArabic
                      ? 'للأسف، لم يتم إكمال الدفع لطلبك. طلبك لا يزال قيد الانتظار.'
                      : 'Malheureusement, le paiement de votre commande n\'a pas pu être complété. Votre commande est toujours en attente.'}
                  </p>

                  <!-- Order Info -->
                  <div style="background-color: #fef2f2; border-${align}: 4px solid #ef4444; padding: 20px; margin-bottom: 30px; border-radius: 4px;">
                    <p style="margin: 0 0 10px; font-size: 14px; color: #6b7280;">
                      ${isArabic ? 'رقم الطلب:' : 'N° de commande:'}
                    </p>
                    <p style="margin: 0; font-size: 18px; font-weight: bold; color: #111827;">
                      ${data.orderNumber}
                    </p>
                  </div>

                  <p style="font-size: 16px; color: #374151; margin: 0 0 30px; line-height: 1.6;">
                    ${isArabic
                      ? 'يمكنك إعادة المحاولة لإكمال الدفع من خلال النقر على الزر أدناه.'
                      : 'Vous pouvez réessayer de compléter le paiement en cliquant sur le bouton ci-dessous.'}
                  </p>

                  <!-- CTA Button -->
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${data.retryUrl}" style="display: inline-block; background-color: #ef4444; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">
                      ${isArabic ? 'إعادة محاولة الدفع' : 'Réessayer le paiement'}
                    </a>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0 0 10px; font-size: 16px; font-weight: bold; color: #111827;">
                    ${data.storeName}
                  </p>
                  <p style="margin: 0; font-size: 14px; color: #6b7280;">
                    ${isArabic ? 'نحن هنا للمساعدة' : 'Nous sommes là pour vous aider'}
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  const text = isArabic
    ? `فشل الدفع\n\nعزيزي ${data.customerName},\n\nللأسف، لم يتم إكمال الدفع لطلبك.\n\nرقم الطلب: ${data.orderNumber}\n\nإعادة محاولة الدفع: ${data.retryUrl}\n\n${data.storeName}`
    : `Échec du paiement\n\nBonjour ${data.customerName},\n\nLe paiement n'a pas pu être complété.\n\nN° de commande: ${data.orderNumber}\n\nRéessayer: ${data.retryUrl}\n\n${data.storeName}`

  return { subject, html, text }
}

/**
 * Store Admin Notification - New Paid Order
 */
export function getStoreAdminNotificationEmail(data: StoreAdminNotificationData): {
  subject: string
  html: string
  text: string
} {
  const subject = `🔔 Nouvelle commande payée - ${data.orderNumber}`

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${subject}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f3f4f6;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden;">

              <tr>
                <td style="background-color: #3b82f6; padding: 30px 20px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 24px;">
                    🔔 Nouvelle commande payée
                  </h1>
                </td>
              </tr>

              <tr>
                <td style="padding: 30px;">
                  <p style="font-size: 16px; color: #374151; margin: 0 0 20px;">
                    Une nouvelle commande a été payée et confirmée.
                  </p>

                  <table width="100%" cellpadding="12" cellspacing="0" style="background-color: #f9fafb; border-radius: 6px; margin-bottom: 20px;">
                    <tr>
                      <td style="color: #6b7280; font-size: 14px;">N° de commande:</td>
                      <td style="color: #111827; font-weight: bold;">${data.orderNumber}</td>
                    </tr>
                    <tr>
                      <td style="color: #6b7280; font-size: 14px;">Client:</td>
                      <td style="color: #111827;">${data.customerName}</td>
                    </tr>
                    <tr>
                      <td style="color: #6b7280; font-size: 14px;">Montant:</td>
                      <td style="color: #111827; font-weight: bold;">${formatPrice(data.orderTotal)}</td>
                    </tr>
                    <tr>
                      <td style="color: #6b7280; font-size: 14px;">Paiement:</td>
                      <td style="color: #111827;">${data.paymentMethod}</td>
                    </tr>
                  </table>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${data.orderUrl}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                      Voir la commande
                    </a>
                  </div>
                </td>
              </tr>

              <tr>
                <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
                  <p style="margin: 0; font-size: 14px; color: #6b7280;">
                    ${data.storeName} - Admin Dashboard
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `

  const text = `Nouvelle commande payée!\n\nN° de commande: ${data.orderNumber}\nClient: ${data.customerName}\nMontant: ${formatPrice(data.orderTotal)}\nPaiement: ${data.paymentMethod}\n\nVoir la commande: ${data.orderUrl}`

  return { subject, html, text }
}
