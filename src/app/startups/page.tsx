import { getPageLayout, getAuthenticatedUser } from '@/lib/page-layout'
import { getFilteredStartups } from '@/lib/startups'
import { StartupsClient } from './StartupsClient'
import { decodeFilters, decodeSort, getSearchTerm, sanitizeFilters } from '@/lib/url'

type SearchParamsProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function StartupsPage({ searchParams }: SearchParamsProps) {
  // Get authenticated user and profile
  const { user, userProfile } = await getAuthenticatedUser()

  // Fetch all public startups without filters
  const startups = await getFilteredStartups(user.id, {
    userOnly: false,
    // We will apply sorting on the client
  })

  // Parse URL search parameters
  const params = await searchParams
  const urlSearchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (typeof value === 'string') {
      urlSearchParams.set(key, value)
    } else if (Array.isArray(value)) {
      urlSearchParams.set(key, value[0] || '')
    }
  })

  // Parse URL parameters with fallbacks
  const urlFilters = decodeFilters(urlSearchParams)
  const sanitizedFilters = sanitizeFilters(urlFilters)
  const urlSort = decodeSort(urlSearchParams.get('sort') || '')
  const urlSearchTerm = getSearchTerm(urlSearchParams)

  return getPageLayout(
    user,
    userProfile,
    <StartupsClient 
      startups={startups}
      urlFilters={sanitizedFilters}
      urlSort={urlSort}
      urlSearchTerm={urlSearchTerm}
    />,
    {}
  )
}
