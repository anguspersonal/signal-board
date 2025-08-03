import { getPageLayout, getAuthenticatedUser } from '@/lib/page-layout'
import { getFilteredStartups, getUserSavedStartupsWithRatings } from '@/lib/startups'
import { DashboardClient } from './DashboardClient'

export default async function DashboardPage() {
  // Get authenticated user and profile
  const { user, userProfile } = await getAuthenticatedUser()

  // Fetch additional data server-side
  const [startups, savedStartups] = await Promise.all([
    getFilteredStartups(user.id, { userOnly: true }),
    getUserSavedStartupsWithRatings(user.id)
  ])

  return getPageLayout(
    user, 
    userProfile, 
    <DashboardClient 
      userProfile={userProfile}
      startups={startups}
      savedStartups={savedStartups}
    />
  )
}
