BEGIN;

ALTER TABLE lessons
ADD COLUMN IF NOT EXISTS category VARCHAR(64);

UPDATE lessons
SET category = CASE title
    WHEN 'Smartphone Basics' THEN 'smartphone-basics'
    WHEN 'Internet Essentials' THEN 'internet-essentials'
    WHEN 'Digital Communication' THEN 'digital-communication'
    WHEN 'Online Services' THEN 'online-services'
    WHEN 'Digital Safety' THEN 'digital-safety'
    WHEN 'Advanced Digital Skills' THEN 'advanced-digital-skills'
    ELSE 'general'
END
WHERE category IS NULL;

ALTER TABLE lessons
ALTER COLUMN category SET DEFAULT 'general';

ALTER TABLE lessons
ALTER COLUMN category SET NOT NULL;

COMMIT;