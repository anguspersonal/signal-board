import { getPageLayout, getAuthenticatedUser } from '@/lib/page-layout'
import { getFilteredStartups } from '@/lib/startups'
import { StartupsClient } from './StartupsClient'

export default async function StartupsPage() {
  // Get authenticated user and profile
  const { user, userProfile } = await getAuthenticatedUser()

  // Fetch all public startups without filters
  const startups = await getFilteredStartups(user.id, {
    userOnly: false,
    // We will apply sorting on the client
  })

  return getPageLayout(
    user,
    userProfile,
    <StartupsClient startups={startups} />,
    {}
  )
}
