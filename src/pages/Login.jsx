import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import fon1Image from '../assets/images/fon1.jpg';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [parol, setParol] = useState('');
  const [oshibka, setOshibka] = useState('');
  const [zagruzka, setZagruzka] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const vhod = async (e) => {
    e.preventDefault();
    setOshibka('');

    if (!email || !parol) {
      setOshibka('Заполните все поля');
      return;
    }

    setZagruzka(true);
    const rezultat = await login(email, parol);
    setZagruzka(false);

    if (rezultat.success) {
      navigate('/products');
    } else {
      setOshibka(rezultat.error);
    }
  };

  return (
    <div className="login-page-container" style={{ backgroundImage: `url(${fon1Image})` }}>
      <div className="login-container">
        <div className="login-card">
          <div>
            <h2 className="login-title">
              Вход в аккаунт
            </h2>
          </div>
          <form className="login-form" onSubmit={vhod}>
            {oshibka && (
              <div className="login-error">
                {oshibka}
              </div>
            )}

            <div className="space-y-4">
              <div className="login-form-group">
                <label htmlFor="email" className="login-label dark">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="login-input dark"
                />
              </div>

              <div className="login-form-group">
                <label htmlFor="password" className="login-label dark">
                  Пароль
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={parol}
                  onChange={(e) => setParol(e.target.value)}
                  className="login-input dark"
                />
              </div>
            </div>

            <div className="flex items-center justify-between mt-4">
              <Link
                to="/forgot-password"
                className="login-forgot-link dark"
              >
                Забыли пароль?
              </Link>
            </div>

            <div className="mt-6">
              <button
                type="submit"
                disabled={zagruzka}
                className="login-submit-button"
              >
                {zagruzka ? 'Вход...' : 'Войти'}
              </button>
            </div>

            <div className="login-register-link mt-4">
              <span className="login-register-text dark">
                Нет аккаунта?{' '}
                <Link to="/register" className="login-register-link-text dark">
                  Зарегистрироваться
                </Link>
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;

