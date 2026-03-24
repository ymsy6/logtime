/**
 * Database schema type definitions.
 * These should be kept in sync with the SQL migrations manually.
 */

export interface Category {
  id: number;
  name: string;
  hue: number;
}

export interface StudyRecord {
  id: number;
  started_at: string; // ISO 8601 string
  ended_at: string | null; // ISO 8601 string or null if ongoing
}

export interface CategoryInRecord {
  id: number;
  name: string;
  hue: number;
}

/**
 * The format returned by the /api/records endpoint, 
 * which includes joined category objects.
 */
export interface StudyRecordWithCategories extends StudyRecord {
  categories: CategoryInRecord[]; // Array of category objects
}

// Request/Response types for API
export interface StartRecordRequest {
  categoryIds: number[];
}

export interface CreateCategoryRequest {
  name: string;
  hue?: number;
}

export interface UpdateCategoryRequest {
  name?: string;
  hue?: number;
}

export interface StatsRecord {
  date: string;
  dayName: string;
  totalMinutes: number;
  categories: {
    id: number;
    name: string;
    hue: number;
    minutes: number;
  }[];
}

export interface StatsResponse {
  summary: {
    streakDays: number;
    todayMinutes: number;
  };
  weekly: StatsRecord[];
}
