import bcrypt from 'bcryptjs'; //! скрипт для генерации хеша пароля bcrypt

const password = 'admin123'; //! измените на нужный пароль

bcrypt.hash(password, 10).then(hash => {
  console.log(`
INSERT INTO users (full_name, email, password_hash, phone, default_address, role_id)
VALUES (
  'Администратор',
  'admin@admin.com',
  '${hash}',
  '+7 (999) 999-99-99',
  'Адрес администратора',
  (SELECT id FROM roles WHERE name = 'admin')
)
ON CONFLICT (email) DO UPDATE
SET 
  password_hash = EXCLUDED.password_hash,
  role_id = (SELECT id FROM roles WHERE name = 'admin');
  `);
  process.exit(0);
});

