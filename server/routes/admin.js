import express from 'express';
import pool from '../db.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { validateProduct } from '../middleware/validation.js';

const router = express.Router();

router.use(authenticateToken);
router.use(requireAdmin);

//! тут находятся все товары для админа
router.get('/products', async (req, res) => {
  try {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.limit);
    
    if (page && limit) {
      const offset = (page - 1) * limit;
      const countResult = await pool.query('SELECT COUNT(*) FROM products');
      const totalCount = parseInt(countResult.rows[0].count);
      const totalPages = Math.ceil(totalCount / limit);

      const result = await pool.query(
        `SELECT p.id, p.name, p.description, p.price, p.image_url, p.category_id, 
                c.name as category_name, p.created_at, p.updated_at
         FROM products p
         JOIN categories c ON p.category_id = c.id
         ORDER BY p.created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      res.json({
        data: result.rows.map(row => ({
          id: row.id,
          name: row.name,
          description: row.description,
          price: parseFloat(row.price),
          imageUrl: row.image_url,
          categoryId: row.category_id,
          categoryName: row.category_name,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        })),
        pagination: {
          currentPage: page,
          totalPages: totalPages,
          totalCount: totalCount,
          limit: limit,
        },
      });
    } else {
      const result = await pool.query(
        `SELECT p.id, p.name, p.description, p.price, p.image_url, p.category_id, 
                c.name as category_name, p.created_at, p.updated_at
         FROM products p
         JOIN categories c ON p.category_id = c.id
         ORDER BY p.created_at DESC`
      );

      res.json(result.rows.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        price: parseFloat(row.price),
        imageUrl: row.image_url,
        categoryId: row.category_id,
        categoryName: row.category_name,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })));
    }
  } catch (err) {
    console.error('Ошибка при загрузке товаров:', err);
    res.status(500).json({ error: 'Ошибка сервера: ' + (err.message || 'Неизвестная ошибка') });
  }
});

//! идёт добавление товара
router.post('/products', validateProduct, async (req, res) => {
  try {
    const { name, description, price, categoryId, imageUrl } = req.body;

    const result = await pool.query(
      `INSERT INTO products (name, description, price, category_id, image_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, description, price, image_url, category_id, created_at`,
      [name, description, price, categoryId, imageUrl || null]
    );

    const category = await pool.query('SELECT name FROM categories WHERE id = $1', [categoryId]);

    res.status(201).json({
      id: result.rows[0].id,
      name: result.rows[0].name,
      description: result.rows[0].description,
      price: parseFloat(result.rows[0].price),
      imageUrl: result.rows[0].image_url,
      categoryId: result.rows[0].category_id,
      categoryName: category.rows[0].name,
      createdAt: result.rows[0].created_at,
    });
  } catch (err) {
    console.error('Ошибка при добавлении товара:', err);
    res.status(500).json({ error: 'Ошибка сервера: ' + (err.message || 'Неизвестная ошибка') });
  }
});

//! далее обновить товар
router.put('/products/:id', validateProduct, async (req, res) => {
  try {
    const productId = req.params.id;
    const { name, description, price, categoryId, imageUrl } = req.body;

    if (!name || !description || price === undefined || !categoryId) {
      return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
    }

    //! проверяем что товар существует
    const check = await pool.query('SELECT id FROM products WHERE id = $1', [productId]);
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    await pool.query(
      `UPDATE products 
       SET name = $1, description = $2, price = $3, category_id = $4, 
           image_url = $5, updated_at = NOW()
       WHERE id = $6`,
      [name, description, price, categoryId, imageUrl || null, productId]
    );

    //! получаем обновленный товар
    const result = await pool.query(
      `SELECT p.id, p.name, p.description, p.price, p.image_url, p.category_id,
              c.name as category_name, p.created_at, p.updated_at
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [productId]
    );

    res.json({
      id: result.rows[0].id,
      name: result.rows[0].name,
      description: result.rows[0].description,
      price: parseFloat(result.rows[0].price),
      imageUrl: result.rows[0].image_url,
      categoryId: result.rows[0].category_id,
      categoryName: result.rows[0].category_name,
      createdAt: result.rows[0].created_at,
      updatedAt: result.rows[0].updated_at,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! удалить товар
router.delete('/products/:id', async (req, res) => {
  try {
    const productId = req.params.id;

    const check = await pool.query('SELECT id FROM products WHERE id = $1', [productId]);
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    await pool.query('DELETE FROM products WHERE id = $1', [productId]);

    res.json({ message: 'Товар удален' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! получить все категории
router.get('/categories', async (req, res) => {
  try {
    const page = parseInt(req.query.page);
    const limit = parseInt(req.query.limit);
    
    if (page && limit) {
      const offset = (page - 1) * limit;
      const countResult = await pool.query('SELECT COUNT(*) FROM categories');
      const totalCount = parseInt(countResult.rows[0].count);
      const totalPages = Math.ceil(totalCount / limit);

      const result = await pool.query(
        'SELECT id, name, created_at FROM categories ORDER BY name LIMIT $1 OFFSET $2',
        [limit, offset]
      );

      res.json({
        data: result.rows.map(row => ({
          id: row.id,
          name: row.name,
          createdAt: row.created_at,
        })),
        pagination: {
          currentPage: page,
          totalPages: totalPages,
          totalCount: totalCount,
          limit: limit,
        },
      });
    } else {
      const result = await pool.query('SELECT id, name, created_at FROM categories ORDER BY name');
      res.json(result.rows.map(row => ({
        id: row.id,
        name: row.name,
        createdAt: row.created_at,
      })));
    }
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! добавить категорию
router.post('/categories', async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Название категории обязательно' });
    }

    //! проверка на дубликаты
    const existing = await pool.query('SELECT id FROM categories WHERE name = $1', [name.trim()]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Категория с таким названием уже существует' });
    }

    const result = await pool.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING id, name, created_at',
      [name.trim()]
    );

    res.status(201).json({
      id: result.rows[0].id,
      name: result.rows[0].name,
      createdAt: result.rows[0].created_at,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! оОбновить категорию
router.put('/categories/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Название категории обязательно' });
    }

    //! проверка существования категории
    const check = await pool.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }

    const existing = await pool.query(
      'SELECT id FROM categories WHERE name = $1 AND id != $2',
      [name.trim(), categoryId]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Категория с таким названием уже существует' });
    }

    const result = await pool.query(
      'UPDATE categories SET name = $1 WHERE id = $2 RETURNING id, name, created_at',
      [name.trim(), categoryId]
    );

    res.json({
      id: result.rows[0].id,
      name: result.rows[0].name,
      createdAt: result.rows[0].created_at,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! удалить категорию
router.delete('/categories/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;

    //! проверка существования категории
    const check = await pool.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }

    //! проверка использования категории в товарах
    const products = await pool.query('SELECT id FROM products WHERE category_id = $1 LIMIT 1', [categoryId]);
    if (products.rows.length > 0) {
      return res.status(400).json({ error: 'Невозможно удалить категорию, так как она используется в товарах' });
    }

    await pool.query('DELETE FROM categories WHERE id = $1', [categoryId]);

    res.json({ message: 'Категория удалена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const rezultat = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.default_address, r.name as role, u.created_at
       FROM users u
       JOIN roles r ON u.role_id = r.id
       ORDER BY u.created_at DESC`
    );
    res.json(rezultat.rows.map(stroka => ({
      id: stroka.id,
      fullName: stroka.full_name,
      email: stroka.email,
      phone: stroka.phone,
      defaultAddress: stroka.default_address,
      role: stroka.role,
      createdAt: stroka.created_at,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    const userId = req.params.id;

    const proverka = await pool.query(
      `SELECT u.id, r.name as role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [userId]
    );
    if (proverka.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    //! проверка, что пользователь не администратор
    if (proverka.rows[0].role === 'admin') {
      return res.status(400).json({ error: 'Невозможно удалить администратора' });
    }

    await pool.query('DELETE FROM users WHERE id = $1', [userId]);

    res.json({ message: 'Пользователь удален' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! все заказы
router.get('/orders', async (req, res) => {
  try {
    const { status, paymentMethod, userId, dateFrom, dateTo } = req.query;

    let zapros = `
      SELECT o.id, o.user_id, o.delivery_address, o.delivery_date, 
              o.total_amount, o.status, o.payment_method, o.created_at,
              u.full_name, u.email
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE 1=1
    `;
    const parametri = [];
    let nomer = 1;

    if (status) {
      zapros += ` AND o.status = $${nomer}`;
      parametri.push(status);
      nomer++;
    }

    if (paymentMethod) {
      zapros += ` AND o.payment_method = $${nomer}`;
      parametri.push(paymentMethod);
      nomer++;
    }

    if (userId) {
      zapros += ` AND o.user_id = $${nomer}`;
      parametri.push(parseInt(userId));
      nomer++;
    }

    if (dateFrom) {
      zapros += ` AND o.created_at >= $${nomer}`;
      parametri.push(dateFrom);
      nomer++;
    }

    if (dateTo) {
      zapros += ` AND o.created_at <= $${nomer}`;
      parametri.push(dateTo + ' 23:59:59');
      nomer++;
    }

    zapros += ' ORDER BY o.created_at DESC';

    const result = await pool.query(zapros, parametri);

    const orders = await Promise.all(
      result.rows.map(async (order) => {
        const items = await pool.query(
          `SELECT oi.product_id, oi.quantity, oi.price, p.name
           FROM order_items oi
           JOIN products p ON oi.product_id = p.id
           WHERE oi.order_id = $1`,
          [order.id]
        );

        return {
          id: order.id,
          userId: order.user_id,
          userName: order.full_name,
          userEmail: order.email,
          deliveryAddress: order.delivery_address,
          deliveryDate: order.delivery_date,
          totalAmount: parseFloat(order.total_amount),
          status: order.status,
          paymentMethod: order.payment_method,
          createdAt: order.created_at,
          items: items.rows,
        };
      })
    );

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! удалить заказ (должен быть перед более специфичными роутами)
router.delete('/orders/:id', async (req, res) => {
  try {
    const orderId = req.params.id;

    //! проверка существования заказа
    const check = await pool.query('SELECT id FROM orders WHERE id = $1', [orderId]);
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }

    //! удаление товаров заказа (order_items)
    await pool.query('DELETE FROM order_items WHERE order_id = $1', [orderId]);
    
    //! удаление заказа
    await pool.query('DELETE FROM orders WHERE id = $1', [orderId]);

    res.json({ message: 'Заказ удален' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! изменить статус заказа
router.put('/orders/:id/status', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;

    if (!['pending', 'processing', 'delivered', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Неверный статус' });
    }

    await pool.query('UPDATE orders SET status = $1 WHERE id = $2', [status, orderId]);

    res.json({ message: 'Статус обновлен' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

//! добавить купон
router.post('/coupons', async (req, res) => {
  try {
    const { code, discount, userId, expiryDate } = req.body;

    if (!code || !discount || !expiryDate) {
      return res.status(400).json({ error: 'Код, скидка и дата окончания обязательны' });
    }

    //! преобразуем пустую строку или отсутствие userId в NULL для промокода для всех пользователей
    const finalUserId = (!userId || userId === '' || userId === 'null') ? null : parseInt(userId);

    const rezultat = await pool.query(
      `INSERT INTO coupons (code, discount_percent, user_id, expiry_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id, code, discount_percent, user_id, expiry_date, created_at`,
      [code.toUpperCase(), discount, finalUserId, expiryDate]
    );

    res.status(201).json({
      id: rezultat.rows[0].id,
      code: rezultat.rows[0].code,
      discount: rezultat.rows[0].discount_percent,
      userId: rezultat.rows[0].user_id,
      expiryDate: rezultat.rows[0].expiry_date,
      createdAt: rezultat.rows[0].created_at,
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;

