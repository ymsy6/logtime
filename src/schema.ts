/**
 * Database schema type definitions.
 * These should be kept in sync with the SQL migrations manually.
 */

export interface Category {
  id: number;
  name: string;
}

export interface StudyRecord {
  id: number;
  started_at: string; // ISO 8601 string
  ended_at: string | null; // ISO 8601 string or null if ongoing
}

/**
 * The format returned by the /api/records endpoint, 
 * which includes joined category names.
 */
export interface StudyRecordWithCategories extends StudyRecord {
  categories: string[]; // Array of category names
}

// Request/Response types for API
export interface StartRecordRequest {
  categoryIds: number[];
}

export interface CreateCategoryRequest {
  name: string;
}
