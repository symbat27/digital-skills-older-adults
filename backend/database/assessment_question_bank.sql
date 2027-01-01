BEGIN;

ALTER TABLE assessments
ADD COLUMN IF NOT EXISTS assessment_version SMALLINT
NOT NULL DEFAULT 1
CHECK (assessment_version IN (1, 2));

CREATE TABLE IF NOT EXISTS assessment_questions (
    id INTEGER PRIMARY KEY,
    category VARCHAR(64) NOT NULL CHECK (
        category IN (
            'smartphone-basics',
            'internet-essentials',
            'digital-communication',
            'online-services',
            'digital-safety'
        )
    ),
    question TEXT NOT NULL CHECK (BTRIM(question) <> ''),
    introduced_in SMALLINT NOT NULL
        CHECK (introduced_in IN (1, 2))
);

CREATE TABLE IF NOT EXISTS assessment_question_options (
    question_id INTEGER NOT NULL
        REFERENCES assessment_questions(id) ON DELETE RESTRICT,
    id INTEGER NOT NULL CHECK (id > 0),
    text TEXT NOT NULL CHECK (BTRIM(text) <> ''),
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (question_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS
assessment_one_correct_option
ON assessment_question_options(question_id)
WHERE is_correct = TRUE;

CREATE TEMP TABLE seed_questions (
    id INTEGER PRIMARY KEY,
    category VARCHAR(64),
    question TEXT,
    introduced_in SMALLINT,
    option1 TEXT,
    option2 TEXT,
    option3 TEXT,
    correct_id INTEGER
) ON COMMIT DROP;

INSERT INTO seed_questions VALUES

-- Original assessment questions

(1, 'smartphone-basics',
'How do you connect your smartphone to Wi-Fi?',
1,
'Through network settings',
'Through the camera',
'I don''t know', 1),

(2, 'digital-safety',
'What makes a password secure?',
1,
'Using your name',
'Using a long and unique password',
'I don''t know', 2),

(3, 'internet-essentials',
'How can you find information on the internet?',
1,
'Using a calculator',
'I don''t know',
'Using a search engine', 3),

(4, 'digital-safety',
'What should you do with a suspicious message?',
1,
'Check the sender and avoid unknown links',
'Open every link immediately',
'I don''t know', 1),

(5, 'digital-communication',
'How can you make an online video call?',
1,
'Using the clock application',
'Using a communication application',
'I don''t know', 2),

-- Smartphone Basics

(6, 'smartphone-basics',
'Where can you increase the text size on your smartphone?',
2,
'In the camera application',
'In Display or Accessibility settings',
'I don''t know', 2),

(7, 'smartphone-basics',
'Where should you download new smartphone applications?',
2,
'From the official application store',
'From an unknown message link',
'I don''t know', 1),

-- Internet Essentials

(8, 'internet-essentials',
'How can you return to the previous web page?',
2,
'By turning off the phone',
'I don''t know',
'By using the Back button', 3),

(9, 'internet-essentials',
'How can you check whether online information is reliable?',
2,
'Believe the first result immediately',
'Compare information from trustworthy sources',
'I don''t know', 2),

-- Digital Communication

(10, 'digital-communication',
'What should you check before sending a personal message?',
2,
'The recipient and message content',
'Only the battery level',
'I don''t know', 1),

(11, 'digital-communication',
'What does the microphone button usually control during a video call?',
2,
'Screen brightness',
'I don''t know',
'Whether other participants can hear you', 3),

-- Online Services

(12, 'online-services',
'Where should you access an official public service?',
2,
'Through an unknown advertisement',
'Through the official website or application',
'I don''t know', 2),

(13, 'online-services',
'What should you do before submitting an online application?',
2,
'Review the information you entered',
'Confirm without reading',
'I don''t know', 1),

(14, 'online-services',
'What information should you use in an educational service simulator?',
2,
'Real banking passwords',
'I don''t know',
'Fictional practice information', 3),

-- Digital Safety

(15, 'digital-safety',
'What should you do if an unexpected caller asks for a verification code?',
2,
'Share the code immediately',
'Do not share it and contact the organisation through official channels',
'I don''t know', 2);

INSERT INTO assessment_questions
    (id, category, question, introduced_in)
SELECT id, category, question, introduced_in
FROM seed_questions
ON CONFLICT (id) DO NOTHING;

INSERT INTO assessment_question_options
    (question_id, id, text, is_correct)
SELECT
    q.id,
    o.option_id,
    o.option_text,
    o.option_id = q.correct_id
FROM seed_questions q
CROSS JOIN LATERAL (
    VALUES
        (1, q.option1),
        (2, q.option2),
        (3, q.option3)
) AS o(option_id, option_text)
ON CONFLICT (question_id, id) DO NOTHING;

-- Verify that every seeded question has three
-- answer options and exactly one correct option.

DO $$
BEGIN
    IF EXISTS (
        SELECT q.id
        FROM seed_questions q
        LEFT JOIN assessment_question_options o
            ON q.id = o.question_id
        GROUP BY q.id
        HAVING COUNT(o.id) <> 3
        OR COUNT(o.id) FILTER (WHERE o.is_correct) <> 1
    ) THEN
        RAISE EXCEPTION 'Invalid assessment question options';
    END IF;
END $$;

COMMIT;
