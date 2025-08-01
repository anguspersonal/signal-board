import { createClient } from './supabase'
import { toCreatorStartup, toRatedStartup } from '@/types/helpers'
import { StartupBase, StartupWithCreator, StartupWithRatings, StartupFilterOptions } from '@/types/startup'
import { logger } from './logger'
import { fullStartupFields } from './constants'

// Common field selectors for consistent querying
const BASIC_STARTUP_FIELDS = `
  id,
  name,
  summary,
  description,
  user_id,
  website_url,
  tags,
  logo_url,
  visibility,
  status,
  created_at
` as const

// Helper function to apply filters to a Supabase query
function applyFiltersToQuery(
  query: any, // eslint-disable-line @typescript-eslint/no-explicit-any
  userId: string,
  filters: StartupFilterOptions
) {
  // Apply visibility filter
  if (filters.visibility && filters.visibility.length > 0) {
    query = query.in('visibility', filters.visibility)
  }

  // Apply user-only filter
  if (filters.userOnly) {
    query = query.eq('user_id', userId)
  } else {
    // Default behavior: include public startups and user's own startups
    query = query.or(`visibility.eq.public,user_id.eq.${userId}`)
  }

  // Apply tags filter
  if (filters.tags && filters.tags.length > 0) {
    // Filter startups that contain any of the specified tags
    query = query.overlaps('tags', filters.tags)
  }

  // Apply status filter
  if (filters.status && filters.status.length > 0) {
    query = query.in('status', filters.status)
  }

  // Apply sorting
  const sortBy = filters.sortBy || 'created_at'
  const sortOrder = filters.sortOrder || 'desc'
  query = query.order(sortBy, { ascending: sortOrder === 'asc' })

  return query
}

// Helper function to get accessible startup IDs for a user
async function getAccessibleStartupIds(userId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data: accessData, error: accessError } = await supabase
    .from('startup_access')
    .select('startup_id')
    .eq('user_id', userId)

  if (accessError || !accessData) {
    return []
  }

  return accessData.map(a => a.startup_id)
}

// Utility function to override engagement status on a startup
function overrideStartupEngagement(
  startup: StartupWithRatings,
  overrides: { saved?: boolean; interested?: boolean }
): StartupWithRatings {
  return {
    ...startup,
    ...overrides
  }
}

// Helper function to apply rating filters to enriched startups
function applyRatingFilters(
  startups: (StartupWithRatings | null)[],
  filters: StartupFilterOptions
): StartupWithRatings[] {
  return startups
    .filter((startup): startup is StartupWithRatings => {
      if (!startup) return false
      
      // Apply rating filter if specified
      if (filters.minRating && (startup.avg_rating || 0) < filters.minRating) {
        return false
      }
      if (filters.maxRating && (startup.avg_rating || 0) > filters.maxRating) {
        return false
      }
      
      return true
    })
}



