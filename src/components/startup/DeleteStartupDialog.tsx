'use client'

import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { deleteStartupClient } from '@/lib/startups-client'

interface DeleteStartupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  startupId: string
  startupName: string
  onSuccess?: () => void
}

export function DeleteStartupDialog({ 
  open, 
  onOpenChange, 
  startupId, 
  startupName, 
  onSuccess 
}: DeleteStartupDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      const success = await deleteStartupClient(startupId)
      
      if (success) {
        onOpenChange(false)
        onSuccess?.()
      } else {
        console.error('Failed to delete startup')
        // You could add toast notifications here
      }
    } catch (error) {
      console.error('Error deleting startup:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Startup</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete "{startupName}"? This action cannot be undone.
            All associated data, ratings, and comments will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDeleteConfirm}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}