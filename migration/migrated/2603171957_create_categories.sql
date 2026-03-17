-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK(length(name) <= 20)
);

-- Create relation table for StudyRecord and Category
CREATE TABLE IF NOT EXISTS study_record_categories (
    study_record_id INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    PRIMARY KEY (study_record_id, category_id),
    FOREIGN KEY (study_record_id) REFERENCES study_records(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

