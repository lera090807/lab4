import express from 'express';
import pool from '../db.js';

const router = express.Router();

//! получение всех категорий (ДОЛЖЕН БЫТЬ ПЕРЕД /:id)
router.get('/categories/all', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name FROM categories ORDER BY name');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ 
      error: 'Внутренняя ошибка сервера',
      message: error.message || 'Неизвестная ошибка'
    });
  }
});

//! получение всех товаров с категориями (JOIN)
router.get('/', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, search } = req.query;
    
    let zapros = `
      SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.image_url,
        p.category_id,
        c.name as category_name,
        p.created_at,
        p.updated_at
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const parametri = [];
    let nomer = 1;

    if (category) {
      zapros += ` AND c.name = $${nomer}`;
      parametri.push(category);
      nomer++;
    }

    if (minPrice) {
      zapros += ` AND p.price >= $${nomer}`;
      parametri.push(parseFloat(minPrice));
      nomer++;
    }

    if (maxPrice) {
      zapros += ` AND p.price <= $${nomer}`;
      parametri.push(parseFloat(maxPrice));
      nomer++;
    }

    if (search) {
      zapros += ` AND (p.name ILIKE $${nomer} OR p.description ILIKE $${nomer})`;
      parametri.push(`%${search}%`);
      nomer++;
    }

    zapros += ' ORDER BY p.created_at DESC';

    const rezultat = await pool.query(zapros, parametri);

    //! получаем рейтинги для каждого товара
    const tovarySRatingom = await Promise.all(
      rezultat.rows.map(async (stroka) => {
        const ratingRezultat = await pool.query(
          `SELECT 
            COALESCE(AVG(rating), 0) as avg_rating,
            COUNT(*) as review_count
          FROM reviews
          WHERE product_id = $1`,
          [stroka.id]
        );

        const sredniyRating = parseFloat(ratingRezultat.rows[0].avg_rating) || 0;
        const kolichestvoOtzivov = parseInt(ratingRezultat.rows[0].review_count) || 0;

        return {
          id: stroka.id,
          name: stroka.name,
          description: stroka.description,
          price: parseFloat(stroka.price),
          imageUrl: stroka.image_url,
          categoryId: stroka.category_id,
          categoryName: stroka.category_name,
          createdAt: stroka.created_at,
          updatedAt: stroka.updated_at,
          avgRating: parseFloat(sredniyRating.toFixed(1)),
          reviewCount: kolichestvoOtzivov,
        };
      })
    );

    res.json(tovarySRatingom);
  } catch (error) {
    res.status(500).json({ 
      error: 'Внутренняя ошибка сервера',
      message: error.message || 'Неизвестная ошибка'
    });
  }
});

//! получение товара по ID с категорией (JOIN)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const rezultat = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.image_url,
        p.category_id,
        c.name as category_name,
        p.created_at,
        p.updated_at
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE p.id = $1`,
      [id]
    );

    if (rezultat.rows.length === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    const stroka = rezultat.rows[0];
    res.json({
      id: stroka.id,
      name: stroka.name,
      description: stroka.description,
      price: parseFloat(stroka.price),
      imageUrl: stroka.image_url,
      categoryId: stroka.category_id,
      categoryName: stroka.category_name,
      createdAt: stroka.created_at,
      updatedAt: stroka.updated_at,
    });
  } catch (error) {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

export default router;

