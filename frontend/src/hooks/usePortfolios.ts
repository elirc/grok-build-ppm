// =============================================================================
// CUSTOM HOOK: usePortfolios
// =============================================================================
//
// This is an example of a custom hook that wraps TanStack Query.
//
// Benefits:
// - Encapsulates query logic
// - Makes components cleaner
// - Easy to add derived state or mutations later
//
// This pattern becomes very useful as your feature set grows.
// =============================================================================

import { useQuery } from '@tanstack/react-query';
import { portfolioApi } from '../api/client';

export function usePortfolios() {
  return useQuery({
    queryKey: ['portfolios'],
    queryFn: portfolioApi.list,
  });
}
