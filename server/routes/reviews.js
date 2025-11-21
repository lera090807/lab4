import express from 'express';//!отзывы
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateReview } from '../middleware/validation.js';

const router = express.Router();
router.get('/product/:productId', async (req, res) => {
  try {
    const productId = req.params.productId;
    const result = await pool.query(
      `SELECT 
        r.id,
        r.rating,
        r.comment,
        r.created_at,
        r.updated_at,
        u.full_name,
        u.id as user_id
      FROM reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.product_id = $1
      ORDER BY r.created_at DESC`,
      [productId]
    );
    res.json(result.rows.map(row => ({
      id: row.id,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      userName: row.full_name,
      userId: row.user_id,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});
//! добавить или изменить отзыв (требует авторизации, но не для администраторов)
router.post('/product/:productId', authenticateToken, validateReview, async (req, res) => {
  try {
    const userId = req.user.userId;
    const userRole = req.user.role;
    const productId = req.params.productId;
    const { rating, comment } = req.body;
    //! проверка на то, что  администратор не может оставлять отзывы
    if (userRole === 'admin') {
      return res.status(403).json({ error: 'Администратор не может оставлять отзывы' });
    }
    //! если есть отзыв, то 
    const existing = await pool.query(
      'SELECT id FROM reviews WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );

    if (existing.rows.length > 0) {
      //! обновляем существующий
      await pool.query(
        'UPDATE reviews SET rating = $1, comment = $2, updated_at = NOW() WHERE id = $3',
        [rating, comment, existing.rows[0].id]
      );
      res.json({ message: 'Отзыв обновлен' });
    } else {
      //! и затем  создаем новый
      await pool.query(
        'INSERT INTO reviews (user_id, product_id, rating, comment) VALUES ($1, $2, $3, $4)',
        [userId, productId, rating, comment]
      );
      res.json({ message: 'Отзыв добавлен' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});
//! удалить отзыв (только администратор может удалять отзывы)
router.delete('/:reviewId', authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;
    const reviewId = req.params.reviewId;

    //!тТолько администратор может удалять отзывы
    if (userRole !== 'admin') {
      return res.status(403).json({ error: 'Только администратор может удалять отзывы' });
    }
    //! проверяем существование отзыва
    const proverka = await pool.query('SELECT id FROM reviews WHERE id = $1', [reviewId]);

    if (proverka.rows.length === 0) {
      return res.status(404).json({ error: 'Отзыв не найден' });
    }

    await pool.query('DELETE FROM reviews WHERE id = $1', [reviewId]);
    res.json({ message: 'Отзыв удален' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});
export default router;

