
BEGIN;

ALTER TABLE assessments
ADD COLUMN IF NOT EXISTS level VARCHAR(20)
CHECK (level IN ('beginner', 'intermediate', 'advanced'));

UPDATE assessments
SET level = CASE
    WHEN score < 40 THEN 'beginner'
    WHEN score < 70 THEN 'intermediate'
    ELSE 'advanced'
END
WHERE level IS NULL;

ALTER TABLE assessments
ALTER COLUMN level SET NOT NULL;

CREATE TABLE IF NOT EXISTS assessment_answers (
    assessment_id INTEGER NOT NULL
        REFERENCES assessments(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL,
    option_id INTEGER NOT NULL,
    PRIMARY KEY (assessment_id, question_id)
);

ALTER TABLE lessons
ADD COLUMN IF NOT EXISTS published BOOLEAN NOT NULL DEFAULT FALSE;

INSERT INTO lessons (title, description, content, difficulty, published)
SELECT v.title, v.description, v.content, v.difficulty, TRUE
FROM (VALUES
    (
        'Smartphone Basics',
        'Learn basic smartphone features.',
        'Open Settings and explore Wi-Fi and display options.',
        'beginner'
    ),
    (
        'Internet Essentials',
        'Learn how to browse the internet safely.',
        'Open a browser and search for information.',
        'beginner'
    ),
    (
        'Digital Communication',
        'Learn how to communicate online.',
        'Practice sending a message and starting a video call.',
        'intermediate'
    ),
    (
        'Online Services',
        'Learn how to use online public services.',
        'Practice navigating a simulated public service portal.',
        'intermediate'
    ),
    (
        'Digital Safety',
        'Learn to recognize suspicious links.',
        'Check the sender and website address before opening links.',
        'advanced'
    ),
    (
        'Advanced Digital Skills',
        'Practice managing digital information securely.',
        'Review application permissions and privacy settings.',
        'advanced'
    )
) AS v(title, description, content, difficulty)
WHERE NOT EXISTS (
    SELECT 1 FROM lessons l
    WHERE l.title = v.title AND l.difficulty = v.difficulty
);

COMMIT;
