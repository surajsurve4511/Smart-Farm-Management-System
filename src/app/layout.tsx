import type { Metadata } from 'next'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'

export const metadata: Metadata = {
  title: 'Farm OS — Made for the way you grow',
  description: 'A fresh perspective for your farm. Bring your fields, daily observations, crop guidance, and plans for the next season together in Farm OS.',
  keywords: ['smart farming', 'agriculture AI', 'Indian farmers', 'crop management', 'market prices', 'government schemes'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}

