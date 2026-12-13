/**
 * DEMO DATA ONLY. Never shown in live mode. Every screen that renders this
 * data shows a "Demo data" badge so it cannot be mistaken for a real ledger.
 */
const dayMs = 86400000
const at = (daysAgo, hour = 10, minute = 0) => {
  const d = new Date(Date.now() - daysAgo * dayMs)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export function createDemoSeed() {
  const customers = [
    { id: 'c1', name: 'Ravi Kumar', phone: '9840012345', whatsappConsent: true },
    { id: 'c2', name: 'Lakshmi Amma', phone: '9884455667', whatsappConsent: true },
    { id: 'c3', name: 'Kumar Selvam', phone: '9790011223', whatsappConsent: false },
    { id: 'c4', name: 'Fatima Begum', phone: '', whatsappConsent: false },
    { id: 'c5', name: 'Suresh Anna', phone: '9566778899', whatsappConsent: true },
    { id: 'c6', name: 'Meena Raghavan', phone: '9443322110', whatsappConsent: true },
  ].map((c) => ({ ...c, createdAt: at(40) }))

  const transactions = [
    ['t1', 'c1', 'credit', 600, 'confirmed', at(9, 11), 'Rice 5kg, oil'],
    ['t2', 'c2', 'credit', 1450, 'confirmed', at(8, 18), 'Monthly groceries'],
    ['t3', 'c3', 'credit', 320, 'confirmed', at(6, 9), 'Milk & bread'],
    ['t4', 'c1', 'payment', 200, 'confirmed', at(5, 19), ''],
    ['t5', 'c5', 'credit', 880, 'confirmed', at(4, 12), 'Dal, sugar, tea'],
    ['t6', 'c2', 'payment', 500, 'confirmed', at(3, 17), ''],
    ['t7', 'c6', 'credit', 240, 'cancelled', at(2, 10), 'Entered twice'],
    ['t8', 'c4', 'credit', 150, 'confirmed', at(2, 16), 'Soap'],
    ['t9', 'c1', 'credit', 400, 'confirmed', at(0, 9, 15), 'Atta 10kg'],
    ['t10', 'c5', 'payment', 300, 'confirmed', at(0, 11, 40), ''],
    ['t11', 'c6', 'credit', 180, 'pending', at(0, 12, 5), 'From voice'],
  ].map(([id, customerId, type, amount, status, createdAt, note]) => ({
    id,
    customerId,
    customerName: customers.find((c) => c.id === customerId).name,
    type,
    amount,
    status,
    createdAt,
    note,
    source: id === 't11' ? 'voice' : 'manual',
  }))

  const reminders = [
    {
      id: 'r1',
      customerId: 'c2',
      customerName: 'Lakshmi Amma',
      phone: '9884455667',
      language: 'tamil',
      amount: 950,
      status: 'draft',
      whatsappUrl: null,
      createdAt: at(1, 18),
    },
  ]

  return { customers, transactions, reminders }
}

export const REMINDER_TEMPLATES = {
  tamil: (name, amount, shop) =>
    `வணக்கம் ${name}, ${shop} கடையில் உங்கள் நிலுவைத் தொகை ₹${amount}. வசதியான நேரத்தில் செலுத்தவும். நன்றி!`,
  tanglish: (name, amount, shop) =>
    `Vanakkam ${name}, ${shop} kadaila unga balance ₹${amount} irukku. Neram irukkum pothu kudunga. Nandri!`,
  english: (name, amount, shop) =>
    `Hello ${name}, this is a gentle reminder from ${shop}. Your pending balance is ₹${amount}. Please pay when convenient. Thank you!`,
  hindi: (name, amount, shop) =>
    `नमस्ते ${name}, ${shop} में आपका बकाया ₹${amount} है। सुविधा अनुसार भुगतान करें। धन्यवाद!`,
}
