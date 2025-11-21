import express from 'express';
import pool from '../db.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

//! проверить промокод (доступно всем), то есть наличие, создал ли админ
router.post('/check', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code || !code.trim()) {
      return res.status(400).json({ error: 'Введите промокод' });
    }

    //! ищем промокод в базе
    const rezultat = await pool.query(
      'SELECT id, code, discount_percent, user_id, expiry_date FROM coupons WHERE code = $1',
      [code.trim().toUpperCase()]
    );

    if (rezultat.rows.length === 0) {
      return res.status(404).json({ error: 'Промокод не найден' });
    }

    const kupon = rezultat.rows[0];

    //! проверяем срок действия
    const seichas = new Date();
    const srokDeistvia = new Date(kupon.expiry_date);
    if (srokDeistvia < seichas) {
      return res.status(400).json({ error: 'Промокод истек' });
    }

    //! если промокод привязан к конкретному пользователю, проверяем авторизацию
    if (kupon.user_id) {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];
      
      if (!token) {
        return res.status(401).json({ error: 'Для использования этого промокода необходимо войти в аккаунт' });
      }
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        
        if (decoded.userId !== kupon.user_id) {
          return res.status(403).json({ error: 'Этот промокод предназначен для другого пользователя' });
        }
      } catch (tokenErr) {
        return res.status(401).json({ error: 'Неверный токен' });
      }
    }

    res.json({
      valid: true,
      discount: kupon.discount_percent,
      code: kupon.code,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

