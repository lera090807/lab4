import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Navbar = () => {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white dark:bg-black shadow-md">
      <div className="container mx-auto px-4 py-3">
        <div className="flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold text-pink-600 dark:text-pink-400">
            VH cosmetics
          </Link>

          <div className="flex items-center gap-4">
            <Link
              to="/products"
              className="text-gray-700 dark:text-gray-200 hover:text-pink-600 dark:hover:text-pink-400"
            >
              Каталог
            </Link>

            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="text-gray-700 dark:text-gray-200 hover:text-pink-600 dark:hover:text-pink-400"
                  >
                    Админ
                  </Link>
                )}
                <Link
                  to="/cart"
                  className="text-gray-700 dark:text-gray-200 hover:text-pink-600 dark:hover:text-pink-400 flex items-center gap-1"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" className="bi bi-cart" viewBox="0 0 16 16">
                    <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .491.592l-1.5 8A.5.5 0 0 1 13 12H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5zM3.102 4l1.313 7h8.17l1.313-7H3.102zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-7 1a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
                  </svg>
                  Корзина
                </Link>
                <Link
                  to="/orders"
                  className="text-gray-700 dark:text-gray-200 hover:text-pink-600 dark:hover:text-pink-400"
                >
                  Мои заказы
                </Link>
                <Link
                  to="/profile"
                  className="text-gray-700 dark:text-gray-200 hover:text-pink-600 dark:hover:text-pink-400"
                >
                  Профиль
                </Link>
                <span className="text-gray-700 dark:text-gray-200">
                  {user?.fullName}
                </span>
                <button
                  onClick={handleLogout}
                  className="bg-pink-600 text-white px-4 py-2 rounded hover:bg-pink-700"
                >
                  Выход
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-gray-700 dark:text-gray-200 hover:text-pink-600 dark:hover:text-pink-400"
                >
                  Вход
                </Link>
                <Link
                  to="/register"
                  className="bg-pink-600 text-white px-4 py-2 rounded hover:bg-pink-700"
                >
                  Регистрация
                </Link>
              </>
            )}

            <button
              onClick={toggleTheme}
              className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 px-3 py-2 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition"
            >
              {darkMode ? 'Светлая' : 'Темная'}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