// Optimized helper function to enrich a startup with ratings and metadata
async function enrichStartupWithRatingsAndMeta(
  startup: StartupBase,
  currentUserId: string
): Promise<StartupWithRatings | null> {
  const supabase = await createClient()

  try {
    // Batch all queries for better performance
    const [
      ratingsResult,
      userResult,
      engagementsResult
    ] = await Promise.all([
      // Get only most recent ratings data in one query
      supabase
        .from('startup_ratings')
        .select('id, dimension, score, comment, user_id, visibility, most_recent_from_user')
        .eq('startup_id', startup.id)
        .eq('most_recent_from_user', true),
      
      // Get creator info
      supabase
        .from('users')
        .select('name, email')
        .eq('id', startup.user_id)
        .single(),
      
      // Get user engagements (both saved and interested in one query)
      supabase
        .from('startup_engagements')
        .select('type')
        .eq('startup_id', startup.id)
        .eq('user_id', currentUserId)
        .in('type', ['saved', 'interest'])
    ])

    // Process ratings data - always ensure non-null array
    const ratingsData = ratingsResult.data || []
    const userRatings = ratingsData.map(rating => ({
      id: rating.id,
      dimension: rating.dimension,
      score: rating.score,
      comment: rating.comment,
      user_id: rating.user_id,
      visibility: rating.visibility
    })) // Always non-null array, consistent with type usage

    // Calculate average score
    const scores = ratingsData
      .map(rating => rating.score)
      .filter((score): score is number => score !== null)
    const averageScore = scores.length > 0 
      ? Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10
      : 0

    // Calculate dimension ratings
    const dimensionGroups = ratingsData.reduce((acc, rating) => {
      if (!acc[rating.dimension]) {
        acc[rating.dimension] = []
      }
      if (rating.score !== null) {
        acc[rating.dimension].push(rating.score)
      }
      return acc
    }, {} as Record<string, number[]>)

    const dimensionRatings: Record<string, { avg: number; count: number }> = {}
    Object.entries(dimensionGroups).forEach(([dimension, scores]) => {
      const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length
      dimensionRatings[dimension] = {
        avg: Math.round(avg * 10) / 10,
        count: scores.length
      }
    })

    // Process user data
    const users = userResult.data ? { 
      name: userResult.data.name, 
      email: userResult.data.email 
    } : undefined

    // Process engagements
    const engagements = engagementsResult.data || []
    const saved = engagements.some(e => e.type === 'saved')
    const interested = engagements.some(e => e.type === 'interest')

    const isOwnStartup = startup.user_id === currentUserId
    const creatorName = isOwnStartup ? 'You' : users?.name || 'Unknown'

    return toRatedStartup(
      startup,
      averageScore,
      creatorName,
      userRatings,
      dimensionRatings,
      saved,
      interested,
      users
    )
  } catch (error) {
    logger.error('Error enriching startup with ratings and metadata', { 
      startupId: startup.id, 
      currentUserId, 
      error 
    })
    return null
  }
}

export async function getUserStartups(userId: string): Promise<StartupWithCreator[]> {
  logger.debug('Fetching user startups', { userId })
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('startups')
    .select(BASIC_STARTUP_FIELDS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    logger.error('Error fetching user startups', { userId, error })
    return []
  }

  logger.debug('Found user startups', { userId, count: data?.length || 0 })

  // Transform to include creator information using helper function
  const startupsWithCreator = (data as StartupBase[]).map(startup => 
    toCreatorStartup(startup)
  )

  logger.debug('Processed user startups', { userId, count: startupsWithCreator.length })
  return startupsWithCreator
}

export async function getUserStartupsWithRatings(userId: string): Promise<StartupWithRatings[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('startups')
    .select(BASIC_STARTUP_FIELDS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    logger.error('Error fetching user startups', { userId, error })
    return []
  }

  logger.debug('Found user startups', { userId, count: data?.length || 0 })

  // Get ratings and additional data for each startup
  const startupsWithRatings = await Promise.all(
    (data as StartupBase[]).map(async (startup) => {
      return await enrichStartupWithRatingsAndMeta(startup, userId)
    })
  )

  logger.debug('Processed user startups with ratings', { userId, count: startupsWithRatings.length })
  return startupsWithRatings.filter(Boolean) as StartupWithRatings[]
}

export async function getStartupById(startupId: string): Promise<StartupBase | null> {
  logger.debug('Fetching startup by ID', { startupId })
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('startups')
    .select(`
      id,
      name,
      summary,
      description,
      user_id,
      website_url,
      tags,
      logo_url,
      visibility,
      created_at,
      status,
      asks_and_opportunities
    `)
    .eq('id', startupId)
    .single()

  if (error) {
    logger.error('Error fetching startup', { startupId, error })
    return null
  }

  logger.debug('Found startup', { startupId, startupName: data?.name })
  return data
}

