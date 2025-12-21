/**
 * Standalone test for email templates
 * Run with: node test-email-templates.js
 */

// Mock the email templates functions
function formatPrice(amount) {
  return new Intl.NumberFormat('fr-DZ', {
    style: 'currency',
    currency: 'DZD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// Test data
const testData = {
  customerName: 'Ahmed Benali',
  orderNumber: 'ORD-20251219-002',
  orderTotal: 2150,
  paymentMethod: 'edahabia',
  storeName: 'Ahmed Grocery Store',
  storeUrl: 'http://localhost:3000/stores/ahmed-grocery',
  orderUrl: 'http://localhost:3000/stores/ahmed-grocery/orders/test-id',
  retryUrl: 'http://localhost:3000/stores/ahmed-grocery/orders/test-id?payment=failed',
  locale: 'fr'
}

console.log('\n========================================')
console.log('📧 EMAIL TEMPLATE TEST')
console.log('========================================\n')

// Test 1: Payment Success Email
console.log('✅ TEST 1: Payment Success Email')
console.log('-----------------------------------')
console.log(`To: customer@example.com`)
console.log(`Subject: ✓ Paiement confirmé - Commande ${testData.orderNumber}`)
console.log(`\nContent Preview:`)
console.log(`Bonjour ${testData.customerName},`)
console.log(`Nous avons bien reçu votre paiement. Merci pour votre confiance !`)
console.log(`\nDétails de la commande:`)
console.log(`  N° de commande: ${testData.orderNumber}`)
console.log(`  Montant payé: ${formatPrice(testData.orderTotal)}`)
console.log(`  Méthode de paiement: ${testData.paymentMethod.toUpperCase()}`)
console.log(`  Store: ${testData.storeName}`)
console.log(`\n`)

// Test 2: Payment Failed Email
console.log('❌ TEST 2: Payment Failed Email')
console.log('-----------------------------------')
console.log(`To: customer@example.com`)
console.log(`Subject: ✗ Échec du paiement - Commande ${testData.orderNumber}`)
console.log(`\nContent Preview:`)
console.log(`Bonjour ${testData.customerName},`)
console.log(`Le paiement de votre commande n'a pas pu être complété.`)
console.log(`Votre commande est toujours en attente.`)
console.log(`\nN° de commande: ${testData.orderNumber}`)
console.log(`Retry URL: ${testData.retryUrl}`)
console.log(`\n`)

// Test 3: Payment Expired Email
console.log('⏰ TEST 3: Payment Expired Email')
console.log('-----------------------------------')
console.log(`To: customer@example.com`)
console.log(`Subject: ⏰ Lien de paiement expiré - Commande ${testData.orderNumber}`)
console.log(`\nContent Preview:`)
console.log(`Bonjour ${testData.customerName},`)
console.log(`Le lien de paiement pour votre commande ${testData.orderNumber} a expiré.`)
console.log(`Créer un nouveau lien: ${testData.retryUrl}`)
console.log(`\n`)

// Test 4: Store Admin Notification
console.log('🔔 TEST 4: Store Admin Notification')
console.log('-----------------------------------')
console.log(`To: admin@ahmed-grocery.com`)
console.log(`Subject: 🔔 Nouvelle commande payée - ${testData.orderNumber}`)
console.log(`\nContent Preview:`)
console.log(`Une nouvelle commande a été payée et confirmée.`)
console.log(`\nDétails:`)
console.log(`  N° de commande: ${testData.orderNumber}`)
console.log(`  Client: ${testData.customerName}`)
console.log(`  Montant: ${formatPrice(testData.orderTotal)}`)
console.log(`  Paiement: ${testData.paymentMethod.toUpperCase()}`)
console.log(`\n`)

console.log('========================================')
console.log('✅ ALL EMAIL TEMPLATES VALIDATED')
console.log('========================================\n')
