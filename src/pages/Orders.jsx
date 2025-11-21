import { useState, useEffect } from 'react';
import api from '../api/api';
import ProtectedRoute from '../components/ProtectedRoute';
import fon1Image from '../assets/images/fon1.jpg';
import './Orders.css';

const Orders = () => {
  const [zakazy, setZakazy] = useState([]);
  const [zagruzka, setZagruzka] = useState(true);
  const [oshibka, setOshibka] = useState('');

  useEffect(() => {
    zagruzitZakazy();
  }, []);

  //! загрузка списка заказов пользователя
  const zagruzitZakazy = async () => {
    try {
      setZagruzka(true);
      const res = await api.get('/orders');
      setZakazy(res.data);
    } catch (err) {
      setOshibka('Ошибка загрузки заказов');
      console.error(err);
    } finally {
      setZagruzka(false);
    }
  };

  const poluchitTekstStatusa = (status) => {
    const statusMap = {
      pending: 'В обработке',
      processing: 'В процессе',
      delivered: 'Доставлен',
      cancelled: 'Отменен',
    };
    return statusMap[status] || status;
  };

  const poluchitTekstSposobaOplaty = (paymentMethod) => {
    const paymentMap = {
      card: 'Банковская карта',
      sbp: 'СБП (Система быстрых платежей)',
      cash: 'Наличные',
    };
    return paymentMap[paymentMethod] || paymentMethod;
  };

  if (zagruzka) {
    return (
      <ProtectedRoute>
        <div className="orders-page-container" style={{ backgroundImage: `url(${fon1Image})` }}>
          <div className="orders-container">
            <div className="orders-loading">Загрузка...</div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="orders-page-container" style={{ backgroundImage: `url(${fon1Image})` }}>
        <div className="orders-container">
          <h1 className="orders-title">Мои заказы</h1>

        {oshibka && (
          <div className="orders-error">
            {oshibka}
          </div>
        )}

        {zakazy.length === 0 ? (
          <div className="orders-empty">
            <p className="orders-empty-text">У вас пока нет заказов</p>
          </div>
        ) : (
          <div className="orders-list">
            {zakazy.map((zakaz) => (
              <div key={zakaz.id} className="orders-item">
                <div className="orders-item-header">
                  <div>
                    <h3 className="orders-item-title">
                      Заказ #{zakaz.id}
                    </h3>
                    <p className="orders-item-date">
                      {new Date(zakaz.createdAt).toLocaleDateString('ru-RU', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span className={`orders-status ${zakaz.status}`}>
                    {poluchitTekstStatusa(zakaz.status)}
                  </span>
                </div>

                <div className="orders-item-info">
                  <p className="orders-item-info-text">
                    <strong>Адрес доставки:</strong> {zakaz.deliveryAddress}
                  </p>
                  <p className="orders-item-info-text">
                    <strong>Дата доставки:</strong>{' '}
                    {new Date(zakaz.deliveryDate).toLocaleDateString('ru-RU')}
                  </p>
                  {zakaz.paymentMethod && (
                    <p className="orders-item-info-text">
                      <strong>Способ оплаты:</strong> {poluchitTekstSposobaOplaty(zakaz.paymentMethod)}
                    </p>
                  )}
                </div>

                <div className="orders-item-divider">
                  <h4 className="orders-item-products-title">Товары:</h4>
                  <div className="orders-item-products-list">
                    {zakaz.items.map((tovar, idx) => (
                      <div key={idx} className="orders-item-product">
                        <span>
                          {tovar.name} x{tovar.quantity}
                        </span>
                        <span>{tovar.price * tovar.quantity} ₽</span>
                      </div>
                    ))}
                  </div>
                  <div className="orders-item-total">
                    <span className="orders-item-total-label">
                      Итого:
                    </span>
                    <span className="orders-item-total-amount">
                      {zakaz.totalAmount} ₽
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Orders;

