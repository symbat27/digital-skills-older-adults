BEGIN;

CREATE TEMP TABLE seed_lessons (
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(64) NOT NULL,
    difficulty VARCHAR(20) NOT NULL,
    PRIMARY KEY (title, category)
) ON COMMIT DROP;

INSERT INTO seed_lessons VALUES
(
    'Smartphone Basics',
    'Learn basic smartphone settings.',
    'Learn how to connect to Wi-Fi and adjust smartphone settings for easier reading.',
    'smartphone-basics',
    'beginner'
),
(
    'Internet Essentials',
    'Learn how to browse the internet safely.',
    'Practice searching for useful information and checking whether websites are trustworthy.',
    'internet-essentials',
    'beginner'
),
(
    'Digital Communication',
    'Learn how to send messages and make video calls.',
    'Practice communicating with family and friends using messaging applications.',
    'digital-communication',
    'intermediate'
),
(
    'Online Services',
    'Learn how to navigate online public services.',
    'Practice using a simulated public service portal with fictional information.',
    'online-services',
    'intermediate'
),
(
    'Digital Safety',
    'Learn how to recognise online scams.',
    'Identify suspicious messages, avoid unsafe links and protect personal information.',
    'digital-safety',
    'advanced'
),
(
    'Advanced Digital Skills',
    'Learn how to manage digital privacy.',
    'Review application permissions, software updates and account security.',
    'advanced-digital-skills',
    'advanced'
);

LOCK TABLE lessons IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE lesson_steps IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (
        SELECT l.title, l.category
        FROM lessons l
        JOIN seed_lessons s
          ON l.title = s.title
         AND l.category = s.category
        GROUP BY l.title, l.category
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate lesson records found';
    END IF;
END $$;

UPDATE lessons l
SET description = s.description,
    content = s.content,
    difficulty = s.difficulty,
    published = TRUE
FROM seed_lessons s
WHERE l.title = s.title
AND l.category = s.category;

INSERT INTO lessons
(title, description, content, category, difficulty, published)
SELECT title, description, content, category, difficulty, TRUE
FROM seed_lessons s
WHERE NOT EXISTS (
    SELECT 1 FROM lessons l
    WHERE l.title = s.title
    AND l.category = s.category
);

CREATE TEMP TABLE seed_steps (
    lesson_title VARCHAR(255),
    category VARCHAR(64),
    step_number INTEGER,
    title VARCHAR(255),
    instruction TEXT,
    PRIMARY KEY (lesson_title, category, step_number)
) ON COMMIT DROP;

INSERT INTO seed_steps VALUES

-- Smartphone Basics

('Smartphone Basics', 'smartphone-basics', 1,
'Open Settings',
'Find the gear icon on your smartphone and tap it to open Settings.'),

('Smartphone Basics', 'smartphone-basics', 2,
'Find Wi-Fi',
'Look for Wi-Fi, Internet or Network settings and open the appropriate section.'),

('Smartphone Basics', 'smartphone-basics', 3,
'Connect to Wi-Fi',
'Turn on Wi-Fi and select a trusted network, such as your home network. Enter its password if required.'),

('Smartphone Basics', 'smartphone-basics', 4,
'Adjust Text Size',
'Return to Settings and find Display or Accessibility. Increase the text size until it is comfortable to read.'),

('Smartphone Basics', 'smartphone-basics', 5,
'Check Your Settings',
'Confirm that Wi-Fi is connected and the text is easy to read.'),

-- Internet Essentials

('Internet Essentials', 'internet-essentials', 1,
'Open a Browser',
'Find and open your browser application, such as Chrome, Safari or Edge.'),

('Internet Essentials', 'internet-essentials', 2,
'Search for Information',
'Tap the search bar and type a simple phrase, such as how to grow indoor plants.'),

('Internet Essentials', 'internet-essentials', 3,
'Review Search Results',
'Read the titles and descriptions. Avoid suspicious advertisements and misleading links.'),

('Internet Essentials', 'internet-essentials', 4,
'Check the Website',
'Check the website address and organisation name. A secure connection alone does not guarantee that a website is trustworthy.'),

('Internet Essentials', 'internet-essentials', 5,
'Return to Results',
'Use the Back button or gesture to return to your search results.'),

-- Digital Communication

('Digital Communication', 'digital-communication', 1,
'Open a Messaging Application',
'Open a messaging application that you already use.'),

('Digital Communication', 'digital-communication', 2,
'Choose a Contact',
'Select a trusted family member or friend from your contact list.'),

('Digital Communication', 'digital-communication', 3,
'Write a Message',
'Tap the message field, write a short greeting and read it before sending.'),

('Digital Communication', 'digital-communication', 4,
'Send the Message',
'Tap Send once and check that your message appears in the conversation.'),

('Digital Communication', 'digital-communication', 5,
'Practice a Video Call',
'With the agreement of your contact, start a video call. Tap End Call when you finish.'),

-- Online Services

('Online Services', 'online-services', 1,
'Understand Online Services',
'Online public service portals provide information and allow people to request services remotely.'),

('Online Services', 'online-services', 2,
'Find a Service',
'In a simulated portal, open the service catalogue and select a sample service.'),

('Online Services', 'online-services', 3,
'Read the Requirements',
'Review the service description and required information before continuing.'),

('Online Services', 'online-services', 4,
'Complete a Practice Form',
'Use fictional information. Never enter real identification numbers, banking details or passwords in the simulation.'),

('Online Services', 'online-services', 5,
'Review the Application',
'Check your sample information before confirming. This exercise does not submit a real government application.'),

-- Digital Safety

('Digital Safety', 'digital-safety', 1,
'Recognise Suspicious Messages',
'Be careful with unexpected messages that promise prizes, request money or create urgency.'),

('Digital Safety', 'digital-safety', 2,
'Check the Sender',
'Review the sender name and address. A familiar logo does not guarantee authenticity.'),

('Digital Safety', 'digital-safety', 3,
'Avoid Suspicious Links',
'Do not open unexpected links or attachments. Visit the official website directly.'),

('Digital Safety', 'digital-safety', 4,
'Protect Personal Information',
'Never share passwords, banking details or verification codes with unexpected callers or senders.'),

('Digital Safety', 'digital-safety', 5,
'Respond Safely',
'Ignore or report suspicious messages. Contact a trusted person or the organisation through official channels if needed.'),

-- Advanced Digital Skills

('Advanced Digital Skills', 'advanced-digital-skills', 1,
'Open Privacy Settings',
'Open smartphone Settings and find the Privacy or Security section.'),

('Advanced Digital Skills', 'advanced-digital-skills', 2,
'Review Permissions',
'Check which applications can access your camera, microphone, location and contacts.'),

('Advanced Digital Skills', 'advanced-digital-skills', 3,
'Limit Unnecessary Permissions',
'Remove permissions that applications do not need. Keep permissions required for features you use.'),

('Advanced Digital Skills', 'advanced-digital-skills', 4,
'Check Software Updates',
'Check for available updates using official settings or the official application store.'),

('Advanced Digital Skills', 'advanced-digital-skills', 5,
'Protect Your Accounts',
'Use unique passwords and enable two-factor authentication where available.');

INSERT INTO lesson_steps
(lesson_id, step_number, title, instruction)
SELECT l.id, s.step_number, s.title, s.instruction
FROM seed_steps s
JOIN lessons l
ON l.title = s.lesson_title
AND l.category = s.category
ON CONFLICT (lesson_id, step_number)
DO UPDATE SET
title = EXCLUDED.title,
instruction = EXCLUDED.instruction;

COMMIT;
