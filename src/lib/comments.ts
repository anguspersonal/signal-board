import { createBrowserSupabaseClient } from './supabase-client'

export interface StartupComment {
  id: string
  startup_id: string
  user_id: string
  content: string
  created_at: string
  users: {
    name: string
    email: string
  } | null
}

export interface CreateCommentData {
  startup_id: string
  user_id: string
  content: string
}

// Type for basic comment data from database (without user info)
interface BasicCommentData {
  id: string
  startup_id: string
  user_id: string
  content: string
  created_at: string
}

/**
 * Fetch comments for a specific startup
 * @param startupId - The ID of the startup to fetch comments for
 * @returns Promise<StartupComment[]> - Array of comments with user information
 */
export async function getComments(startupId: string): Promise<StartupComment[]> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    // First, try to get comments without the join to see if the table exists
    const { data: basicData, error: basicError } = await supabase
      .from('startup_comments')
      .select('id, startup_id, user_id, content, created_at')
      .eq('startup_id', startupId)
      .order('created_at', { ascending: false })

    if (basicError) {
      console.error('Error fetching comments (basic):', basicError)
      // If the table doesn't exist or there's a permission issue, return empty array
      if (basicError.code === '42P01' || basicError.code === '42501') {
        console.warn('startup_comments table may not exist or user lacks permissions')
        return []
      }
      throw basicError
    }

    if (!basicData || basicData.length === 0) {
      return []
    }

    // If we have basic data, try to get user information
    const userIds = [...new Set(basicData.map(comment => comment.user_id))]
    
    // Get user information separately
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, name, email')
      .in('id', userIds)

    if (userError) {
      console.error('Error fetching user data:', userError)
      // Return comments without user data if we can't fetch users
      return basicData.map((comment: BasicCommentData) => ({
        id: comment.id,
        startup_id: comment.startup_id,
        user_id: comment.user_id,
        content: comment.content,
        created_at: comment.created_at,
        users: null
      }))
    }

    // Create a map of user data
    const userMap = new Map()
    if (userData) {
      userData.forEach(user => {
        userMap.set(user.id, { name: user.name, email: user.email })
      })
    }

    // Combine comment data with user data
    const comments: StartupComment[] = basicData.map((comment: BasicCommentData) => ({
      id: comment.id,
      startup_id: comment.startup_id,
      user_id: comment.user_id,
      content: comment.content,
      created_at: comment.created_at,
      users: userMap.get(comment.user_id) || null
    }))

    return comments
  } catch (error) {
    console.error('Error in getComments:', error)
    // Return empty array instead of throwing to prevent UI crashes
    return []
  }
}

/**
 * Create a new comment
 * @param commentData - The comment data to create
 * @returns Promise<StartupComment | null> - The created comment or null if failed
 */
export async function createComment(commentData: CreateCommentData): Promise<StartupComment | null> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    console.log('Attempting to create comment with data:', commentData)
    
    // First, insert the comment without trying to join users
    const { data, error } = await supabase
      .from('startup_comments')
      .insert([commentData])
      .select('id, startup_id, user_id, content, created_at')
      .single()

    if (error) {
      console.error('Error creating comment:', error)
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      })
      
      // If the table doesn't exist or there's a permission issue, return null
      if (error.code === '42P01' || error.code === '42501') {
        console.warn('startup_comments table may not exist or user lacks permissions')
        return null
      }
      
      // For development/testing, create a mock comment if the table doesn't exist
      if (error.code === '42P01') {
        console.warn('Creating mock comment for development')
        const mockComment: StartupComment = {
          id: `mock-${Date.now()}`,
          startup_id: commentData.startup_id,
          user_id: commentData.user_id,
          content: commentData.content,
          created_at: new Date().toISOString(),
          users: null
        }
        return mockComment
      }
      
      throw error
    }

    if (!data) {
      console.warn('No data returned from comment creation')
      return null
    }

    console.log('Successfully created comment:', data)

    // Now try to get user information separately
    let userData = null
    try {
      const { data: userResult, error: userError } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('id', data.user_id)
        .single()

      if (!userError && userResult) {
        userData = { name: userResult.name, email: userResult.email }
      }
    } catch (userError) {
      console.warn('Could not fetch user data for comment:', userError)
    }

    // Transform the data to match our interface
    const comment: StartupComment = {
      id: data.id,
      startup_id: data.startup_id,
      user_id: data.user_id,
      content: data.content,
      created_at: data.created_at,
      users: userData
    }

    return comment
  } catch (error) {
    console.error('Error in createComment:', error)
    console.error('Error type:', typeof error)
    console.error('Error keys:', error ? Object.keys(error) : 'No error object')
    return null
  }
}

/**
 * Delete a comment by ID
 * @param commentId - The ID of the comment to delete
 * @returns Promise<boolean> - True if deletion was successful
 */
export async function deleteComment(commentId: string): Promise<boolean> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    const { error } = await supabase
      .from('startup_comments')
      .delete()
      .eq('id', commentId)

    if (error) {
      console.error('Error deleting comment:', error)
      // If the table doesn't exist or there's a permission issue, return false
      if (error.code === '42P01' || error.code === '42501') {
        console.warn('startup_comments table may not exist or user lacks permissions')
        return false
      }
      throw error
    }

    return true
  } catch (error) {
    console.error('Error in deleteComment:', error)
    return false
  }
} 