export async function updateStartup(
  startupId: string, 
  updates: Partial<StartupBase>
): Promise<{ success: boolean; error?: string }> {
  logger.debug('Updating startup', { startupId })
  
  try {
    const supabase = await createClient()
    
    const { error } = await supabase
      .from('startups')
      .update(updates)
      .eq('id', startupId)

    if (error) {
      logger.error('Error updating startup', { startupId, error })
      return { success: false, error: error.message }
    }

    logger.debug('Successfully updated startup', { startupId })
    return { success: true }
  } catch (error) {
    logger.error('Unexpected error updating startup', { startupId, error })
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

export async function getStartupWithFullDetails(startupId: string, currentUserId: string): Promise<StartupWithRatings | null> {
  logger.debug('Fetching startup with full details', { startupId, currentUserId })
  const supabase = await createClient()
  
  // First, get the startup data
  const { data: startupData, error: startupError } = await supabase
    .from('startups')
    .select(fullStartupFields)
    .eq('id', startupId)
    .single()

  if (startupError || !startupData) {
    logger.error('Error fetching startup', { startupId, error: startupError })
    return null
  }

  const enrichedStartup = await enrichStartupWithRatingsAndMeta(startupData, currentUserId)

  logger.debug('Startup with full details processed', { 
    startupId, 
    startupName: startupData.name, 
    averageScore: enrichedStartup?.avg_rating, 
    ratingsCount: enrichedStartup?.user_ratings?.length, 
    saved: enrichedStartup?.saved,
    interested: enrichedStartup?.interested
  })

  return enrichedStartup
} 

export async function toggleStartupEngagement(
  startupId: string, 
  userId: string, 
  type: 'saved' | 'interest'
): Promise<{ success: boolean; isEngaged: boolean; error?: string }> {
  logger.debug('Toggling startup engagement', { startupId, userId, type })
  
  try {
    const supabase = await createClient()
    
    // First, check if engagement already exists
    const { data: existingEngagement, error: selectError } = await supabase
      .from('startup_engagements')
      .select('id')
      .eq('startup_id', startupId)
      .eq('user_id', userId)
      .eq('type', type)
      .single()

    if (selectError && selectError.code !== 'PGRST116') {
      logger.error('Error checking existing engagement', { startupId, userId, type, error: selectError })
      return { success: false, isEngaged: false, error: selectError.message }
    }

    if (existingEngagement) {
      // Remove existing engagement
      const { error } = await supabase
        .from('startup_engagements')
        .delete()
        .eq('id', existingEngagement.id)

      if (error) {
        logger.error('Error removing startup engagement', { startupId, userId, type, error })
        return { success: false, isEngaged: true, error: error.message }
      }

      logger.debug('Removed startup engagement', { startupId, userId, type })
      return { success: true, isEngaged: false }
    } else {
      // Add new engagement
      const { error } = await supabase
        .from('startup_engagements')
        .insert({
          startup_id: startupId,
          user_id: userId,
          type: type
        })

      if (error) {
        logger.error('Error adding startup engagement', { startupId, userId, type, error })
        return { success: false, isEngaged: false, error: error.message }
      }

      logger.debug('Added startup engagement', { startupId, userId, type })
      return { success: true, isEngaged: true }
    }
  } catch (error) {
    logger.error('Unexpected error toggling startup engagement', { startupId, userId, type, error })
    return { 
      success: false, 
      isEngaged: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

/**
 * Get filtered startups with ratings based on flexible filter options
 * @param userId - Current user ID for access control
 * @param filters - Filter options for the query
 * @returns Promise<StartupWithRatings[]>
 */
export async function getFilteredStartups(
  userId: string, 
  filters: StartupFilterOptions = {}
): Promise<StartupWithRatings[]> {
  logger.debug('Fetching filtered startups', { userId, filters })
  
  try {
    const supabase = await createClient()
    
    // Build and execute the base query with filters
    let query = supabase.from('startups').select(BASIC_STARTUP_FIELDS)
    query = applyFiltersToQuery(query, userId, filters)
    
    const { data, error } = await query

    if (error) {
      logger.error('Error fetching filtered startups', { userId, filters, error })
      return []
    }

    // Get additional accessible startups if not user-only
    let additionalStartups: StartupBase[] = []
    if (!filters.userOnly) {
      const accessibleStartupIds = await getAccessibleStartupIds(userId)
      
      if (accessibleStartupIds.length > 0) {
        const { data: additionalData, error: additionalError } = await supabase
          .from('startups')
          .select(BASIC_STARTUP_FIELDS)
          .in('id', accessibleStartupIds)
          .not('user_id', 'eq', userId)
          .not('visibility', 'eq', 'public')

        if (!additionalError && additionalData) {
          additionalStartups = additionalData
        }
      }
    }

    // Combine and deduplicate startups
    const allStartups = [...(data || []), ...additionalStartups]
    const uniqueStartups = allStartups.filter((startup, index, self) => 
      index === self.findIndex(s => s.id === startup.id)
    )

    logger.debug('Found filtered startups', { 
      count: uniqueStartups.length,
      filters
    })

    // Enrich startups with ratings and metadata
    const startupsWithRatings = await Promise.all(
      uniqueStartups.map(startup => enrichStartupWithRatingsAndMeta(startup, userId))
    )

    // Apply rating filters and sort
    const filteredResults = applyRatingFilters(startupsWithRatings, filters)
    
    if (filters.sortBy === 'avg_rating') {
      filteredResults.sort((a, b) => {
        const aRating = a.avg_rating || 0
        const bRating = b.avg_rating || 0
        return filters.sortOrder === 'asc' ? aRating - bRating : bRating - aRating
      })
    }

    logger.debug('Processed filtered startups with ratings', { 
      count: filteredResults.length,
      filters
    })
    
    return filteredResults
  } catch (error) {
    logger.error('Unexpected error in getFilteredStartups', { userId, filters, error })
    return []
  }
}

/**
 * @deprecated Use getFilteredStartups() instead for more flexible filtering
 */
export async function getAllVisibleStartupsWithRatings(currentUserId: string): Promise<StartupWithRatings[]> {
  logger.warn('getAllVisibleStartupsWithRatings is deprecated. Use getFilteredStartups() instead.')
  return await getFilteredStartups(currentUserId, {
    visibility: ['public', 'invite-only'] as const
  })
}

export async function getUserEngagements(userId: string): Promise<{
  readonly saved: readonly string[]
  readonly interested: readonly string[]
}> {
  logger.debug('Fetching user engagements', { userId })
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('startup_engagements')
    .select('startup_id, type')
    .eq('user_id', userId)

  if (error) {
    logger.error('Error fetching user engagements', { userId, error })
    return { saved: [], interested: [] }
  }

  const saved = data?.filter(e => e.type === 'saved').map(e => e.startup_id) || []
  const interested = data?.filter(e => e.type === 'interest').map(e => e.startup_id) || []

  logger.debug('Found user engagements', { userId, savedCount: saved.length, interestedCount: interested.length })
  return { saved, interested }
}

export async function getAverageRatings(startupId: string): Promise<Record<string, { avg: number; count: number }>> {
  logger.debug('Getting average ratings for startup', { startupId })
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('startup_ratings')
    .select('dimension, score')
    .eq('startup_id', startupId)
    .eq('most_recent_from_user', true)

  if (error) {
    logger.error('Error fetching dimension ratings for startup', { startupId, error })
    return {}
  }

  if (!data || data.length === 0) {
    return {}
  }

  // Group by dimension and calculate averages (RLS already filtered visible ratings)
  const dimensionGroups = data.reduce((acc, rating) => {
    if (!acc[rating.dimension]) {
      acc[rating.dimension] = []
    }
    if (rating.score !== null) {
      acc[rating.dimension].push(rating.score)
    }
    return acc
  }, {} as Record<string, number[]>)

  const dimensionRatings: Record<string, { avg: number; count: number }> = {}
  
  Object.entries(dimensionGroups).forEach(([dimension, scores]) => {
    const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length
    dimensionRatings[dimension] = {
      avg: Math.round(avg * 10) / 10,
      count: scores.length
    }
  })

  return dimensionRatings
}

/**
 * Check if a user can view sensitive data (ratings, comments) for a startup
 * Based on visibility settings and access control
 */
export async function canViewSensitiveData(
  startupId: string,
  currentUserId: string
): Promise<boolean> {
  logger.debug('Checking if user can view sensitive data', { startupId, currentUserId })
  
  try {
    const supabase = await createClient()

    // Get startup visibility and access in parallel
    const [startupResult, accessResult] = await Promise.all([
      supabase
        .from('startups')
        .select('visibility, user_id')
        .eq('id', startupId)
        .single(),
      supabase
        .from('startup_access')
        .select('role')
        .eq('startup_id', startupId)
        .eq('user_id', currentUserId)
        .in('role', ['viewer', 'commenter', 'editor'])
        .single()
    ])

    const { data: startup, error: startupError } = startupResult
    
    // If we can't fetch startup data, we need to be cautious about access
    // However, we should not automatically deny access as this could be a temporary DB issue
    if (startupError || !startup) {
      logger.error('Error fetching startup for visibility check', { 
        startupId, 
        currentUserId, 
        error: startupError 
      })
      
      // For database errors, check if user has explicit access as fallback
      const { data: access, error: accessError } = accessResult
      if (!accessError && access) {
        logger.debug('Startup fetch failed but user has explicit access', { 
          startupId, 
          currentUserId, 
          role: access.role 
        })
        return true
      }
      
      // If we can't determine access at all, err on the side of caution
      return false
    }

    // Owner can always view sensitive data
    if (startup.user_id === currentUserId) {
      logger.debug('User owns startup, can view sensitive data', { startupId, currentUserId })
      return true
    }

    // Public startups show sensitive data to everyone
    if (startup.visibility === 'public') {
      logger.debug('Startup is public, user can view sensitive data', { startupId, currentUserId })
      return true
    }

    // For private/invite-only startups, check explicit access
    const { data: access, error: accessError } = accessResult
    if (accessError || !access) {
      logger.debug('User has no access to sensitive data', { startupId, currentUserId })
      return false
    }

    logger.debug('User has access to sensitive data', { startupId, currentUserId, role: access.role })
    return true
  } catch (error) {
    logger.error('Unexpected error checking sensitive data access', { startupId, currentUserId, error })
    return false
  }
}

export async function getUserSavedStartupsWithRatings(userId: string): Promise<StartupWithRatings[]> {
  logger.debug('Fetching user saved startups with ratings', { userId })
  const supabase = await createClient()
  
  // First, get the startup IDs that the user has saved
  const { data: savedEngagements, error: engagementsError } = await supabase
    .from('startup_engagements')
    .select('startup_id')
    .eq('user_id', userId)
    .eq('type', 'saved')

  if (engagementsError) {
    logger.error('Error fetching saved engagements', { userId, error: engagementsError })
    return []
  }

  if (!savedEngagements || savedEngagements.length === 0) {
    logger.debug('No saved startups found', { userId })
    return []
  }

  const savedStartupIds = savedEngagements.map(e => e.startup_id)

  // Get the actual startup data for saved startups
  const { data: startupsData, error: startupsError } = await supabase
    .from('startups')
    .select(BASIC_STARTUP_FIELDS)
    .in('id', savedStartupIds)
    .order('created_at', { ascending: false })

  if (startupsError) {
    logger.error('Error fetching saved startups', { userId, error: startupsError })
    return []
  }

  logger.debug('Found saved startups', { userId, count: startupsData?.length || 0 })

  // Get ratings and additional data for each saved startup
  // We can optimize by knowing these are all saved, so we skip the engagement query
  const savedStartupsWithRatings = await Promise.all(
    (startupsData as StartupBase[]).map(async (startup) => {
      const enrichedStartup = await enrichStartupWithRatingsAndMeta(startup, userId)
      
      // Use utility to override saved status since we know these are all saved startups
      return enrichedStartup ? overrideStartupEngagement(enrichedStartup, { saved: true }) : null
    })
  )

  logger.debug('Processed saved startups with ratings', { userId, count: savedStartupsWithRatings.length })
  return savedStartupsWithRatings.filter(Boolean) as StartupWithRatings[]
}

 