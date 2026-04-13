# Environment Variable Debugging

## Which .env File is Being Used?

The app loads `.env` from the **server directory** (`/var/www/html/chat_bot/server/.env`).

**How it works:**
1. `src/config/env.ts` calls `dotenv.config()`
2. `dotenv` looks for `.env` in the current working directory
3. When you run `npm run dev`, it runs from the server directory
4. So it loads `/var/www/html/chat_bot/server/.env`

## Current Issue

Your `.env` file has **placeholder credentials**:
```
DATABASE_URL="postgresql://user:password@localhost:5432/chatbot_db?schema=public"
```

These are not real credentials! You need to update them with your actual PostgreSQL credentials.

## How to Fix

### Option 1: Update .env with Real Credentials

Edit `/var/www/html/chat_bot/server/.env`:

```bash
DATABASE_URL="postgresql://YOUR_USERNAME:YOUR_PASSWORD@localhost:5432/YOUR_DATABASE?schema=public"
```

**Example:**
```bash
DATABASE_URL="postgresql://postgres:mypassword@localhost:5432/chatbot_db?schema=public"
```

### Option 2: Use Docker Compose (Easiest)

If you have Docker, use the provided `docker-compose.yml`:

```bash
cd server
docker-compose up -d postgres
```

This will:
- Start PostgreSQL
- Create database `chatbot_db`
- Use credentials from docker-compose.yml

Then update `.env`:
```bash
DATABASE_URL="postgresql://chatbot_user:chatbot_password@localhost:5432/chatbot_db?schema=public"
```

### Option 3: Create Database Manually

1. **Connect to PostgreSQL:**
   ```bash
   sudo -u postgres psql
   ```

2. **Create database and user:**
   ```sql
   CREATE DATABASE chatbot_db;
   CREATE USER chatbot_user WITH PASSWORD 'your_password';
   GRANT ALL PRIVILEGES ON DATABASE chatbot_db TO chatbot_user;
   \q
   ```

3. **Update .env:**
   ```bash
   DATABASE_URL="postgresql://chatbot_user:your_password@localhost:5432/chatbot_db?schema=public"
   ```

## Verify .env is Loading

Add this to see what's being loaded:

```typescript
// In src/config/env.ts, add after dotenv.config():
console.log('DATABASE_URL loaded:', process.env.DATABASE_URL?.replace(/:[^:@]+@/, ':****@'));
```

## Common Issues

### Issue 1: Wrong Directory
**Problem:** Running from wrong directory
**Solution:** Always run from `server/` directory:
```bash
cd server
npm run dev
```

### Issue 2: .env File Not Found
**Problem:** `.env` doesn't exist
**Solution:** Copy from example:
```bash
cp .env.example .env
# Then edit .env with real values
```

### Issue 3: Wrong Credentials
**Problem:** Database user/password incorrect
**Solution:** Check PostgreSQL credentials:
```bash
sudo -u postgres psql -c "\du"  # List users
```

### Issue 4: Database Doesn't Exist
**Problem:** Database name doesn't exist
**Solution:** Create it:
```bash
sudo -u postgres createdb chatbot_db
```

## Quick Test

Test your database connection:

```bash
# Test connection
psql "postgresql://user:password@localhost:5432/chatbot_db"

# If it connects, credentials are correct!
```

## Environment Variable Priority

1. **System environment variables** (highest priority)
2. **`.env` file** in server directory
3. **Default values** in env.ts (lowest priority)

## Debug Commands

```bash
# Check if .env exists
ls -la server/.env

# View .env (masked password)
grep DATABASE_URL server/.env | sed 's/:[^:@]*@/:****@/'

# Test database connection
psql "$(grep DATABASE_URL server/.env | cut -d'=' -f2 | tr -d '"')"
```
