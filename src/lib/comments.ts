import { createBrowserSupabaseClient } from './supabase-client'
import type { CommentNode } from './comment-utils'
export type { CommentNode } from './comment-utils'

export interface StartupComment {
  id: string
  startup_id: string
  user_id: string
  parent_comment_id?: string | null
  content: string
  score: number
  is_deleted: boolean
  created_at: string
  updated_at: string
  users: {
    name: string
    profile_pic_url: string | null
  } | null
}

export interface CreateCommentData {
  startup_id: string
  user_id: string
  content: string
  parent_comment_id?: string | null
}

export interface CommentVoteData {
  comment_id: string
  user_id: string
  value: -1 | 1
}

export type CommentSort = 'top' | 'new' | 'old'

export interface GetCommentsOptions {
  sort?: CommentSort
  limit?: number
  cursor?: string
}

// Type for basic comment data from database (without user info)
interface BasicCommentData {
  id: string
  startup_id: string
  user_id: string
  parent_comment_id?: string | null
  content: string
  score: number
  is_deleted: boolean
  created_at: string
  updated_at: string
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
      .select('id, startup_id, user_id, parent_comment_id, content, score, is_deleted, created_at, updated_at')
      .eq('startup_id', startupId)
      .eq('is_deleted', false)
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
    const userIds = [...new Set(basicData.map(comment => comment.user_id))].filter(id => id)
    
    // If no valid user IDs, return comments without user data
    if (userIds.length === 0) {
      console.warn('No valid user IDs found in comments')
      return basicData.map((comment: BasicCommentData) => ({
        id: comment.id,
        startup_id: comment.startup_id,
        user_id: comment.user_id,
        parent_comment_id: comment.parent_comment_id,
        content: comment.content,
        score: comment.score,
        is_deleted: comment.is_deleted,
        created_at: comment.created_at,
        updated_at: comment.updated_at,
        users: null
      }))
    }
    
    // Get user information separately
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, name, profile_pic_url')
      .in('id', userIds)

    if (userError) {
      console.error('Error fetching user data:', {
        error: userError,
        code: userError?.code,
        message: userError?.message,
        details: userError?.details,
        hint: userError?.hint,
        userIds: userIds
      })
      
      // Handle specific error cases
      if (userError.code === '42P01') {
        console.warn('users table does not exist - returning comments without user data')
      } else if (userError.code === '42501') {
        console.warn('insufficient privileges to access users table - returning comments without user data')
      } else {
        console.warn('unknown error accessing users table - returning comments without user data')
      }
      
      // Return comments without user data if we can't fetch users
      return basicData.map((comment: BasicCommentData) => ({
        id: comment.id,
        startup_id: comment.startup_id,
        user_id: comment.user_id,
        parent_comment_id: comment.parent_comment_id,
        content: comment.content,
        score: comment.score,
        is_deleted: comment.is_deleted,
        created_at: comment.created_at,
        updated_at: comment.updated_at,
        users: null
      }))
    }

    // Create a map of user data
    const userMap = new Map()
    if (userData) {
      userData.forEach(user => {
        userMap.set(user.id, { name: user.name, profile_pic_url: user.profile_pic_url })
      })
    }

    // Combine comment data with user data
    const comments: StartupComment[] = basicData.map((comment: BasicCommentData) => ({
      id: comment.id,
      startup_id: comment.startup_id,
      user_id: comment.user_id,
      parent_comment_id: comment.parent_comment_id,
      content: comment.content,
      score: comment.score,
      is_deleted: comment.is_deleted,
      created_at: comment.created_at,
      updated_at: comment.updated_at,
      users: userMap.get(comment.user_id) || null
    }))

    return comments
  } catch (error) {
    console.error('Error in getComments:', {
      error,
      startupId,
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      errorStack: error instanceof Error ? error.stack : undefined
    })
    // Return empty array instead of throwing to prevent UI crashes
    return []
  }
}

/**
 * Fetch comments for a specific startup as a hierarchical tree
 * @param startupId - The ID of the startup to fetch comments for
 * @param sort - Sort key for comment ordering
 * @returns Promise<{ comments: CommentNode[]; nextCursor: string | null }> - Paginated comment tree
 */
