BEGIN;

CREATE TABLE IF NOT EXISTS lesson_steps (
    id SERIAL PRIMARY KEY,

    lesson_id INTEGER NOT NULL
        REFERENCES lessons(id) ON DELETE CASCADE,

    step_number INTEGER NOT NULL
        CHECK (step_number > 0),

    title VARCHAR(255) NOT NULL
        CHECK (BTRIM(title) <> ''),

    instruction TEXT NOT NULL
        CHECK (BTRIM(instruction) <> ''),

    UNIQUE (lesson_id, step_number)
);

COMMIT;