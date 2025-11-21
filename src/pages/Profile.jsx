import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import fon1Image from '../assets/images/fon1.jpg';
import './Profile.css';

const Profile = () => {
  const { user: authUser } = useAuth();
  const [polzovatel, setPolzovatel] = useState(null);
  const [zagruzka, setZagruzka] = useState(true);
  const [oshibka, setOshibka] = useState('');
  const [uspeh, setUspeh] = useState('');
  const [nachalnieDannie, setNachalnieDannie] = useState({
    fullName: '',
    email: '',
    phone: '',
    defaultAddress: '',
  });
  const [formaProfil, setFormaProfil] = useState({
    fullName: '',
    email: '',
    phone: '',
    defaultAddress: '',
  });
  const [formaParol, setFormaParol] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [aktivnayaVkladka, setAktivnayaVkladka] = useState('profile');

  useEffect(() => {
    zagruzitProfil();
  }, []);

  //! загрузка данных профиля пользователя
  const zagruzitProfil = async () => {
    try {
      setZagruzka(true);
      const res = await api.get('/users/profile');
      setPolzovatel(res.data);
      const nachalnieDannieProfil = {
        fullName: res.data.fullName || '',
        email: res.data.email || '',
        phone: res.data.phone || '',
        defaultAddress: res.data.defaultAddress || '',
      };
      setNachalnieDannie(nachalnieDannieProfil);
      setFormaProfil(nachalnieDannieProfil);
    } catch (err) {
      setOshibka('Ошибка загрузки профиля');
    } finally {
      setZagruzka(false);
    }
  };

  const izmenitPoleProfil = (e) => {
    setFormaProfil({ ...formaProfil, [e.target.name]: e.target.value });
  };

  //! проверка, были ли изменения
  const estIzmeneniya = () => {
    return (
      formaProfil.fullName.trim() !== nachalnieDannie.fullName.trim() ||
      formaProfil.email.trim() !== nachalnieDannie.email.trim() ||
      formaProfil.phone.trim() !== nachalnieDannie.phone.trim() ||
      formaProfil.defaultAddress.trim() !== nachalnieDannie.defaultAddress.trim()
    );
  };

  //! обновление данных профиля
  const sohranitProfil = async (e) => {
    e.preventDefault();
    setOshibka('');
    setUspeh('');

    if (!estIzmeneniya()) {
      setOshibka('Нет изменений для сохранения');
      return;
    }

    if (!formaProfil.fullName || !formaProfil.email || !formaProfil.phone || !formaProfil.defaultAddress) {
      setOshibka('Заполните все поля');
      return;
    }

    const dlinnaFio = formaProfil.fullName.trim().length;
    if (dlinnaFio < 2) {
      setOshibka('ФИО должно содержать минимум 2 символа');
      return;
    }
    if (dlinnaFio > 100) {
      setOshibka('ФИО не должно превышать 100 символов');
      return;
    }

    try {
      await api.put('/users/profile', formaProfil);
      setUspeh('Данные обновлены');
      zagruzitProfil();
    } catch (err) {
      setOshibka(err.response?.data?.error || 'Ошибка');
    }
  };

  const izmenitPoleParol = (e) => {
    setFormaParol({ ...formaParol, [e.target.name]: e.target.value });
  };

  const izmenitParol = async (e) => {
    e.preventDefault();
    setOshibka('');
    setUspeh('');

    if (!formaParol.currentPassword || !formaParol.newPassword || !formaParol.confirmPassword) {
      setOshibka('Заполните все поля');
      return;
    }

    if (formaParol.newPassword.length < 6) {
      setOshibka('Пароль должен быть не менее 6 символов');
      return;
    }

    if (formaParol.newPassword !== formaParol.confirmPassword) {
      setOshibka('Пароли не совпадают');
      return;
    }

    try {
      await api.put('/users/password', {
        currentPassword: formaParol.currentPassword,
        newPassword: formaParol.newPassword,
      });
      setUspeh('Пароль изменен');
      setFormaParol({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setOshibka(err.response?.data?.error || 'Ошибка');
    }
  };

  if (zagruzka) {
    return <div className="container mx-auto px-4 py-10 text-center">Загрузка...</div>;
  }

  return (
    <ProtectedRoute>
      <div className="profile-page-container" style={{ backgroundImage: `url(${fon1Image})` }}>
        <div className="profile-container">
          <div className="profile-card">
            <h1 className="profile-title">
              Личный кабинет
            </h1>

            <div className="profile-link-container">
              <Link
                to="/orders"
                className="profile-link"
              >
                Посмотреть историю заказов →
              </Link>
            </div>

            <div className="profile-tabs">
              <div className="profile-tabs-list">
                <button
                  onClick={() => setAktivnayaVkladka('profile')}
                  className={`profile-tab ${aktivnayaVkladka === 'profile' ? 'active' : ''}`}
                >
                  Профиль
                </button>
                <button
                  onClick={() => setAktivnayaVkladka('password')}
                  className={`profile-tab ${aktivnayaVkladka === 'password' ? 'active' : ''}`}
                >
                  Изменить пароль
                </button>
              </div>
            </div>

            {oshibka && (
              <div className="profile-error">
                {oshibka}
              </div>
            )}

            {uspeh && (
              <div className="profile-success">
                {uspeh}
              </div>
            )}

            {aktivnayaVkladka === 'profile' && (
              <form onSubmit={sohranitProfil}>
                <div className="profile-form-group">
                  <label className="profile-label">
                    ФИО
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formaProfil.fullName}
                    onChange={izmenitPoleProfil}
                    required
                    minLength={2}
                    maxLength={100}
                    className="profile-input"
                  />
                  {formaProfil.fullName && (
                    <span className={`profile-input-hint ${formaProfil.fullName.trim().length > 100 ? 'profile-input-hint-error' : ''}`}>
                      {formaProfil.fullName.trim().length} / 100 символов
                    </span>
                  )}
                </div>

                <div className="profile-form-group">
                  <label className="profile-label">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formaProfil.email}
                    onChange={izmenitPoleProfil}
                    required
                    className="profile-input"
                  />
                </div>

                <div className="profile-form-group">
                  <label className="profile-label">
                    Телефон
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formaProfil.phone}
                    onChange={izmenitPoleProfil}
                    required
                    className="profile-input"
                  />
                </div>

                <div className="profile-form-group">
                  <label className="profile-label">
                    Адрес по умолчанию
                  </label>
                  <input
                    type="text"
                    name="defaultAddress"
                    value={formaProfil.defaultAddress}
                    onChange={izmenitPoleProfil}
                    required
                    className="profile-input"
                  />
                </div>

                <button
                  type="submit"
                  className="profile-submit-button"
                  disabled={!estIzmeneniya()}
                >
                  Сохранить изменения
                </button>
              </form>
            )}

            {aktivnayaVkladka === 'password' && (
              <form onSubmit={izmenitParol}>
                <div className="profile-form-group">
                  <label className="profile-label">
                    Текущий пароль
                  </label>
                  <input
                    type="password"
                    name="currentPassword"
                    value={formaParol.currentPassword}
                    onChange={izmenitPoleParol}
                    required
                    className="profile-input"
                  />
                </div>

                <div className="profile-form-group">
                  <label className="profile-label">
                    Новый пароль
                  </label>
                  <input
                    type="password"
                    name="newPassword"
                    value={formaParol.newPassword}
                    onChange={izmenitPoleParol}
                    required
                    className="profile-input"
                  />
                </div>

                <div className="profile-form-group">
                  <label className="profile-label">
                    Подтвердите новый пароль
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formaParol.confirmPassword}
                    onChange={izmenitPoleParol}
                    required
                    className="profile-input"
                  />
                </div>

                <button
                  type="submit"
                  className="profile-submit-button"
                >
                  Изменить пароль
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

export default Profile;

