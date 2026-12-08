CREATE DATABASE IF NOT EXISTS smartlearn_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smartlearn_ai;

-- Tables are automatically created by SQLAlchemy on FastAPI startup via Base.metadata.create_all(bind=engine).
-- Ensure the MySQL user configured in backend/.env DATABASE_URL has privileges on `smartlearn_ai`.
