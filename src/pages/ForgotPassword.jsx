import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import fon1Image from '../assets/images/fon1.jpg';
import './ForgotPassword.css';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [fio, setFio] = useState('');
  const [email, setEmail] = useState('');
  const [noviyParol, setNoviyParol] = useState('');
  const [podtverditParol, setPodtverditParol] = useState('');
  const [soobshenie, setSoobshenie] = useState('');
  const [oshibka, setOshibka] = useState('');
  const [zagruzka, setZagruzka] = useState(false);

  const izmenitParol = async (e) => {
    e.preventDefault();
    setOshibka('');
    setSoobshenie('');

    if (!fio || !email || !noviyParol || !podtverditParol) {
      setOshibka('Заполните все поля');
      return;
    }

    if (noviyParol.length < 6) {
      setOshibka('Пароль должен содержать минимум 6 символов');
      return;
    }

    if (noviyParol !== podtverditParol) {
      setOshibka('Пароли не совпадают');
      return;
    }

    setZagruzka(true);
    try {
      await api.post('/auth/forgot-password', { fullName: fio, email, newPassword: noviyParol });
      setSoobshenie('Пароль успешно изменен. Перенаправление на страницу входа...');
      setFio('');
      setEmail('');
      setNoviyParol('');
      setPodtverditParol('');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setOshibka(err.response?.data?.error || 'Ошибка');
    } finally {
      setZagruzka(false);
    }
  };

  return (
    <div className="forgot-password-page-container" style={{ backgroundImage: `url(${fon1Image})` }}>
      <div className="forgot-password-container">
        <div className="forgot-password-card">
          <div>
            <h2 className="forgot-password-title">
              Восстановление пароля
            </h2>
          </div>
          <form className="forgot-password-form" onSubmit={izmenitParol}>
            {oshibka && (
              <div className="forgot-password-error">
                {oshibka}
              </div>
            )}

            {soobshenie && (
              <div className="forgot-password-success">
                {soobshenie}
              </div>
            )}

            <div className="forgot-password-form-group">
              <label htmlFor="fullName" className="forgot-password-label dark">
                ФИО
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                value={fio}
                onChange={(e) => setFio(e.target.value)}
                className="forgot-password-input dark"
                placeholder="Введите ваше полное имя"
              />
            </div>

            <div className="forgot-password-form-group">
              <label htmlFor="email" className="forgot-password-label dark">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="forgot-password-input dark"
                placeholder="Введите ваш email"
              />
            </div>

            <div className="forgot-password-form-group">
              <label htmlFor="newPassword" className="forgot-password-label dark">
                Новый пароль
              </label>
              <input
                id="newPassword"
                name="newPassword"
                type="password"
                required
                value={noviyParol}
                onChange={(e) => setNoviyParol(e.target.value)}
                className="forgot-password-input dark"
                placeholder="Минимум 6 символов"
              />
            </div>

            <div className="forgot-password-form-group">
              <label htmlFor="confirmPassword" className="forgot-password-label dark">
                Подтвердите пароль
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={podtverditParol}
                onChange={(e) => setPodtverditParol(e.target.value)}
                className="forgot-password-input dark"
                placeholder="Повторите пароль"
              />
            </div>

            <div className="mt-6">
              <button
                type="submit"
                disabled={zagruzka}
                className="forgot-password-submit-button"
              >
                {zagruzka ? 'Изменение...' : 'Изменить пароль'}
              </button>
            </div>

            <div className="forgot-password-link text-center mt-4">
              <Link to="/login" className="forgot-password-link-text dark">
                Вернуться к входу
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;

