
const questions = [
    {
        id: 1,
        question: 'How do you connect your smartphone to Wi-Fi?',
        options: [
            { id: 1, text: 'Through network settings' },
            { id: 2, text: 'Through the camera' },
            { id: 3, text: "I don't know" }
        ],
        correctOptionId: 1
    },
    {
        id: 2,
        question: 'What makes a password secure?',
        options: [
            { id: 1, text: 'Using your name' },
            { id: 2, text: 'Using a long and unique password' },
            { id: 3, text: "I don't know" }
        ],
        correctOptionId: 2
    },
    {
        id: 3,
        question: 'How can you find information on the internet?',
        options: [
            { id: 1, text: 'Using a calculator' },
            { id: 2, text: "I don't know" },
            { id: 3, text: 'Using a search engine' }
        ],
        correctOptionId: 3
    },
    {
        id: 4,
        question: 'What should you do with a suspicious message?',
        options: [
            { id: 1, text: 'Check the sender and avoid unknown links' },
            { id: 2, text: 'Open every link immediately' },
            { id: 3, text: "I don't know" }
        ],
        correctOptionId: 1
    },
    {
        id: 5,
        question: 'How can you make an online video call?',
        options: [
            { id: 1, text: 'Using the clock application' },
            { id: 2, text: 'Using a communication application' },
            { id: 3, text: "I don't know" }
        ],
        correctOptionId: 2
    }
];

function getQuestions() {
    return questions.map(({ id, question, options }) => ({
        id,
        question,
        options
    }));
}

function validateAnswers(answers) {
    if (!Array.isArray(answers) || answers.length !== questions.length) {
        return false;
    }

    const seen = new Set();

    for (const answer of answers) {
        if (!answer || typeof answer !== 'object') {
            return false;
        }

        const question = questions.find(
            q => q.id === answer.questionId
        );

        if (
            !question ||
            seen.has(answer.questionId) ||
            !question.options.some(o => o.id === answer.optionId)
        ) {
            return false;
        }

        seen.add(answer.questionId);
    }

    return seen.size === questions.length;
}

function calculateResult(answers) {
    if (!validateAnswers(answers)) {
        throw new Error('Invalid assessment answers');
    }

    const correctCount = answers.filter(answer => {
        const question = questions.find(
            q => q.id === answer.questionId
        );

        return question.correctOptionId === answer.optionId;
    }).length;

    const score = Math.round(
        correctCount / questions.length * 100
    );

    let level;

    if (correctCount <= 1) {
        level = 'beginner';
    } else if (correctCount <= 3) {
        level = 'intermediate';
    } else {
        level = 'advanced';
    }

    return { score, level };
}

module.exports = {
    getQuestions,
    validateAnswers,
    calculateResult
};