import { BottomNavigation } from '@/layout/BottomNavigation'

interface AppLayoutProps {
  navigation: React.ReactNode
  sideNavigation: React.ReactNode
}

export function AppLayout({ children, navigation, sideNavigation }: AppLayoutProps & { children?: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navigation */}
      {navigation}

      <div className="flex flex-1">
        {/* Side Navigation (desktop) */}
        <div className="hidden md:flex">
          {sideNavigation}
        </div>

        {/* Main Content Area */}
        <main className="flex-1 p-6 pb-20 md:pb-6"> {/* extra bottom padding for mobile nav */}
          {children}
        </main>
      </div>

      {/* Bottom Navigation (mobile) */}
      <BottomNavigation className="md:hidden" />
    </div>
  )
}
