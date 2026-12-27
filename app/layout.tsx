import type { Metadata, Viewport } from 'next'
import { Fraunces, Manrope, Schibsted_Grotesk } from 'next/font/google'

import './globals.css'
import { Providers } from '@/components/providers'
import { JsonLd } from '@/components/marketing/json-ld'
import { organizationSchema, websiteSchema, softwareApplicationSchema } from '@/lib/seo'

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
})

const schibsted = Schibsted_Grotesk({
  subsets: ['latin'],
  variable: '--font-marketing',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-fraunces',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://office.jackisa.com'),
  title: {
    default: 'Jackisa Office — The business operating system',
    template: '%s · Jackisa Office',
  },
  description:
    'Jackisa Office is the business operating system for finance, people, payments and control. Accounting, payroll, treasury and audit in one calm workspace, built in Uganda.',
  keywords: [
    'business operating system',
    'business management software',
    'accounting software Uganda',
    'payroll software Uganda',
    'VAT software Uganda',
    'PAYE software Uganda',
    'mobile money reconciliation',
    'ERP Uganda',
    'Jackisa Office',
  ],
  applicationName: 'Jackisa Office',
  generator: 'Jackisa Office',
  authors: [{ name: 'Jackisa Technologies SMC Limited', url: 'https://jackisa.com' }],
  creator: 'Jackisa Technologies SMC Limited',
  publisher: 'Jackisa Technologies SMC Limited',
  category: 'business software',
  classification: 'BusinessApplication',
  alternates: { canonical: '/' },
  formatDetection: { email: false, address: false, telephone: false },
  icons: {
    icon: [{ url: '/jackisa-mark.png', type: 'image/png' }],
    shortcut: ['/jackisa-mark.png'],
    apple: [{ url: '/jackisa-mark.png' }],
  },
  openGraph: {
    title: 'Jackisa Office — The business operating system',
    description: 'Accounting, people, payments and control. One system that runs the whole company.',
    type: 'website',
    locale: 'en_UG',
    url: 'https://office.jackisa.com',
    siteName: 'Jackisa Office',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Jackisa Office — The business operating system' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Jackisa Office — The business operating system',
    description: 'Accounting, people, payments and control. One system that runs the whole company.',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  appleWebApp: {
    capable: true,
    title: 'Jackisa Office',
    statusBarStyle: 'black-translucent',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#2563EB' },
    { media: '(prefers-color-scheme: dark)', color: '#60A5FA' }
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${manrope.variable} ${schibsted.variable} ${fraunces.variable} segoe-font`}>
      <body className="font-sans antialiased bg-background text-foreground">
        <JsonLd data={[organizationSchema, websiteSchema, softwareApplicationSchema]} />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
