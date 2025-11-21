import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateToken);

//! получить данные пользователя
router.get('/profile', async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT id, full_name, email, phone, default_address FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      defaultAddress: user.default_address,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! обновить данные пользователя
router.put('/profile', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { fullName, email, phone, defaultAddress } = req.body;

    if (!fullName || !email || !phone || !defaultAddress) {
      return res.status(400).json({ error: 'Все поля обязательны' });
    }

    const dlinnaFio = fullName.trim().length;
    if (dlinnaFio < 2) {
      return res.status(400).json({ error: 'ФИО должно содержать минимум 2 символа' });
    }
    if (dlinnaFio > 100) {
      return res.status(400).json({ error: 'ФИО не должно превышать 100 символов' });
    }

    //! оПроверка email если меняется
    if (email) {
      const emailCheck = await pool.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [email, userId]
      );
      if (emailCheck.rows.length > 0) {
        return res.status(400).json({ error: 'Email уже используется' });
      }
    }

    await pool.query(
      `UPDATE users 
       SET full_name = $1, email = $2, phone = $3, default_address = $4 
       WHERE id = $5`,
      [fullName, email, phone, defaultAddress, userId]
    );

    res.json({ message: 'Данные обновлены' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! изменить пароль
router.put('/password', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Требуется текущий и новый пароль' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Пароль должен быть не менее 6 символов' });
    }

    //! получаем текущий пароль
    const userResult = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const isValid = await bcrypt.compare(currentPassword, userResult.rows[0].password_hash);

    if (!isValid) {
      return res.status(401).json({ error: 'Неверный текущий пароль' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      hashedPassword,
      userId,
    ]);

    res.json({ message: 'Пароль изменен' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

