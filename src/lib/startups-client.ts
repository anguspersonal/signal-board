// startups-client.ts
// ✅ Use only in client-side ('use client') components
// 🚫 Do not import into page.tsx or server logic

import { createBrowserClient } from '@supabase/ssr'

export async function toggleStartupEngagementClient(
  startupId: string, 
  type: 'saved' | 'interest'
): Promise<boolean> {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.error('User not authenticated')
    return false
  }

  // First, check if engagement already exists
  const { data: existingEngagement } = await supabase
    .from('startup_engagements')
    .select('id')
    .eq('startup_id', startupId)
    .eq('user_id', user.id)
    .eq('type', type)
    .single()

  if (existingEngagement) {
    // Remove existing engagement
    const { error } = await supabase
      .from('startup_engagements')
      .delete()
      .eq('id', existingEngagement.id)

    if (error) {
      console.error('Error removing startup engagement:', error)
      return false
    }

    return true
  } else {
    // Add new engagement
    const { error } = await supabase
      .from('startup_engagements')
      .insert({
        startup_id: startupId,
        user_id: user.id,
        type: type
      })

    if (error) {
      console.error('Error adding startup engagement:', error)
      return false
    }

    return true
  }
}

export async function getUserEngagementsClient(): Promise<{
  saved: string[]
  interested: string[]
}> {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { saved: [], interested: [] }
  }

  const { data, error } = await supabase
    .from('startup_engagements')
    .select('startup_id, type')
    .eq('user_id', user.id)

  if (error) {
    console.error('Error fetching user engagements:', error)
    return { saved: [], interested: [] }
  }

  const saved = data?.filter(e => e.type === 'saved').map(e => e.startup_id) || []
  const interested = data?.filter(e => e.type === 'interest').map(e => e.startup_id) || []

  return { saved, interested }
}

export async function deleteStartupClient(startupId: string): Promise<boolean> {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.error('User not authenticated')
    return false
  }

  // First verify the user owns this startup
  const { data: startup, error: fetchError } = await supabase
    .from('startups')
    .select('user_id, logo_url')
    .eq('id', startupId)
    .single()

  if (fetchError || !startup) {
    console.error('Error fetching startup or startup not found:', fetchError)
    return false
  }

  if (startup.user_id !== user.id) {
    console.error('User does not own this startup')
    return false
  }

  // Related rows are removed automatically via ON DELETE CASCADE on
  // foreign-key constraints, so we can delete the startup record directly.
  const { error: deleteError } = await supabase
    .from('startups')
    .delete()
    .eq('id', startupId)
    .eq('user_id', user.id) // Double-check ownership in RLS

  if (deleteError) {
    console.error('Error deleting startup:', deleteError)
    return false
  }

  // Clean up logo file if it exists
  if (startup.logo_url) {
    try {
      // Extract path from URL if it's a full URL
      const logoUrl = startup.logo_url
      let logoPath = logoUrl
      
      // If it's a full supabase URL, extract just the path
      if (logoUrl.includes('/storage/v1/object/public/startup-logos/')) {
        logoPath = logoUrl.split('/storage/v1/object/public/startup-logos/')[1]
      }
      
      await supabase.storage
        .from('startup-logos')
        .remove([logoPath])
    } catch (cleanupError) {
      console.error('Error cleaning up logo file:', cleanupError)
      // Don't fail the deletion if logo cleanup fails
    }
  }

  return true
} 