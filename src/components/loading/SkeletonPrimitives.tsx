import React from 'react'
import { cn } from '@/lib/utils'

export function Shimmer({ className }: { className?: string }) {
  return <div className={cn('loading-shimmer', className)} />
}

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('relative overflow-hidden rounded-md bg-muted', className)}
      {...props}
    >
      <Shimmer />
    </div>
  )
}
