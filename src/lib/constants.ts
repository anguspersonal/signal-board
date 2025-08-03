import { Search, Play, Pause, XCircle, CheckCircle, Package } from 'lucide-react'

export const fullStartupFields = `
  id,
  name,
  description,
  summary,
  tags,
  logo_url,
  website_url,
  visibility,
  status,
  asks_and_opportunities,
  your_involvement,
  user_id,
  created_at
`

export const STARTUP_STATUSES: Record<string, {
  label: string;
  definition: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
}> = {
  'Discovery': { 
    label: 'Discovery', 
    definition: 'Exploring the idea and market opportunity',
    icon: Search,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50'
  },
  'Active': { 
    label: 'Active', 
    definition: 'Currently working on and pursuing this startup',
    icon: Play,
    color: 'text-green-600',
    bgColor: 'bg-green-50'
  },
  'Back-burner': { 
    label: 'Back-burner', 
    definition: 'Paused temporarily but may resume later',
    icon: Pause,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50'
  },
  'Not Pursuing': { 
    label: 'Not Pursuing', 
    definition: 'Decided not to move forward with this startup',
    icon: XCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-50'
  },
  'Exited': { 
    label: 'Exited', 
    definition: 'Successfully sold, acquired, or IPO\'d',
    icon: CheckCircle,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50'
  },
  'Archived': { 
    label: 'Archived', 
    definition: 'Completed or closed down the startup',
    icon: Package,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50'
  }
};
