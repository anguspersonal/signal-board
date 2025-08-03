import { FilterValues, SortConfig, SortOption } from "@/components/startup-list/StartupListControls";

/**
 * Encodes filter values into URL-safe query parameters
 */
export function encodeFilters(filters: FilterValues): Record<string, string> {
  const params: Record<string, string> = {};

  // Status filter - use comma-separated values, 'null' for null status
  if (filters.status.length > 0) {
    const statusValues = filters.status.map(s => s === null ? 'null' : s);
    params.status = statusValues.join(',');
  }

  // Tags filter - comma-separated values
  if (filters.tags.length > 0) {
    params.tags = filters.tags.join(',');
  }

  // Rating filter - only include if not default (0-5)
  if (filters.rating.min > 0) {
    params.minRating = filters.rating.min.toString();
  }
  if (filters.rating.max < 5) {
    params.maxRating = filters.rating.max.toString();
  }

  return params;
}

/**
 * Decodes URL search parameters into FilterValues
 */
export function decodeFilters(params: URLSearchParams): Partial<FilterValues> {
  const filters: Partial<FilterValues> = {};

  // Parse status filter
  const statusParam = params.get('status');
  if (statusParam) {
    const statusValues = statusParam.split(',').map(s => s === 'null' ? null : s);
    filters.status = statusValues;
  }

  // Parse tags filter
  const tagsParam = params.get('tags');
  if (tagsParam) {
    filters.tags = tagsParam.split(',').filter(Boolean);
  }

  // Parse rating filter
  const minRatingParam = params.get('minRating');
  const maxRatingParam = params.get('maxRating');
  if (minRatingParam || maxRatingParam) {
    filters.rating = {
      min: minRatingParam ? parseInt(minRatingParam, 10) : 0,
      max: maxRatingParam ? parseInt(maxRatingParam, 10) : 5,
    };
  }

  return filters;
}

/**
 * Encodes sort configuration into URL-safe string
 * Format: "key1.direction1,key2.direction2"
 * Example: "name.asc,avg_rating.desc"
 */
export function encodeSort(sort: SortConfig[]): string {
  return sort.map(s => `${s.key}.${s.direction}`).join(',');
}

/**
 * Decodes sort parameter string into SortConfig array
 */
export function decodeSort(param: string): SortConfig[] {
  if (!param) return [];
  
  return param.split(',')
    .map(sortStr => {
      const [key, direction] = sortStr.split('.');
      if (!key || !direction || (direction !== 'asc' && direction !== 'desc')) {
        return null;
      }
      // Validate key is a valid sort option
      const validKeys = ['created_at', 'name', 'avg_rating', 'status_number'];
      if (!validKeys.includes(key)) {
        return null;
      }
      return { key: key as SortOption, direction: direction as 'asc' | 'desc' };
    })
    .filter((sort): sort is SortConfig => sort !== null);
}

/**
 * Gets search term from URL parameters
 */
export function getSearchTerm(params: URLSearchParams): string {
  return params.get('search') || '';
}

/**
 * Creates a complete query string from current state
 */
export function createQueryString(
  filters: FilterValues,
  sort: SortConfig[],
  searchTerm: string
): string {
  const params = new URLSearchParams();
  
  // Add search term
  if (searchTerm.trim()) {
    params.set('search', searchTerm.trim());
  }

  // Add filters
  const encodedFilters = encodeFilters(filters);
  Object.entries(encodedFilters).forEach(([key, value]) => {
    params.set(key, value);
  });

  // Add sort
  if (sort.length > 0) {
    params.set('sort', encodeSort(sort));
  }

  return params.toString();
}

/**
 * Validates and sanitizes filter values to prevent invalid states
 */
export function sanitizeFilters(filters: Partial<FilterValues>): FilterValues {
  return {
    status: Array.isArray(filters.status) ? filters.status : [],
    tags: Array.isArray(filters.tags) ? filters.tags : [],
    rating: filters.rating && 
             typeof filters.rating.min === 'number' && 
             typeof filters.rating.max === 'number' &&
             filters.rating.min >= 0 && 
             filters.rating.max <= 5 &&
             filters.rating.min <= filters.rating.max
      ? filters.rating 
      : { min: 0, max: 5 },
  };
}