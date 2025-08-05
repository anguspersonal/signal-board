export interface NavItem {
  name: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

import { Home, Building2, Activity, Settings } from 'lucide-react'

export const navigationItems: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Startups', href: '/startups', icon: Building2 },
  { name: 'Activity Feed', href: '/feed', icon: Activity },
  // { name: 'Network', href: '/network', icon: Users },
  { name: 'Settings', href: '/settings', icon: Settings },
]
