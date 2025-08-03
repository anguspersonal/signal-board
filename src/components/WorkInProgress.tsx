'use client'

import { Construction, Smile } from 'lucide-react'
import { cn } from '@/lib/utils'

export function WorkInProgress({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center text-muted-foreground py-12", className)}>
      <Construction className="h-12 w-12 mb-4 text-yellow-500" />
      <h2 className="text-xl font-semibold">I'm still building this!</h2>
      <p className="text-sm mt-2 max-w-md">
        This part of the app is a work in progress. I'm laying down the foundations and adding polish — thanks for your patience!
      </p>
      <Smile className="h-6 w-6 mt-4 text-blue-400" />
    </div>
  )
}