export async function getCommentsTree(
  startupId: string,
  { sort = 'top', limit = 50, cursor }: GetCommentsOptions = {}
): Promise<{ comments: CommentNode[]; nextCursor: string | null }> {
  const supabase = createBrowserSupabaseClient()

  const orderColumn = sort === 'new' || sort === 'old' ? 'created_at' : 'score'
  const ascending = sort === 'old'

  let query = supabase
    .from('startup_comments')
    .select(
      `id,parent_comment_id,content,created_at,updated_at,is_deleted,score,user:users(id,name,avatar_url:profile_pic_url)`
    )
    .eq('startup_id', startupId)
    .order(orderColumn as 'created_at' | 'score', { ascending })
    .order('created_at', { ascending: true })

  if (cursor) {
    query = query.lt(orderColumn, cursor)
  }

  query = query.limit(limit)

  const { data, error } = await query
  if (error) throw error

  const raw = data ?? []
  const byId = new Map<string, CommentNode>()

  // fetch user votes
  const { data: { user } } = await supabase.auth.getUser()
  const voteMap = new Map<string, number>()
  if (user && raw.length) {
    const { data: votes } = await supabase
      .from('comment_votes')
      .select('comment_id,value')
      .eq('user_id', user.id)
      .in('comment_id', raw.map(r => r.id))
    votes?.forEach(v => voteMap.set(v.comment_id, v.value))
  }

  // prepare nodes
  raw.forEach(r => {
    byId.set(r.id, {
      id: r.id,
      parent_comment_id: r.parent_comment_id,
      body: r.is_deleted ? null : r.content,
      created_at: r.created_at,
      updated_at: r.updated_at ?? null,
      is_deleted: r.is_deleted,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      user: (r as any).user || null,
      score: r.score ?? 0,
      my_vote: (voteMap.get(r.id) as -1 | 0 | 1) ?? 0,
      children: [],
    })
  })

  const roots: CommentNode[] = []
  byId.forEach(node => {
    const parent = node.parent_comment_id ? byId.get(node.parent_comment_id) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  })

  const nextCursorValue = raw.length === limit ? raw[raw.length - 1][orderColumn] : null

  return { comments: roots, nextCursor: nextCursorValue }
}

export function buildCommentTree(list: CommentNode[]): CommentNode[] {
  const byId = new Map<string, CommentNode>()
  const roots: CommentNode[] = []
  for (const c of list) byId.set(c.id, { ...c, children: [] })
  byId.forEach(node => {
    const parent = node.parent_comment_id ? byId.get(node.parent_comment_id) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  })
  return roots
}

/**
 * Create a new comment
 * @param commentData - The comment data to create
 * @returns Promise<StartupComment | null> - The created comment or null if failed
 */
export async function createComment(commentData: CreateCommentData): Promise<StartupComment | null> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    // Verify user is authenticated before creating comment
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      console.error('Authentication error:', authError)
      throw new Error('Authentication failed')
    }
    
    if (!user) {
      console.error('No authenticated user found')
      throw new Error('You must be logged in to post comments')
    }
    
    // Verify the user_id in the comment data matches the authenticated user
    if (commentData.user_id !== user.id) {
      console.error('User ID mismatch - potential security issue')
      throw new Error('User ID mismatch')
    }
    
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
          parent_comment_id: commentData.parent_comment_id || null,
          content: commentData.content,
          score: 0,
          is_deleted: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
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

    // Get user information for the comment
    let userData = null
    
    // First, try to get user information from the users table (profile)
    try {
      const { data: userResult, error: userError } = await supabase
        .from('users')
        .select('id, name, profile_pic_url')
        .eq('id', data.user_id)
        .single()

      if (!userError && userResult) {
        userData = { name: userResult.name, profile_pic_url: userResult.profile_pic_url }
      }
    } catch (userError) {
      console.warn('Could not fetch user profile for comment:', userError)
    }
    
    // If no profile data found, create fallback from auth user data
    if (!userData) {
      const generateFallbackName = (email: string | undefined): string => {
        if (!email) return 'User'
        const emailPart = email.split('@')[0]
        return emailPart.charAt(0).toUpperCase() + emailPart.slice(1).toLowerCase()
      }
      
      const userName = user.user_metadata?.full_name || 
                      user.user_metadata?.name || 
                      generateFallbackName(user.email)
      
      userData = { 
        name: userName,
        profile_pic_url: null
      }
      
      // Optionally, create the user profile if it doesn't exist
      try {
        await supabase
          .from('users')
          .insert({
            id: user.id,
            name: userName,
            profile_pic_url: user.user_metadata?.avatar_url || null,
          })
        console.log('Created user profile for comment user')
      } catch (profileError) {
        console.warn('Could not create user profile (may already exist):', profileError)
      }
    }

    // Transform the data to match our interface
    const comment: StartupComment = {
      id: data.id,
      startup_id: data.startup_id,
      user_id: data.user_id,
      parent_comment_id: commentData.parent_comment_id || null,
      content: data.content,
      score: 0, // New comments start with 0 score
      is_deleted: false, // New comments are not deleted
      created_at: data.created_at,
      updated_at: data.created_at, // Initially same as created_at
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
 * Vote on a comment (upvote or downvote)
 * @param voteData - The vote data including comment_id, user_id, and value (-1 or 1)
 * @returns Promise<boolean> - True if voting was successful
 */
export async function voteOnComment(voteData: CommentVoteData): Promise<boolean> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    // Verify user is authenticated before voting
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      console.error('Authentication error:', authError)
      throw new Error('Authentication failed')
    }
    
    if (!user) {
      console.error('No authenticated user found')
      throw new Error('You must be logged in to vote on comments')
    }
    
    // Verify the user_id in the vote data matches the authenticated user
    if (voteData.user_id !== user.id) {
      console.error('User ID mismatch - potential security issue')
      throw new Error('User ID mismatch')
    }
    
    console.log('Attempting to vote on comment with data:', voteData)
    
    // Use upsert to handle both insert and update cases
    const { error } = await supabase
      .from('comment_votes')
      .upsert([voteData], { 
        onConflict: 'user_id,comment_id',
        ignoreDuplicates: false 
      })

    if (error) {
      console.error('Error voting on comment:', error)
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      })
      
      // If the table doesn't exist or there's a permission issue, return false
      if (error.code === '42P01' || error.code === '42501') {
        console.warn('comment_votes table may not exist or user lacks permissions')
        return false
      }
      
      throw error
    }

    console.log('Successfully voted on comment')
    return true
  } catch (error) {
    console.error('Error in voteOnComment:', error)
    return false
  }
}

