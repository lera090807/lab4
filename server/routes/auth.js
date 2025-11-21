import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { validateRegister, validateLogin, validateForgotPassword, validateResetPassword } from '../middleware/validation.js';
import { authenticateToken } from '../middleware/auth.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

const router = express.Router();

//! конфигурация для отправки email (нужно настроить в .env)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

//! здесь форма доя регистрация
router.post('/register', validateRegister, async (req, res) => {
  try {
    const { fullName, email, password, phone, defaultAddress } = req.body;

    //! проверка на существующего пользователя (без учета регистра)
    const proverka = await pool.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );

    if (proverka.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким email уже зарегистрирован' });
    }

    //! тут хеширование пароля
    const hashParol = await bcrypt.hash(password, 10);

    //! получаем ID роли 'user'
    const roleResult = await pool.query('SELECT id FROM roles WHERE name = $1', ['user']);
    if (roleResult.rows.length === 0) {
      return res.status(500).json({ error: 'Роль пользователя не найдена в системе' });
    }
    const userIdRole = roleResult.rows[0].id;

    //! создание пользователя
    const rezultat = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, phone, default_address, role_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, full_name, email, phone, default_address, role_id`,
      [fullName, email, hashParol, phone, defaultAddress, userIdRole]
    );

    const polzovatel = rezultat.rows[0];

    //! получаем название роли
    const roleNameResult = await pool.query('SELECT name FROM roles WHERE id = $1', [polzovatel.role_id]);
    const roleName = roleNameResult.rows[0]?.name || 'user';

    //! генерация токена
    const token = jwt.sign(
      { userId: polzovatel.id, email: polzovatel.email, role: roleName },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: {
        id: polzovatel.id,
        fullName: polzovatel.full_name,
        email: polzovatel.email,
        phone: polzovatel.phone,
        defaultAddress: polzovatel.default_address,
        role: roleName,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! тут идёт авторизация
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    //! поиск пользователя (без учета регистра email) с JOIN роли
    const rezultat = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.password_hash, u.phone, u.default_address, r.name as role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [email]
    );

    if (rezultat.rows.length === 0) {
      console.log(`Попытка входа: пользователь с email ${email} не найден`);
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const polzovatel = rezultat.rows[0];

    //! проверка пароля
    if (!polzovatel.password_hash) {
      console.log(`Попытка входа: у пользователя ${email} нет пароля в БД`);
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const proverkaParol = await bcrypt.compare(password, polzovatel.password_hash);

    if (!proverkaParol) {
      console.log(`Попытка входа: неверный пароль для ${email}`);
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    console.log(`Успешный вход: ${email}`);

    const token = jwt.sign(
      { userId: polzovatel.id, email: polzovatel.email, role: polzovatel.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: polzovatel.id,
        fullName: polzovatel.full_name,
        email: polzovatel.email,
        phone: polzovatel.phone,
        defaultAddress: polzovatel.default_address,
        role: polzovatel.role,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//!  если забыли пароль
router.post('/forgot-password', validateForgotPassword, async (req, res) => {
  try {
    const { fullName, email, newPassword } = req.body;

    //! поиск пользователя по email (без учета регистра)
    const rezultat = await pool.query('SELECT id, full_name, email FROM users WHERE LOWER(email) = LOWER($1)', [email]);

    if (rezultat.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь с таким email не найден' });
    }

    const polzovatel = rezultat.rows[0];

    //! проверка совпадения ФИО
    if (polzovatel.full_name.trim().toLowerCase() !== fullName.trim().toLowerCase()) {
      return res.status(403).json({ error: 'ФИО не совпадает с данными в системе' });
    }

    //! хеширование нового пароля
    const hashParol = await bcrypt.hash(newPassword, 10);

    //! обновление пароля
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [hashParol, polzovatel.id]
    );

    //! проверка, что пароль обновился
    const proverka = await pool.query('SELECT password_hash FROM users WHERE id = $1', [polzovatel.id]);
    const testParol = await bcrypt.compare(newPassword, proverka.rows[0].password_hash);
    
    if (!testParol) {
      console.error('Ошибка: пароль не обновился правильно');
      return res.status(500).json({ error: 'Ошибка при обновлении пароля' });
    }

    console.log(`Пароль успешно изменен для пользователя: ${email}`);
    res.json({ message: 'Пароль успешно изменен' });
  } catch (error) {
    console.error('Ошибка восстановления пароля:', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! тут сброс пароля
router.post('/reset-password', validateResetPassword, async (req, res) => {
  try {
    const { token, password } = req.body;

    //! поиск пользователя по токену
    const rezultat = await pool.query(
      'SELECT id FROM users WHERE reset_token = $1 AND reset_token_expiry > NOW()',
      [token]
    );

    if (rezultat.rows.length === 0) {
      return res.status(400).json({ error: 'Недействительный или истекший токен сброса' });
    }

    const polzovatel = rezultat.rows[0];

    //! хеширование нового пароля
    const hashParol = await bcrypt.hash(password, 10);

    //! обновление пароля и удаление токена
    await pool.query(
      'UPDATE users SET password_hash = $1, reset_token = NULL, reset_token_expiry = NULL WHERE id = $2',
      [hashParol, polzovatel.id]
    );

    res.json({ message: 'Пароль успешно сброшен' });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

    //! получение текущего пользователя
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const rezultat = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.default_address, r.name as role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [req.user.userId]
    );

    if (rezultat.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const polzovatel = rezultat.rows[0];
    res.json({
      id: polzovatel.id,
      fullName: polzovatel.full_name,
      email: polzovatel.email,
      phone: polzovatel.phone,
      defaultAddress: polzovatel.default_address,
      role: polzovatel.role,
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

export default router;

