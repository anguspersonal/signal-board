import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getRatingColor(rating: number) {
  if (rating >= 4) return 'text-green-600'
  if (rating >= 3) return 'text-yellow-600'
  return 'text-red-600'
}

export function formatRating(rating?: number) {
  if (rating === undefined) {
    console.error('Rating is undefined - this should not happen')
    return ''
  }
  if (rating === null) {
    return ''
  }
  if (rating === 0) {
    return 'Unrated'
  }
  return rating.toFixed(1)
}

export function getMockUser() {
  return { id: '1' }
}

export function toCamelCase(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
}

export function capitalizeFirstLetter(str: string): string {
  if (!str) return str
  return str.charAt(0).toUpperCase() + str.slice(1)
} 