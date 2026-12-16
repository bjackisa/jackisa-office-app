'use client'

import { useMutation, useQuery, useQueryClient, type UseQueryOptions } from '@tanstack/react-query'
import { useCompanyScope } from '@/components/company-scope'

export function useCompanyQuery<T>(
  key: readonly unknown[],
  queryFn: (ctx: { companyId: string; userId: string | null }) => Promise<T>,
  options?: Omit<UseQueryOptions<T, Error, T, readonly unknown[]>, 'queryKey' | 'queryFn'>
) {
  const { companyId, userId } = useCompanyScope()
  return useQuery<T, Error, T, readonly unknown[]>({
    queryKey: ['company', companyId, ...key],
    queryFn: () => {
      if (!companyId) throw new Error('No active workspace')
      return queryFn({ companyId, userId })
    },
    enabled: Boolean(companyId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useCompanyMutation<TData, TVariables>(
  mutationFn: (variables: TVariables, ctx: { companyId: string; userId: string | null }) => Promise<TData>,
  options?: {
    invalidate?: readonly unknown[][]
    onSuccess?: (data: TData, variables: TVariables) => void
    onError?: (error: Error) => void
  }
) {
  const { companyId, userId } = useCompanyScope()
  const queryClient = useQueryClient()
  return useMutation<TData, Error, TVariables>({
    mutationFn: (variables) => {
      if (!companyId) throw new Error('No active workspace')
      return mutationFn(variables, { companyId, userId })
    },
    onSuccess: (data, variables) => {
      for (const key of options?.invalidate || []) {
        queryClient.invalidateQueries({ queryKey: key })
      }
      options?.onSuccess?.(data, variables)
    },
    onError: options?.onError,
  })
}
