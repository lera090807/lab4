import express from 'express';
import pool from '../db.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateOrder } from '../middleware/validation.js';

const router = express.Router();

router.use(authenticateToken);

//! создаём заказ
router.post('/', validateOrder, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { deliveryAddress, deliveryDate, paymentMethod, promoCode } = req.body;

    //! получаем товары из корщины
    const cartItems = await pool.query(
      `SELECT ci.product_id, ci.quantity, p.price
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.user_id = $1`,
      [userId]
    );

    if (cartItems.rows.length === 0) {
      return res.status(400).json({ error: 'Корзина пуста' });
    }

    //! подсчет общей суммы
    let total = cartItems.rows.reduce(
      (sum, item) => sum + parseFloat(item.price) * item.quantity,
      0
    );

    //! применение промокода если есть
    let skidka = 0;
    if (promoCode) {
      const proverkaKupona = await pool.query(
        'SELECT discount_percent, user_id, expiry_date FROM coupons WHERE code = $1',
        [promoCode.toUpperCase().trim()]
      );

      if (proverkaKupona.rows.length > 0) {
        const kupon = proverkaKupona.rows[0];
        const seichas = new Date();
        seichas.setHours(0, 0, 0, 0);
        const srokDeistvia = new Date(kupon.expiry_date);
        srokDeistvia.setHours(0, 0, 0, 0);

        //! проверяем срок действия
        if (srokDeistvia < seichas) {
          return res.status(400).json({ error: 'Промокод истек' });
        }

        //! проверяем принадлежность пользователю: если user_id NULL - промокод для всех, иначе только для конкретного пользователя
        const kuponUserId = kupon.user_id;
        if (kuponUserId === null || kuponUserId === undefined) {
          //! промокод для всех пользователей
          skidka = (total * kupon.discount_percent) / 100;
          total = total - skidka;
        } else if (parseInt(kuponUserId) === userId) {
          //! промокод для конкретного пользователя
          skidka = (total * kupon.discount_percent) / 100;
          total = total - skidka;
        } else {
          return res.status(403).json({ error: 'Этот промокод предназначен для другого пользователя' });
        }
      } else {
        return res.status(404).json({ error: 'Промокод не найден' });
      }
    }

    const orderResult = await pool.query(
      `INSERT INTO orders (user_id, delivery_address, delivery_date, total_amount, status, payment_method)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING id, created_at`,
      [userId, deliveryAddress, deliveryDate, total, paymentMethod || 'card']
    );

    const orderId = orderResult.rows[0].id;

    //! добавление товаров заказа
    for (const item of cartItems.rows) {
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, item.product_id, item.quantity, item.price]
      );
    }

    //! дчистка корзины
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

    res.status(201).json({
      message: 'Заказ успешно создан',
      orderId,
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! получение заказов пользователя с товарами (JOIN)
router.get('/', async (req, res) => {
  try {
    const userId = req.user.userId;

    const ordersResult = await pool.query(
      `SELECT 
        o.id,
        o.delivery_address,
        o.delivery_date,
        o.total_amount,
        o.status,
        o.payment_method,
        o.created_at
      FROM orders o
      WHERE o.user_id = $1
      ORDER BY o.created_at DESC`,
      [userId]
    );

    const orders = await Promise.all(
      ordersResult.rows.map(async (order) => {
        const itemsResult = await pool.query(
          `SELECT 
            oi.product_id,
            oi.quantity,
            oi.price,
            p.name,
            p.image_url,
            c.name as category_name
          FROM order_items oi
          JOIN products p ON oi.product_id = p.id
          JOIN categories c ON p.category_id = c.id
          WHERE oi.order_id = $1`,
          [order.id]
        );

        return {
          id: order.id,
          deliveryAddress: order.delivery_address,
          deliveryDate: order.delivery_date,
          totalAmount: parseFloat(order.total_amount),
          status: order.status,
          paymentMethod: order.payment_method,
          createdAt: order.created_at,
          items: itemsResult.rows.map(item => ({
            productId: item.product_id,
            name: item.name,
            quantity: item.quantity,
            price: parseFloat(item.price),
            imageUrl: item.image_url,
            categoryName: item.category_name,
          })),
        };
      })
    );

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

//! получение заказа по ID
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const orderResult = await pool.query(
      `SELECT 
        o.id,
        o.delivery_address,
        o.delivery_date,
        o.total_amount,
        o.status,
        o.payment_method,
        o.created_at
      FROM orders o
      WHERE o.id = $1 AND o.user_id = $2`,
      [id, userId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Заказ не найден' });
    }

    const order = orderResult.rows[0];

    const itemsResult = await pool.query(
      `SELECT 
        oi.product_id,
        oi.quantity,
        oi.price,
        p.name,
        p.image_url,
        c.name as category_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN categories c ON p.category_id = c.id
      WHERE oi.order_id = $1`,
      [id]
    );

    res.json({
      id: order.id,
      deliveryAddress: order.delivery_address,
      deliveryDate: order.delivery_date,
      totalAmount: parseFloat(order.total_amount),
      status: order.status,
      paymentMethod: order.payment_method,
      createdAt: order.created_at,
      items: itemsResult.rows.map(item => ({
        productId: item.product_id,
        name: item.name,
        quantity: item.quantity,
        price: parseFloat(item.price),
        imageUrl: item.image_url,
        categoryName: item.category_name,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

export default router;

