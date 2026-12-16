'use client'

import { createContext, useContext } from 'react'

const CompanyScopeContext = createContext<{ companyId: string | null; userId: string | null }>({
  companyId: null,
  userId: null,
})

export function CompanyScopeProvider({
  companyId,
  userId,
  children,
}: {
  companyId: string | null
  userId: string | null
  children: React.ReactNode
}) {
  return <CompanyScopeContext.Provider value={{ companyId, userId }}>{children}</CompanyScopeContext.Provider>
}

export function useCompanyScope() {
  return useContext(CompanyScopeContext)
}
