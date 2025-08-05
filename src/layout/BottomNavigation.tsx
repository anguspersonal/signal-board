'use client'

import { memo } from 'react'
import { useRouter, usePathname } from 'next/navigation'

import { NavItem, navigationItems } from '@/lib/navigation'
import { cn } from '@/lib/utils'

export const BottomNavigation = memo(function BottomNavigation({ 
  className 
}: { 
  className?: string 
}) {
  const router = useRouter()
  const pathname = usePathname()

  const handleClick = (href: string) => {
    router.push(href)
  }

  return (
    <nav
      role="navigation"
      aria-label="Bottom navigation"
      className={cn(
        'md:hidden fixed bottom-0 left-0 right-0 w-full border-t bg-white/95 backdrop-blur-sm z-50',
        'shadow-lg shadow-black/5',
        className
      )}
    >
      <div className="flex justify-between items-center px-4 py-3">
        {navigationItems.map((item: NavItem) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <button
              key={item.name}
              onClick={() => handleClick(item.href)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 px-2 py-2',
                'text-sm font-medium text-muted-foreground',
                'transition-all duration-200 ease-in-out',
                'hover:text-foreground hover:bg-muted/50',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
                'rounded-lg flex-1 max-w-[80px]',
                isActive && [
                  'text-blue-600 bg-blue-50/50',
                  'hover:text-blue-700 hover:bg-blue-100/50'
                ]
              )}
              aria-label={item.name}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className={cn(
                'relative flex items-center justify-center',
                'transition-transform duration-200',
                isActive && 'scale-110'
              )}>
                <Icon className={cn(
                  'h-5 w-5',
                  'transition-colors duration-200'
                )} />
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-blue-600 rounded-full" />
                )}
              </div>
              <span className={cn(
                'text-xs leading-none text-center',
                'transition-colors duration-200'
              )}>
                {item.name}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
})
