USE db_capsule_letter;

INSERT INTO users (name, email, password, role)
SELECT 'Admin', 'admin@gmail.com', '$2y$10$zalU.iKUC0V/JuBKH4XqUu34fU6j9dP/szKUfZlXAUV/lJMwmeOxq', 'admin'
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'admin@gmail.com'
);
