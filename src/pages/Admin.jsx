import { useState, useEffect } from 'react';
import api from '../api/api';
import ProtectedRoute from '../components/ProtectedRoute';
import fon1Image from '../assets/images/fon1.jpg';
import './Admin.css';

const Admin = () => {
  const [tovary, setTovary] = useState([]);
  const [kategorii, setKategorii] = useState([]);
  const [zakazy, setZakazy] = useState([]);
  const [polzovateli, setPolzovateli] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [originalProduct, setOriginalProduct] = useState(null);
  const [originalCategory, setOriginalCategory] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    categoryId: '',
    imageUrl: '',
  });
  const [categoryForm, setCategoryForm] = useState({
    name: '',
  });
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount: '',
    userId: '',
    expiryDate: '',
  });
  const [filtryZakazov, setFiltryZakazov] = useState({
    status: '',
    paymentMethod: '',
    userId: '',
    dateFrom: '',
    dateTo: '',
  });
  const [stranitsaTovarov, setStranitsaTovarov] = useState(1);
  const [stranitsaKategorii, setStranitsaKategorii] = useState(1);
  const [paginatsiyaTovarov, setPaginatsiyaTovarov] = useState({ totalPages: 1, totalCount: 0 });
  const [paginatsiyaKategorii, setPaginatsiyaKategorii] = useState({ totalPages: 1, totalCount: 0 });

  useEffect(() => {
    loadCategories();
    loadProducts();
    loadUsers();
  }, []);

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtryZakazov]);

  const loadCategories = async (page = stranitsaKategorii) => {
    try {
      const res = await api.get('/admin/categories', { params: { page, limit: 6 } });
      if (res.data.data && res.data.pagination) {
        setKategorii(res.data.data);
        setPaginatsiyaKategorii(res.data.pagination);
        setStranitsaKategorii(page);
      } else {
        setKategorii(res.data);
      }
    } catch (err) {
      setError('Ошибка загрузки категорий');
    }
  };

  const loadProducts = async (page = stranitsaTovarov) => {
    try {
      setLoading(true);
      const res = await api.get('/admin/products', { params: { page, limit: 6 } });
      if (res.data.data && res.data.pagination) {
        setTovary(res.data.data);
        setPaginatsiyaTovarov(res.data.pagination);
        setStranitsaTovarov(page);
      } else {
        setTovary(res.data);
      }
      setError('');
    } catch (err) {
      const oshibkaMsg = err.response?.data?.error || 'Ошибка загрузки товаров';
      setError(oshibkaMsg);
      console.error('Ошибка загрузки товаров:', err.response?.data || err);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      const params = {};
      if (filtryZakazov.status) params.status = filtryZakazov.status;
      if (filtryZakazov.paymentMethod) params.paymentMethod = filtryZakazov.paymentMethod;
      if (filtryZakazov.userId) params.userId = filtryZakazov.userId;
      if (filtryZakazov.dateFrom) params.dateFrom = filtryZakazov.dateFrom;
      if (filtryZakazov.dateTo) params.dateTo = filtryZakazov.dateTo;

      const res = await api.get('/admin/orders', { params });
      setZakazy(res.data);
    } catch (err) {
      setError('Ошибка загрузки заказов');
    }
  };

  const loadUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setPolzovateli(res.data);
    } catch (err) {
      setError('Ошибка загрузки пользователей');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Удалить пользователя?')) return;

    try {
      await api.delete(`/admin/users/${id}`);
      setSuccess('Пользователь удален');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка удаления пользователя');
    }
  };

  const handleProductChange = (e) => {
    setProductForm({ ...productForm, [e.target.name]: e.target.value });
  };

  const checkFormChanged = () => {
    if (!editingProduct) return true;
    return (
      productForm.name !== originalProduct.name ||
      productForm.description !== originalProduct.description ||
      parseFloat(productForm.price) !== originalProduct.price ||
      parseInt(productForm.categoryId) !== originalProduct.categoryId ||
      productForm.imageUrl !== (originalProduct.imageUrl || '')
    );
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!productForm.name || !productForm.description || !productForm.price || !productForm.categoryId) {
      setError('Заполните все обязательные поля');
      return;
    }

    const cena = parseFloat(productForm.price);
    const kategoriaId = parseInt(productForm.categoryId);

    if (isNaN(cena) || cena <= 0) {
      setError('Цена должна быть положительным числом');
      return;
    }

    if (isNaN(kategoriaId) || kategoriaId <= 0) {
      setError('Выберите категорию');
      return;
    }

    try {
      const dannieDlyaOtpravki = {
        name: productForm.name.trim(),
        description: productForm.description.trim(),
        price: cena,
        categoryId: kategoriaId,
        imageUrl: productForm.imageUrl.trim() || null,
      };

      if (editingProduct) {
        await api.put(`/admin/products/${editingProduct.id}`, dannieDlyaOtpravki);
        setSuccess('Товар обновлен');
      } else {
        await api.post('/admin/products', dannieDlyaOtpravki);
        setSuccess('Товар добавлен');
      }
      setProductForm({ name: '', description: '', price: '', categoryId: '', imageUrl: '' });
      setShowProductForm(false);
      setEditingProduct(null);
      setOriginalProduct(null);
      loadProducts(stranitsaTovarov);
    } catch (err) {
      const oshibkaServera = err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Ошибка при сохранении товара';
      setError(oshibkaServera);
      console.error('Ошибка при сохранении товара:', err.response?.data);
    }
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setOriginalProduct({ ...product });
    setProductForm({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      categoryId: product.categoryId.toString(),
      imageUrl: product.imageUrl || '',
    });
    setShowProductForm(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm('Удалить товар?')) return;

    try {
      await api.delete(`/admin/products/${id}`);
      setSuccess('Товар удален');
      const novayaStranitsa = tovary.length === 1 && stranitsaTovarov > 1 ? stranitsaTovarov - 1 : stranitsaTovarov;
      loadProducts(novayaStranitsa);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка');
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await api.put(`/admin/orders/${orderId}/status`, { status });
      setSuccess('Статус обновлен');
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка');
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!confirm('Удалить заказ?')) return;

    try {
      await api.delete(`/admin/orders/${id}`);
      setSuccess('Заказ удален');
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка удаления заказа');
    }
  };

  const handleCategoryChange = (e) => {
    setCategoryForm({ name: e.target.value });
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!categoryForm.name.trim()) {
      setError('Введите название категории');
      return;
    }

    try {
      if (editingCategory) {
        await api.put(`/admin/categories/${editingCategory.id}`, categoryForm);
        setSuccess('Категория обновлена');
        setEditingCategory(null);
        setOriginalCategory(null);
      } else {
        await api.post('/admin/categories', categoryForm);
        setSuccess('Категория добавлена');
      }
      setCategoryForm({ name: '' });
      loadCategories(stranitsaKategorii);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка');
    }
  };

  const handleEditCategory = (category) => {
    setEditingCategory(category);
    setOriginalCategory({ ...category });
    setCategoryForm({ name: category.name });
    setShowCategoryForm(true);
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm('Удалить категорию?')) return;

    try {
      await api.delete(`/admin/categories/${id}`);
      setSuccess('Категория удалена');
      const novayaStranitsa = kategorii.length === 1 && stranitsaKategorii > 1 ? stranitsaKategorii - 1 : stranitsaKategorii;
      loadCategories(novayaStranitsa);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка');
    }
  };

  const handleCouponChange = (e) => {
    setCouponForm({ ...couponForm, [e.target.name]: e.target.value });
  };

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!couponForm.code || !couponForm.discount || !couponForm.expiryDate) {
      setError('Заполните все обязательные поля');
      return;
    }

    try {
      await api.post('/admin/coupons', couponForm);
      setSuccess('Купон добавлен');
      setCouponForm({ code: '', discount: '', userId: '', expiryDate: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка');
    }
  };

  return (
    <ProtectedRoute adminOnly>
      <div className="admin-container">
        <div className="admin-background">
          <img 
            src={fon1Image} 
            alt="Background" 
          />
        </div>

        <div className="admin-content">
          <h1 className="admin-title">Админ-панель магазина</h1>

          {error && (
            <div className="admin-error">
              {error}
            </div>
          )}

          {success && (
            <div className="admin-success">
              {success}
            </div>
          )}

          <div className="admin-sections">
            <div className="admin-section">
              <h2 className="admin-section-title">
                {editingCategory ? 'Редактировать категорию' : 'Добавить новую категорию'}
              </h2>
              <form onSubmit={handleCategorySubmit} className="admin-category-form">
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={handleCategoryChange}
                  placeholder="Название категории"
                  className="admin-category-input"
                />
                <button
                  type="submit"
                  className="admin-button-primary"
                >
                  {editingCategory ? 'Сохранить' : 'Добавить категорию'}
                </button>
                {editingCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(null);
                      setOriginalCategory(null);
                      setCategoryForm({ name: '' });
                    }}
                    className="admin-button-secondary"
                  >
                    Отмена
                  </button>
                )}
              </form>
            </div>
            <div className="admin-section">
              <h2 className="admin-section-title">Добавить купон</h2>
              <form onSubmit={handleCouponSubmit} className="admin-coupon-form">
                <div className="admin-coupon-grid">
                  <input
                    type="text"
                    name="code"
                    value={couponForm.code}
                    onChange={handleCouponChange}
                    placeholder="Код купона"
                    required
                    className="admin-input"
                  />
                  <input
                    type="number"
                    name="discount"
                    value={couponForm.discount}
                    onChange={handleCouponChange}
                    placeholder="Процент скидки"
                    required
                    className="admin-input"
                  />
                  <select
                    name="userId"
                    value={couponForm.userId}
                    onChange={handleCouponChange}
                    className="admin-select"
                  >
                    <option value="">Все пользователи</option>
                    {polzovateli.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.fullName} ({user.email})
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    name="expiryDate"
                    value={couponForm.expiryDate}
                    onChange={handleCouponChange}
                    placeholder="дд.мм.гггг"
                    required
                    className="admin-input"
                  />
                </div>
                <button
                  type="submit"
                  className="admin-button-primary"
                >
                  Добавить купон
                </button>
              </form>
            </div>
            <div className="admin-section">
              <h2 className="admin-section-title">Добавить новый товар</h2>
              {showProductForm ? (
                <form onSubmit={handleProductSubmit} className="admin-product-form">
                  <div className="admin-product-grid">
                    <input
                      type="text"
                      name="name"
                      value={productForm.name}
                      onChange={handleProductChange}
                      placeholder="Название *"
                      required
                      className="admin-input"
                    />
                    <select
                      name="categoryId"
                      value={productForm.categoryId}
                      onChange={handleProductChange}
                      required
                      className="admin-select"
                    >
                      <option value="">Выберите категорию *</option>
                      {kategorii.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      name="price"
                      value={productForm.price}
                      onChange={handleProductChange}
                      placeholder="Цена *"
                      required
                      className="admin-input"
                    />
                    <input
                      type="text"
                      name="imageUrl"
                      value={productForm.imageUrl}
                      onChange={handleProductChange}
                      placeholder="URL изображения (например: /assets/images/tovar1.png)"
                      className="admin-input"
                    />
                    <textarea
                      name="description"
                      value={productForm.description}
                      onChange={handleProductChange}
                      placeholder="Описание *"
                      required
                      rows="4"
                      className="admin-textarea admin-textarea-full"
                    />
                  </div>
                  <div className="admin-product-actions">
                    <button
                      type="submit"
                      disabled={!checkFormChanged()}
                      className={`admin-button-primary ${!checkFormChanged() ? 'admin-button-disabled' : ''}`}
                    >
                      {editingProduct ? 'Сохранить' : 'Добавить товар'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProductForm(false);
                        setEditingProduct(null);
                        setOriginalProduct(null);
                        setProductForm({
                          name: '',
                          description: '',
                          price: '',
                          categoryId: '',
                          imageUrl: '',
                        });
                      }}
                      className="admin-button-secondary"
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => {
                    setShowProductForm(true);
                    setEditingProduct(null);
                    setOriginalProduct(null);
                    setProductForm({
                      name: '',
                      description: '',
                      price: '',
                      categoryId: '',
                      imageUrl: '',
                    });
                  }}
                  className="admin-button-primary"
                >
                  Добавить товар
                </button>
              )}
            </div>

            {!loading && (tovary.length > 0 || paginatsiyaTovarov.totalCount > 0) && (
              <div className="admin-section">
                <h2 className="admin-section-title">Товары ({paginatsiyaTovarov.totalCount || tovary.length})</h2>
                {tovary.length > 0 ? (
                  <>
                    <div className="admin-list">
                      {tovary.map((product) => (
                        <div key={product.id} className="admin-list-item">
                          <div>
                            <span className="admin-list-item-name">{product.name}</span>
                            <span className="admin-list-item-price">{product.price} ₽</span>
                          </div>
                          <div className="admin-list-item-actions">
                            <button
                              onClick={() => handleEditProduct(product)}
                              className="admin-button-edit"
                            >
                              Редактировать
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(product.id)}
                              className="admin-button-delete"
                            >
                              Удалить
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {paginatsiyaTovarov.totalPages > 1 && (
                      <div className="admin-pagination">
                        <button
                          onClick={() => loadProducts(stranitsaTovarov - 1)}
                          disabled={stranitsaTovarov === 1}
                          className="admin-button-secondary"
                        >
                          Назад
                        </button>
                        <span className="admin-pagination-info">
                          Страница {stranitsaTovarov} из {paginatsiyaTovarov.totalPages}
                        </span>
                        <button
                          onClick={() => loadProducts(stranitsaTovarov + 1)}
                          disabled={stranitsaTovarov === paginatsiyaTovarov.totalPages}
                          className="admin-button-secondary"
                        >
                          Вперед
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="admin-empty">Товары не найдены</p>
                )}
              </div>
            )}

            {(kategorii.length > 0 || paginatsiyaKategorii.totalCount > 0) && (
              <div className="admin-section">
                <h2 className="admin-section-title">Категории ({paginatsiyaKategorii.totalCount || kategorii.length})</h2>
                {kategorii.length > 0 ? (
                  <>
                    <div className="admin-list">
                      {kategorii.map((category) => (
                        <div key={category.id} className="admin-list-item">
                          <span className="admin-list-item-name">{category.name}</span>
                          <div className="admin-list-item-actions">
                            <button
                              onClick={() => {
                                setEditingCategory(category);
                                setOriginalCategory({ ...category });
                                setCategoryForm({ name: category.name });
                              }}
                              className="admin-button-edit"
                            >
                              Редактировать
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(category.id)}
                              className="admin-button-delete"
                            >
                              Удалить
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {paginatsiyaKategorii.totalPages > 1 && (
                      <div className="admin-pagination">
                        <button
                          onClick={() => loadCategories(stranitsaKategorii - 1)}
                          disabled={stranitsaKategorii === 1}
                          className="admin-button-secondary"
                        >
                          Назад
                        </button>
                        <span className="admin-pagination-info">
                          Страница {stranitsaKategorii} из {paginatsiyaKategorii.totalPages}
                        </span>
                        <button
                          onClick={() => loadCategories(stranitsaKategorii + 1)}
                          disabled={stranitsaKategorii === paginatsiyaKategorii.totalPages}
                          className="admin-button-secondary"
                        >
                          Вперед
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="admin-empty">Категории не найдены</p>
                )}
              </div>
            )}
            {polzovateli.length > 0 && (
              <div className="admin-section">
                <h2 className="admin-section-title">Пользователи ({polzovateli.length})</h2>
                <div className="admin-list">
                  {polzovateli.map((user) => (
                    <div key={user.id} className="admin-list-item">
                      <div className="admin-list-item-info">
                        <span className="admin-list-item-name">{user.fullName}</span>
                        <div>
                          <span className="admin-list-item-email">{user.email}</span>
                          {user.phone && <span className="admin-list-item-phone">{user.phone}</span>}
                        </div>
                      </div>
                      <div className="admin-list-item-actions">
                        <span className="admin-role-badge">{user.role === 'admin' ? 'Администратор' : 'Пользователь'}</span>
                        {user.role !== 'admin' && (
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="admin-button-delete"
                          >
                            Удалить
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="admin-section">
              <h2 className="admin-section-title">Заказы ({zakazy.length})</h2>
              <div className="admin-filters">
                <select
                  value={filtryZakazov.status}
                  onChange={(e) => setFiltryZakazov({ ...filtryZakazov, status: e.target.value })}
                  className="admin-select"
                >
                  <option value="">Все статусы</option>
                  <option value="pending">В обработке</option>
                  <option value="processing">В процессе</option>
                  <option value="delivered">Доставлен</option>
                  <option value="cancelled">Отменен</option>
                </select>
                <select
                  value={filtryZakazov.paymentMethod}
                  onChange={(e) => setFiltryZakazov({ ...filtryZakazov, paymentMethod: e.target.value })}
                  className="admin-select"
                >
                  <option value="">Все способы оплаты</option>
                  <option value="card">Банковская карта</option>
                  <option value="sbp">СБП</option>
                  <option value="cash">Наличные</option>
                </select>
                <select
                  value={filtryZakazov.userId}
                  onChange={(e) => setFiltryZakazov({ ...filtryZakazov, userId: e.target.value })}
                  className="admin-select"
                >
                  <option value="">Все пользователи</option>
                  {polzovateli.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.email})
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={filtryZakazov.dateFrom}
                  onChange={(e) => setFiltryZakazov({ ...filtryZakazov, dateFrom: e.target.value })}
                  placeholder="От"
                  className="admin-input"
                />
                <input
                  type="date"
                  value={filtryZakazov.dateTo}
                  onChange={(e) => setFiltryZakazov({ ...filtryZakazov, dateTo: e.target.value })}
                  placeholder="До"
                  className="admin-input"
                />
                <button
                  onClick={() => setFiltryZakazov({ status: '', paymentMethod: '', userId: '', dateFrom: '', dateTo: '' })}
                  className="admin-button-secondary"
                >
                  Сбросить
                </button>
              </div>
              {zakazy.length > 0 ? (
                <div className="admin-orders-list">
                  {zakazy.map((order) => (
                    <div key={order.id} className="admin-order-item">
                      <div className="admin-order-header">
                        <div>
                          <p className="admin-order-user">Заказ от {order.userName}</p>
                          <p className="admin-order-email">{order.userEmail}</p>
                        </div>
                        <div className="admin-order-actions">
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            className="admin-order-status-select"
                          >
                            <option value="pending">В обработке</option>
                            <option value="processing">В процессе</option>
                            <option value="delivered">Доставлен</option>
                            <option value="cancelled">Отменен</option>
                          </select>
                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            className="admin-button-delete"
                          >
                            Удалить
                          </button>
                        </div>
                      </div>
                      <p className="admin-order-info">Адрес: {order.deliveryAddress}</p>
                      <p className="admin-order-info">
                        Дата доставки: {new Date(order.deliveryDate).toLocaleDateString('ru-RU')}
                      </p>
                      <p className="admin-order-total">Итого: {order.totalAmount} ₽</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="admin-empty">Заказы не найдены</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Admin;