/**
 * Remove a vote on a comment (unvote)
 * @param commentId - The ID of the comment to unvote
 * @param userId - The ID of the user removing the vote
 * @returns Promise<boolean> - True if unvoting was successful
 */
export async function removeVote(commentId: string, userId: string): Promise<boolean> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    // Verify user is authenticated before removing vote
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      console.error('Authentication error:', authError)
      throw new Error('Authentication failed')
    }
    
    if (!user) {
      console.error('No authenticated user found')
      throw new Error('You must be logged in to remove votes')
    }
    
    // Verify the user_id matches the authenticated user
    if (userId !== user.id) {
      console.error('User ID mismatch - potential security issue')
      throw new Error('User ID mismatch')
    }
    
    console.log('Attempting to remove vote on comment:', commentId)
    
    const { error } = await supabase
      .from('comment_votes')
      .delete()
      .eq('comment_id', commentId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error removing vote:', error)
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      })
      
      // If the table doesn't exist or there's a permission issue, return false
      if (error.code === '42P01' || error.code === '42501') {
        console.warn('comment_votes table may not exist or user lacks permissions')
        return false
      }
      
      throw error
    }

    console.log('Successfully removed vote on comment')
    return true
  } catch (error) {
    console.error('Error in removeVote:', error)
    return false
  }
}

/**
 * Get a user's vote on a specific comment
 * @param commentId - The ID of the comment
 * @param userId - The ID of the user
 * @returns Promise<number | null> - The vote value (-1, 1) or null if no vote
 */
export async function getUserVote(commentId: string, userId: string): Promise<number | null> {
  try {
    const supabase = createBrowserSupabaseClient()
    
    const { data, error } = await supabase
      .from('comment_votes')
      .select('value')
      .eq('comment_id', commentId)
      .eq('user_id', userId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned - user hasn't voted
        return null
      }
      console.error('Error getting user vote:', error)
      return null
    }

    return data?.value || null
  } catch (error) {
    console.error('Error in getUserVote:', error)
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
    
    // Verify user is authenticated before deleting comment
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      console.error('Authentication error:', authError)
      throw new Error('Authentication failed')
    }
    
    if (!user) {
      console.error('No authenticated user found')
      throw new Error('You must be logged in to delete comments')
    }
    
    // Use soft delete by setting is_deleted to true
    const { error } = await supabase
      .from('startup_comments')
      .update({ is_deleted: true })
      .eq('id', commentId)
      .eq('user_id', user.id) // Only allow users to delete their own comments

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

export async function updateComment(commentId: string, body: string): Promise<boolean> {
  try {
    const supabase = createBrowserSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Authentication failed')
    const { error } = await supabase
      .from('startup_comments')
      .update({ content: body, updated_at: new Date().toISOString() })
      .eq('id', commentId)
      .eq('user_id', user.id)
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error in updateComment:', error)
    return false
  }
}

export async function softDeleteComment(commentId: string) {
  return deleteComment(commentId)
}

export async function setVote(commentId: string, value: -1 | 0 | 1): Promise<boolean> {
  try {
    const supabase = createBrowserSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Authentication failed')
    if (value === 0) {
      return removeVote(commentId, user.id)
    }
    return voteOnComment({ comment_id: commentId, user_id: user.id, value })
  } catch (error) {
    console.error('Error in setVote:', error)
    return false
  }
}