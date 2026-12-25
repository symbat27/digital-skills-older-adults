
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

function createToken(userId) {
    return jwt.sign(
        { sub: String(userId) },
        process.env.JWT_SECRET,
        { expiresIn: '1h', algorithm: 'HS256' }
    );
}

function publicUser(user) {
    return {
        id: user.id,
        fullName: user.full_name,
        email: user.email
    };
}

function validEmail(email) {
    return typeof email === 'string' &&
        email.length <= 255 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res) {
    let { fullName, email, password } = req.body || {};

    if (
        typeof fullName !== 'string' ||
        !fullName.trim() ||
        fullName.trim().length > 150 ||
        !validEmail(email) ||
        typeof password !== 'string' ||
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            message: 'Invalid registration data'
        });
    }

    fullName = fullName.trim();
    email = email.trim().toLowerCase();

    try {
        const passwordHash = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users (full_name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, full_name, email`,
            [fullName, email, passwordHash]
        );

        const user = result.rows[0];

        return res.status(201).json({
            message: 'Registration successful',
            token: createToken(user.id),
            user: publicUser(user)
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
}

async function login(req, res) {
    let { email, password } = req.body || {};

    if (
        !validEmail(email) ||
        typeof password !== 'string' ||
        !password ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            message: 'Invalid login data'
        });
    }

    email = email.trim().toLowerCase();

    try {
        const result = await pool.query(
            `SELECT id, full_name, email, password_hash
             FROM users WHERE email = $1`,
            [email]
        );

        const user = result.rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        return res.status(200).json({
            message: 'Login successful',
            token: createToken(user.id),
            user: publicUser(user)
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Internal server error'
        });
    }
}

module.exports = { register, login };