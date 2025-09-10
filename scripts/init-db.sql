-- Database initialization script
-- This script will be run when the PostgreSQL container starts for the first time

-- Create the database if it doesn't exist
-- Note: This is handled by the POSTGRES_DB environment variable in docker-compose

-- You can add any additional database setup here
-- For example, creating extensions, additional users, etc.

-- Create extensions if needed
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- The actual table creation will be handled by Alembic migrations
