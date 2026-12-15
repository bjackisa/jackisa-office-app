#!/usr/bin/env node
// Prints Hostinger shared/VPS plans with the UGX retail price used in Products & Services.
// Formula: USD monthly renewal x 4,600 x 1.02 markup x 1.18 VAT, rounded up to 1,000 UGX.

const token = process.env.HOSTINGER_API_TOKEN
if (!token) {
  console.error('HOSTINGER_API_TOKEN is required')
  process.exit(1)
}

const FX_RATE = 4600
const MARKUP = 0.02
const VAT = 0.18
const NAMES = {
  'hostingercom-hosting-starter': 'Ushindi Hosting Plan',
  'hostingercom-hosting-premium': 'Daniel Hosting Plan',
  'hostingercom-hosting-unlimited': 'Abigail Hosting Plan',
  'hostingercom-hosting-cloudeconomy': 'Abigail Pro Hosting Plan',
  'hostingercom-hosting-cloudprofessional': 'Abigail Pro Plus Hosting Plan',
  'hostingercom-hosting-cloudenterprise': 'Abigail Pro Max Hosting Plan',
  'hostingercom-vps-kvm1': 'Earth VPS Plan',
  'hostingercom-vps-kvm2': 'Eden VPS Plan',
  'hostingercom-vps-kvm4': 'Heaven VPS Plan',
  'hostingercom-vps-kvm8': 'Heaven Pro Max VPS Plan',
}

const response = await fetch('https://developers.hostinger.com/api/billing/v1/catalog', {
  headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
})
if (!response.ok) {
  console.error(`Hostinger API ${response.status}: ${await response.text()}`)
  process.exit(1)
}

const catalog = await response.json()
const plans = catalog
  .filter((item) => NAMES[item.id])
  .map((item) => {
    const monthly = item.prices.find((price) => price.currency === 'USD' && price.period === 1 && price.period_unit === 'month')
    const usd = monthly ? monthly.price / 100 : null
    const exVat = usd == null ? null : Math.round(usd * FX_RATE * (1 + MARKUP))
    const incVat = exVat == null ? null : Math.ceil((exVat * (1 + VAT)) / 1000) * 1000
    return { name: NAMES[item.id], plan: item.name, usd, exVat, incVat }
  })

console.table(plans)
