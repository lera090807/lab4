import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

//! все маршруты требуют авторизации, нельзя сделать заказ, если не вошёл
router.use(authenticateToken);

//! получение корзины пользователя с товарами (JOIN)
router.get('/', async (req, res) => {
  try {
    const userId = req.user.userId;

    const rezultat = await pool.query(
      `SELECT 
        ci.id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.description,
        p.price,
        p.image_url,
        c.name as category_name
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      WHERE ci.user_id = $1
      ORDER BY ci.created_at DESC`,
      [userId]
    );

    const tovary = rezultat.rows.map(stroka => ({
      id: stroka.id,
      productId: stroka.product_id,
      quantity: stroka.quantity,
      product: {
        id: stroka.product_id,
        name: stroka.name,
        description: stroka.description,
        price: parseFloat(stroka.price),
        imageUrl: stroka.image_url,
        categoryName: stroka.category_name,
      },
    }));

    //! тут подсчет общей суммы
    const itogo = tovary.reduce((summa, tovar) => summa + tovar.product.price * tovar.quantity, 0);

    res.json({
      items: tovary,
      total: parseFloat(itogo.toFixed(2)),
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! затем добавление товара в корзину
router.post('/add', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
      return res.status(400).json({ error: 'Необходимо указать ID товара' });
    }

    //! проверка существования товара
    const proverkaTovara = await pool.query('SELECT id FROM products WHERE id = $1', [productId]);
    if (proverkaTovara.rows.length === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    //! проверка существования товара в корзине
    const estVKorzine = await pool.query(
      'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );

    if (estVKorzine.rows.length > 0) {
      const novoeKolichestvo = estVKorzine.rows[0].quantity + quantity;
      if (novoeKolichestvo > 30) {
        return res.status(400).json({ error: 'Максимальное количество товара в корзине - 30 штук' });
      }
      await pool.query(
        'UPDATE cart_items SET quantity = $1 WHERE id = $2',
        [novoeKolichestvo, estVKorzine.rows[0].id]
      );
    } else {
      //! добавление нового товара
      if (quantity > 30) {
        return res.status(400).json({ error: 'Максимальное количество товара в корзине - 30 штук' });
      }
      await pool.query(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES ($1, $2, $3)',
        [userId, productId, quantity]
      );
    }

    res.json({ message: 'Товар добавлен в корзину' });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! обновление количества товара в корзине
router.put('/:itemId', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ error: 'Необходимо указать корректное количество' });
    }

    if (quantity > 30) {
      return res.status(400).json({ error: 'Максимальное количество товара в корзине - 30 штук' });
    }

    //! проверка принадлежности товара пользователю
    const proverka = await pool.query(
      'SELECT id FROM cart_items WHERE id = $1 AND user_id = $2',
      [itemId, userId]
    );

    if (proverka.rows.length === 0) {
      return res.status(404).json({ error: 'Товар в корзине не найден' });
    }

    await pool.query(
      'UPDATE cart_items SET quantity = $1 WHERE id = $2',
      [quantity, itemId]
    );

    res.json({ message: 'Товар в корзине обновлен' });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! удаление товара из корзины
router.delete('/:itemId', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { itemId } = req.params;

    // проверка принадлежности товара пользователю
    const proverka = await pool.query(
      'SELECT id FROM cart_items WHERE id = $1 AND user_id = $2',
      [itemId, userId]
    );

    if (proverka.rows.length === 0) {
      return res.status(404).json({ error: 'Товар в корзине не найден' });
    }

    await pool.query('DELETE FROM cart_items WHERE id = $1', [itemId]);

    res.json({ message: 'Товар удален из корзины' });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! очистка корзины
router.delete('/', async (req, res) => {
  try {
    const userId = req.user.userId;

    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

    res.json({ message: 'Корзина очищена' });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

export default router;

