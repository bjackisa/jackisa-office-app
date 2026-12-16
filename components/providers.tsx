'use client'

import { useState } from 'react'
import { ThemeProvider } from 'next-themes'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            retry: 1,
            refetchOnWindowFocus: true,
          },
        },
      })
  )

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <NuqsAdapter>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider delayDuration={200} skipDelayDuration={100}>
            {children}
            <Toaster
              position="bottom-right"
              closeButton
              richColors
              toastOptions={{
                classNames: {
                  toast: 'rounded-xl border border-line bg-popover text-popover-foreground shadow-2',
                  title: 'text-sm font-semibold',
                  description: 'text-xs text-muted-foreground',
                  actionButton: 'rounded-lg bg-primary text-primary-foreground text-xs font-semibold',
                  cancelButton: 'rounded-lg bg-muted text-muted-foreground text-xs font-semibold',
                },
              }}
            />
          </TooltipProvider>
        </QueryClientProvider>
      </NuqsAdapter>
    </ThemeProvider>
  )
}
