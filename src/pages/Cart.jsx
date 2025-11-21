import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import fon1Image from '../assets/images/fon1.jpg';
import './Cart.css';

const Cart = () => {
  const { user } = useAuth();
  const [korzina, setKorzina] = useState({ items: [], total: 0 });
  const [zagruzka, setZagruzka] = useState(true);
  const [oshibka, setOshibka] = useState('');
  const [pokazatFormuZakaza, setPokazatFormuZakaza] = useState(false);
  const [promokod, setPromokod] = useState('');
  const [primenenPromokod, setPrimenenPromokod] = useState(null);
  const [oshibkaPromokoda, setOshibkaPromokoda] = useState('');
  const [formaZakaza, setFormaZakaza] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    city: '',
    address: '',
    phone: user?.phone || '',
    deliveryDate: '',
    paymentMethod: 'card',
  });
  const [oshibkaZakaza, setOshibkaZakaza] = useState('');

  const proveritPromokod = async (code) => {
    if (!code || !code.trim()) {
      setOshibkaPromokoda('Введите промокод');
      return;
    }

    try {
      const res = await api.post('/coupons/check', { code: code.trim() });
      if (res.data.valid) {
        setPrimenenPromokod({
          code: res.data.code,
          discount: res.data.discount,
        });
        setOshibkaPromokoda('');
        localStorage.setItem('promoCode', code.trim());
      }
    } catch (err) {
      setOshibkaPromokoda(err.response?.data?.error || 'Промокод недействителен');
      setPrimenenPromokod(null);
      localStorage.removeItem('promoCode');
    }
  };

  useEffect(() => {
    const savedPromo = localStorage.getItem('promoCode');
    if (savedPromo) {
      proveritPromokod(savedPromo);
    }
  }, []);

  useEffect(() => {
    zagruzitKorzinu();
    if (user) {
      setFormaZakaza(prev => ({
        ...prev,
        phone: user.phone || '',
        address: user.defaultAddress || '',
      }));
    }
  }, [user]);

  //! загрузка корзины пользователя
  const zagruzitKorzinu = async () => {
    try {
      setZagruzka(true);
      const res = await api.get('/cart');
      setKorzina(res.data);
    } catch (err) {
      setOshibka('Ошибка загрузки корзины');
    } finally {
      setZagruzka(false);
    }
  };

  //! обновление количества товара в корзине
  const izmenitKolichestvo = async (itemId, newQuantity) => {
    if (newQuantity < 1) {
      udalitTovar(itemId);
      return;
    }

    if (newQuantity > 30) {
      alert('Максимальное количество товара в корзине - 30 штук');
      return;
    }

    try {
      await api.put(`/cart/${itemId}`, { quantity: newQuantity });
      zagruzitKorzinu();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  //! удаление товара из корзины
  const udalitTovar = async (itemId) => {
    try {
      await api.delete(`/cart/${itemId}`);
      zagruzitKorzinu();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const ochistitKorzinu = async () => {
    if (!confirm('Очистить корзину?')) return;
    try {
      for (const item of korzina.items) {
        await api.delete(`/cart/${item.id}`);
      }
      zagruzitKorzinu();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const izmenitPole = (e) => {
    setFormaZakaza({ ...formaZakaza, [e.target.name]: e.target.value });
  };

  const otpravitPromokod = async (e) => {
    e.preventDefault();
    await proveritPromokod(promokod);
  };

  const udalitPromokod = () => {
    setPrimenenPromokod(null);
    setPromokod('');
    setOshibkaPromokoda('');
    localStorage.removeItem('promoCode');
  };

  const poschitatItogo = () => {
    let itogo = korzina.total;
    if (primenenPromokod) {
      const skidka = (itogo * primenenPromokod.discount) / 100;
      itogo = itogo - skidka;
    }
    return itogo.toFixed(2);
  };

  //! валидация телефона
  const proveritTelefon = (phone) => {
    const cleanedPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    if (cleanedPhone.startsWith('+7')) {
      const digits = cleanedPhone.substring(2);
      return /^\d{10}$/.test(digits);
    } else if (cleanedPhone.startsWith('8')) {
      const digits = cleanedPhone.substring(1);
      return /^\d{10}$/.test(digits);
    }
    return false;
  };

  //! валидация города
  const proveritGorod = (city) => {
    if (!city || city.trim().length < 2) {
      return false;
    }
    const cityPattern = /^[а-яА-Яa-zA-Z\s\-]+$/;
    return cityPattern.test(city.trim()) && /[а-яА-Яa-zA-Z]/.test(city);
  };

  //! валидация адреса
  const proveritAdres = (address) => {
    const trimmedAddress = address.trim();
    
    if (trimmedAddress.length < 10) {
      return false;
    }
    
    const hasLetters = /[а-яА-Яa-zA-Z]/.test(trimmedAddress);
    if (!hasLetters) {
      return false;
    }
    
    const addressKeywords = [
      'город', 'г.', 'улица', 'ул.', 'проспект', 'пр.', 'переулок', 'пер.',
      'бульвар', 'б-р', 'площадь', 'пл.', 'дом', 'д.', 'квартира', 'кв.',
      'street', 'st.', 'avenue', 'ave.', 'road', 'rd.', 'house', 'apt.'
    ];
    const lowerAddress = trimmedAddress.toLowerCase();
    const hasKeyword = addressKeywords.some(keyword => lowerAddress.includes(keyword));
    const hasNumbers = /\d/.test(trimmedAddress);
    
    return hasKeyword || hasNumbers;
  };

  //! валидация даты доставки (не может быть в прошлом)
  const proveritDatu = (dateString) => {
    if (!dateString) {
      return false;
    }
    const selectedDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  };

  const oformitZakaz = async (e) => {
    e.preventDefault();
    setOshibkaZakaza('');

    //! проверка обязательных полей
    if (!formaZakaza.firstName || !formaZakaza.lastName || !formaZakaza.city || !formaZakaza.address || !formaZakaza.phone || !formaZakaza.deliveryDate) {
      setOshibkaZakaza('Заполните все обязательные поля');
      return;
    }

    //! валидация города
    if (!proveritGorod(formaZakaza.city)) {
      setOshibkaZakaza('Введите корректное название города (минимум 2 символа, только буквы)');
      return;
    }

    //! валидация адреса
    if (!proveritAdres(formaZakaza.address)) {
      setOshibkaZakaza('Введите корректный адрес (минимум 10 символов, должен содержать название улицы или номер дома)');
      return;
    }

    //! валидация телефона
    if (!proveritTelefon(formaZakaza.phone)) {
      setOshibkaZakaza('Введите корректный номер телефона (начинается с +7 или 8, 10 цифр после кода страны)');
      return;
    }

    //! валидация даты доставки
    if (!proveritDatu(formaZakaza.deliveryDate)) {
      setOshibkaZakaza('Дата доставки не может быть в прошлом');
      return;
    }

    if (!formaZakaza.paymentMethod) {
      setOshibkaZakaza('Выберите способ оплаты');
      return;
    }

    try {
      await api.post('/orders', {
        deliveryAddress: `${formaZakaza.city}, ${formaZakaza.address}`,
        deliveryDate: formaZakaza.deliveryDate,
        phone: formaZakaza.phone,
        city: formaZakaza.city,
        paymentMethod: formaZakaza.paymentMethod,
        promoCode: primenenPromokod ? primenenPromokod.code : null,
      });
      
      setPokazatFormuZakaza(false);
      setFormaZakaza({
        firstName: '',
        lastName: '',
        middleName: '',
        city: '',
        address: '',
        phone: user?.phone || '',
        deliveryDate: '',
        paymentMethod: 'card',
      });
      localStorage.removeItem('promoCode');
      alert('Заказ оформлен!');
      navigate('/orders');
    } catch (err) {
      //! обработка ошибок валидации с сервера
      const oshibkaServera = err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Ошибка оформления заказа';
      setOshibkaZakaza(oshibkaServera);
    }
  };

  const navigate = useNavigate();

  if (zagruzka) {
    return (
      <ProtectedRoute>
        <div className="cart-loading">
          <div className="cart-background">
            <img 
              src={fon1Image} 
              alt="Background" 
            />
          </div>
          <div className="cart-loading-text">Загрузка...</div>
        </div>
      </ProtectedRoute>
    );
  }

  if (korzina.items.length === 0) {
    return (
      <ProtectedRoute>
        <div className="cart-loading">
          <div className="cart-background">
            <img 
              src={fon1Image} 
              alt="Background" 
            />
          </div>
          <div 
            className="cart-empty-container"
            style={{ backgroundImage: 'url(/assets/images/fon2.jpg)' }}
          >
            <h1 className="cart-empty-title">Корзина</h1>
            <p className="cart-empty-text">Корзина пуста</p>
            <button
              onClick={() => navigate('/products')}
              className="cart-empty-button"
            >
              Перейти в каталог
            </button>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="cart-container">
        {/* Фоновое изображение с размытием */}
        <div className="cart-background">
          <img 
            src={fon1Image} 
            alt="Background" 
          />
        </div>

        {/* Модальное окно корзины */}
        <div className="cart-content-wrapper">
          <div 
            className="cart-main-container"
            style={{ backgroundImage: 'url(/assets/images/fon2.jpg)' }}
          >
            {/* Заголовок и кнопка очистки */}
            <div className="cart-header">
              <h1 className="cart-title">Корзина</h1>
              <button
                onClick={ochistitKorzinu}
                className="cart-clear-button"
              >
                Очистить корзину
              </button>
            </div>

            {oshibka && (
              <div className="cart-error">
                {oshibka}
              </div>
            )}

            {/* Список товаров */}
            <div className="cart-items-list">
              {korzina.items.map((item) => (
                <div key={item.id} className="cart-item">
                  {item.product.imageUrl && (
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="cart-item-image"
                    />
                  )}
                  <div className="cart-item-content">
                    <h3 className="cart-item-name">
                      {item.product.name}
                    </h3>
                    <p className="cart-item-price">{item.product.price} P</p>
                    
                    {/* Управление количеством */}
                    <div className="cart-item-controls">
                      <button
                        onClick={() => izmenitKolichestvo(item.id, item.quantity - 1)}
                        className="cart-quantity-button"
                      >
                        -
                      </button>
                      <div className="cart-quantity-display">
                        {item.quantity}
                      </div>
                      <button
                        onClick={() => izmenitKolichestvo(item.id, item.quantity + 1)}
                        className="cart-quantity-button"
                        disabled={item.quantity >= 30}
                      >
                        +
                      </button>
                      <span className="cart-item-total">
                        {item.product.price * item.quantity} P
                      </span>
                      <button
                        onClick={() => udalitTovar(item.id)}
                        className="cart-item-delete"
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Промокод */}
            <div className="cart-promo-section">
              {!primenenPromokod ? (
                <form onSubmit={otpravitPromokod} className="cart-promo-form">
                  <input
                    type="text"
                    value={promokod}
                    onChange={(e) => setPromokod(e.target.value.toUpperCase())}
                    placeholder="Промокод"
                    className="cart-promo-input"
                  />
                  <button
                    type="submit"
                    className="cart-promo-button"
                  >
                    Применить
                  </button>
                </form>
              ) : (
                <div className="cart-promo-applied">
                  <div>
                    <span className="cart-promo-applied-text">Промокод "{primenenPromokod.code}" применен</span>
                    <span className="cart-promo-applied-discount">-{primenenPromokod.discount}%</span>
                  </div>
                  <button
                    onClick={udalitPromokod}
                    className="cart-promo-remove"
                  >
                    Удалить
                  </button>
                </div>
              )}
              {oshibkaPromokoda && (
                <div className="cart-promo-error">{oshibkaPromokoda}</div>
              )}
            </div>

            {/* Итого и кнопка оформления */}
            <div className="cart-total-section">
              <div className="cart-total-info">
                <div className="cart-total-sum">Сумма: {korzina.total} ₽</div>
                {primenenPromokod && (
                  <div className="cart-total-discount">
                    Скидка ({primenenPromokod.discount}%): -{((korzina.total * primenenPromokod.discount) / 100).toFixed(2)} ₽
                  </div>
                )}
                <span className="cart-total-final">Итого: {poschitatItogo()} ₽</span>
              </div>
              <button
                onClick={() => setPokazatFormuZakaza(true)}
                className="cart-checkout-button"
              >
                Оформить заказ
              </button>
            </div>
          </div>
        </div>

        {pokazatFormuZakaza && (
          <div className="cart-modal-overlay">
            <div className="cart-modal">
              <h2 className="cart-modal-title">Оформление заказа</h2>
              
              {oshibkaZakaza && (
                <div className="cart-modal-error">
                  {oshibkaZakaza}
                </div>
              )}

              <form onSubmit={oformitZakaz}>
                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Имя *
                  </label>
                  <input
                    type="text"
                    name="firstName"
                    value={formaZakaza.firstName}
                    onChange={izmenitPole}
                    placeholder="Имя"
                    required
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Фамилия *
                  </label>
                  <input
                    type="text"
                    name="lastName"
                    value={formaZakaza.lastName}
                    onChange={izmenitPole}
                    placeholder="Фамилия"
                    required
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Отчество
                  </label>
                  <input
                    type="text"
                    name="middleName"
                    value={formaZakaza.middleName}
                    onChange={izmenitPole}
                    placeholder="Отчество"
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Город *
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formaZakaza.city}
                    onChange={izmenitPole}
                    placeholder="Город"
                    required
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Адрес *
                  </label>
                  <input
                    type="text"
                    name="address"
                    value={formaZakaza.address}
                    onChange={izmenitPole}
                    placeholder="Адрес доставки"
                    required
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Номер телефона *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formaZakaza.phone}
                    onChange={izmenitPole}
                    placeholder="+7 (999) 123-45-67"
                    required
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Дата доставки *
                  </label>
                  <input
                    type="date"
                    name="deliveryDate"
                    value={formaZakaza.deliveryDate}
                    onChange={izmenitPole}
                    min={new Date().toISOString().split('T')[0]}
                    required
                    className="cart-form-input"
                  />
                </div>

                <div className="cart-form-group">
                  <label className="cart-form-label">
                    Способ оплаты *
                  </label>
                  <select
                    name="paymentMethod"
                    value={formaZakaza.paymentMethod}
                    onChange={izmenitPole}
                    required
                    className="cart-form-input"
                  >
                    <option value="card">Банковская карта</option>
                    <option value="sbp">СБП (Система быстрых платежей)</option>
                    <option value="cash">Наличные</option>
                  </select>
                </div>

                <div className="cart-form-actions">
                  <button
                    type="button"
                    onClick={() => {
                      setPokazatFormuZakaza(false);
                      setFormaZakaza({
                        firstName: '',
                        lastName: '',
                        middleName: '',
                        city: '',
                        address: '',
                        phone: user?.phone || '',
                        deliveryDate: '',
                        paymentMethod: 'card',
                      });
                    }}
                    className="cart-form-cancel"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="cart-form-submit"
                  >
                    Подтвердить
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
};

export default Cart;