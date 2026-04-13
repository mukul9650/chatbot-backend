# Complete Explanation Guide

This document explains all the tools, concepts, and code in this project.

---

## 📚 Part 1: Development Tools Explained

### 1. **Prisma** - Database ORM (Object-Relational Mapping)

**What is Prisma?**
Prisma is a modern database toolkit that makes working with databases easier and safer. Instead of writing raw SQL queries, you write TypeScript code, and Prisma handles the database operations.

**Why use Prisma?**
- ✅ Type-safe database queries (TypeScript knows what data you're getting)
- ✅ Auto-completion in your IDE
- ✅ Migrations (version control for your database structure)
- ✅ Works with PostgreSQL, MySQL, SQLite, etc.

**How it works:**
1. You define your database structure in `schema.prisma` (like a blueprint)
2. Prisma generates TypeScript code based on your schema
3. You use that generated code to interact with your database

**Key Files:**
- `prisma/schema.prisma` - Defines your database structure
- `prisma/seed.ts` - Script to populate database with initial data

**Common Commands:**
```bash
npm run db:generate    # Generate TypeScript code from schema
npm run db:migrate     # Apply schema changes to database
npm run db:studio     # Open visual database browser
npm run db:seed       # Run seed script to add test data
```

---

### 2. **ESLint** - Code Quality Checker

**What is ESLint?**
ESLint is a tool that analyzes your code to find problems, bugs, and style issues. It's like a spell-checker for code.

**What it does:**
- Finds potential bugs (like using undefined variables)
- Enforces coding standards
- Catches common mistakes before they cause problems
- Can automatically fix some issues

**Configuration File: `.eslintrc.json`**

Let's break down the configuration:

```json
{
  "parser": "@typescript-eslint/parser",
  // This tells ESLint to use TypeScript parser (to understand TS syntax)
  
  "extends": [
    "eslint:recommended",              // Use recommended rules
    "plugin:@typescript-eslint/recommended",  // TypeScript-specific rules
    "plugin:prettier/recommended"      // Integrate with Prettier
  ],
  
  "rules": {
    "@typescript-eslint/no-explicit-any": "warn",
    // Warns if you use 'any' type (defeats TypeScript's purpose)
    
    "no-console": ["warn", { "allow": ["warn", "error"] }]
    // Warns if you use console.log (but allows console.warn/error)
  }
}
```

**Common Commands:**
```bash
npm run lint        # Check for errors
npm run lint:fix    # Automatically fix what can be fixed
```

---

### 3. **Prettier** - Code Formatter

**What is Prettier?**
Prettier automatically formats your code to have consistent style. It's like auto-formatting in Word, but for code.

**Why use it?**
- Everyone's code looks the same (no arguments about spacing, quotes, etc.)
- Saves time (no manual formatting)
- Makes code reviews easier

**Configuration File: `.prettierrc`**

```json
{
  "semi": true,              // Use semicolons at end of lines
  "singleQuote": true,       // Use single quotes instead of double
  "printWidth": 100,         // Wrap lines at 100 characters
  "tabWidth": 2,             // Use 2 spaces for indentation
  "trailingComma": "es5"     // Add trailing commas where valid in ES5
}
```

**Common Commands:**
```bash
npm run format        # Format all files
npm run format:check  # Check if files are formatted (for CI/CD)
```

---

### 4. **Jest** - Testing Framework

**What is Jest?**
Jest is a testing framework that lets you write tests to verify your code works correctly.

**Why test?**
- Catch bugs before users do
- Refactor code with confidence
- Document how code should work
- Prevent regressions (old bugs coming back)

**Configuration File: `jest.config.js`**

```javascript
{
  preset: 'ts-jest',           // Use TypeScript preset
  testEnvironment: 'node',      // For Node.js (not browser)
  testMatch: ['**/*.test.ts'], // Find test files
  collectCoverageFrom: [...],  // Which files to check coverage for
}
```

**How to write tests:**
```typescript
// Example: auth.service.test.ts
describe('AuthService', () => {
  it('should register a new user', async () => {
    const result = await authService.register({
      email: 'test@example.com',
      password: 'Test123!'
    });
    expect(result.user.email).toBe('test@example.com');
  });
});
```

**Common Commands:**
```bash
npm test              # Run all tests
npm run test:watch    # Run tests in watch mode (auto-rerun on changes)
npm run test:coverage # Show which code is tested
```

---

## 📁 Part 2: Project Structure Explained

### Directory Layout

```
server/
├── src/                    # Source code
│   ├── config/             # Configuration files
│   ├── controllers/        # Request handlers (what to do when API is called)
│   ├── middleware/          # Functions that run before/after requests
│   ├── routes/             # API endpoint definitions
│   ├── services/           # Business logic (the actual work)
│   ├── utils/              # Helper functions
│   ├── types/              # TypeScript type definitions
│   ├── app.ts              # Express app setup
│   └── server.ts           # Server entry point
├── prisma/                 # Database schema and migrations
├── logs/                   # Application logs
└── dist/                   # Compiled JavaScript (after build)
```

---

## 📄 Part 3: File-by-File Explanation

### **`package.json`** - Project Configuration

This file defines:
- **Dependencies**: Libraries your app needs to run
- **Dev Dependencies**: Tools needed only during development
- **Scripts**: Shortcuts for common commands

**Key Scripts Explained:**
```json
{
  "dev": "tsx watch src/server.ts",
  // Run server in development mode with auto-reload
  
  "build": "tsc",
  // Compile TypeScript to JavaScript
  
  "start": "node dist/server.js",
  // Run the compiled server
  
  "lint": "eslint src --ext .ts",
  // Check code quality
  
  "test": "jest",
  // Run tests
}
```

---

### **`prisma/schema.prisma`** - Database Schema

This file defines your database structure. Let's break it down:

```prisma
// Generator: Creates TypeScript code for database access
generator client {
  provider = "prisma-client-js"
}

// Database connection
datasource db {
  provider = "postgresql"    // Database type
  url      = env("DATABASE_URL")  // Connection string from .env
}

// Enum: A list of allowed values
enum UserRole {
  USER
  ADMIN
  MODERATOR
}

// Model: A database table
model User {
  id        String   @id @default(uuid())
  // @id = primary key, @default(uuid()) = auto-generate UUID
  
  email     String   @unique
  // @unique = no two users can have same email
  
  password  String
  name      String?  // ? = optional field
  
  role      UserRole @default(USER)
  // Default role is USER
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  // Auto-managed timestamps
  
  chats     Chat[]   // One user can have many chats
  messages  Message[] // One user can have many messages
  
  @@map("users")  // Table name in database
}
```

**Relations Explained:**
- `User` has many `Chat`s (one-to-many)
- `Chat` has many `Message`s (one-to-many)
- `Message` belongs to one `Chat` and optionally one `User`

---

### **`src/config/env.ts`** - Environment Variables

**What it does:**
- Loads environment variables from `.env` file
- Validates that all required variables are present
- Provides type-safe access to environment variables

**How it works:**
```typescript
// 1. Define schema (what variables are required)
const envSchema = z.object({
  PORT: z.string().transform(Number).default('3000'),
  // Must be a string, convert to number, default to '3000'
  
  JWT_SECRET: z.string().min(32, 'Must be at least 32 characters'),
  // Must be string with minimum 32 characters
});

// 2. Validate process.env against schema
env = envSchema.parse(process.env);

// 3. If validation fails, show errors and exit
// If successful, export validated env
```

**Why validate?**
- Catches missing configuration early
- Prevents runtime errors from bad config
- Documents what environment variables are needed

---

### **`src/config/database.ts`** - Database Connection

**What it does:**
- Creates a Prisma client instance
- Handles database connection/disconnection
- Sets up graceful shutdown

**Key Parts:**
```typescript
// Create Prisma client
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['query', 'info', 'warn', 'error']  // Log everything in dev
    : ['error']  // Only errors in production
});

// Graceful shutdown: Close DB connection when app stops
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
```

**Usage:**
```typescript
// In any file, import and use:
import prisma from '@/config/database';

const user = await prisma.user.findUnique({
  where: { email: 'test@example.com' }
});
```

---

### **`src/app.ts`** - Express Application Setup

**What it does:**
- Creates and configures the Express app
- Sets up all middleware (security, logging, etc.)
- Registers routes
- Sets up error handling

**Middleware Explained (in order):**

1. **Helmet** - Security headers
   ```typescript
   app.use(helmet());
   // Adds security headers to prevent common attacks
   ```

2. **CORS** - Cross-Origin Resource Sharing
   ```typescript
   app.use(cors({ origin: env.CORS_ORIGIN }));
   // Allows frontend (Angular) to make requests
   ```

3. **Body Parsing** - Parse JSON/URL-encoded requests
   ```typescript
   app.use(express.json({ limit: '10mb' }));
   // Converts JSON request body to JavaScript object
   ```

4. **Compression** - Compress responses
   ```typescript
   app.use(compression());
   // Reduces response size (faster loading)
   ```

5. **Morgan** - HTTP request logging
   ```typescript
   app.use(morgan('dev'));
   // Logs: GET /api/users 200 15ms
   ```

6. **Rate Limiting** - Prevent abuse
   ```typescript
   app.use('/api', apiLimiter);
   // Limits requests per IP address
   ```

7. **Routes** - API endpoints
   ```typescript
   app.use(routes);
   // All your API routes go here
   ```

8. **Error Handler** - Catch all errors
   ```typescript
   app.use(errorHandler);
   // Must be last - catches any errors
   ```

---

### **`src/server.ts`** - Server Entry Point

**What it does:**
- Starts the HTTP server
- Handles graceful shutdown
- Catches unhandled errors

**Key Parts:**

```typescript
// Create app and start server
const app = createApp();
const server = app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
});

// Graceful shutdown: Close server properly when stopped
const gracefulShutdown = (signal: string) => {
  server.close(() => {
    process.exit(0);  // Exit cleanly
  });
};

// Listen for shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));  // Ctrl+C
```

**Why graceful shutdown?**
- Closes database connections properly
- Finishes processing current requests
- Prevents data corruption

---

### **`src/middleware/auth.ts`** - Authentication Middleware

**What it does:**
- Verifies JWT tokens in requests
- Extracts user information from tokens
- Checks user permissions

**How JWT works:**
1. User logs in → Server creates a token (signed with secret)
2. Client sends token in `Authorization: Bearer <token>` header
3. Server verifies token signature
4. If valid, extract user info and continue

**Code Breakdown:**

```typescript
export const authenticate = async (req, res, next) => {
  // 1. Get token from header
  const authHeader = req.headers.authorization;
  // Format: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  
  // 2. Extract token (remove "Bearer " prefix)
  const token = authHeader.substring(7);
  
  // 3. Verify token (throws error if invalid)
  const decoded = jwt.verify(token, env.JWT_SECRET);
  
  // 4. Add user info to request object
  req.user = {
    id: decoded.id,
    email: decoded.email,
    role: decoded.role
  };
  
  // 5. Continue to next middleware/route
  next();
};
```

**Usage in routes:**
```typescript
router.get('/protected', authenticate, (req, res) => {
  // req.user is now available
  res.json({ user: req.user });
});
```

**Authorization (role-based):**
```typescript
export const authorize = (...roles: string[]) => {
  return (req, res, next) => {
    if (!req.user.role || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
};

// Usage: Only admins can access
router.delete('/users/:id', authenticate, authorize('ADMIN'), deleteUser);
```

---

### **`src/services/auth.service.ts`** - Authentication Business Logic

**What it does:**
- Handles user registration
- Handles user login
- Manages JWT tokens
- Password hashing

**Key Concepts:**

**1. Password Hashing:**
```typescript
// NEVER store passwords in plain text!
const hashedPassword = await bcrypt.hash(password, 12);
// "MyPassword123" → "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5..."

// When logging in, compare:
const isValid = await bcrypt.compare(password, hashedPassword);
```

**2. User Registration Flow:**
```typescript
async register(data) {
  // 1. Check if user exists
  const existing = await prisma.user.findUnique({
    where: { email: data.email }
  });
  if (existing) throw new ConflictError('User exists');
  
  // 2. Hash password
  const hashed = await bcrypt.hash(data.password, 12);
  
  // 3. Create user in database
  const user = await prisma.user.create({
    data: { email, password: hashed, name }
  });
  
  // 4. Generate JWT tokens
  const tokens = this.generateTokens({ id: user.id, email: user.email });
  
  // 5. Return user + tokens
  return { user, ...tokens };
}
```

**3. User Login Flow:**
```typescript
async login(data) {
  // 1. Find user by email
  const user = await prisma.user.findUnique({
    where: { email: data.email }
  });
  if (!user) throw new UnauthorizedError('Invalid credentials');
  
  // 2. Verify password
  const isValid = await bcrypt.compare(data.password, user.password);
  if (!isValid) throw new UnauthorizedError('Invalid credentials');
  
  // 3. Generate tokens
  const tokens = this.generateTokens({ id: user.id, email: user.email });
  
  // 4. Return user + tokens
  return { user, ...tokens };
}
```

**4. Token Generation:**
```typescript
private generateTokens(payload) {
  // Access token: Short-lived (7 days), used for API requests
  const accessToken = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: '7d'
  });
  
  // Refresh token: Long-lived (30 days), used to get new access token
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: '30d'
  });
  
  return { accessToken, refreshToken };
}
```

---

### **`src/utils/errors.ts`** - Custom Error Classes

**What it does:**
- Defines custom error types
- Makes error handling consistent
- Provides HTTP status codes

**Why custom errors?**
```typescript
// Instead of:
throw new Error('User not found');  // Generic, no status code

// We use:
throw new NotFoundError('User not found');  // Specific, has status code
```

**Error Classes:**
```typescript
class AppError extends Error {
  statusCode: number;  // HTTP status code (404, 500, etc.)
  isOperational: boolean;  // Expected error (not a bug)
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);  // Status code 404
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401);  // Status code 401
  }
}
```

**Usage:**
```typescript
if (!user) {
  throw new NotFoundError('User not found');
}
// Error handler will catch this and send: { error: "User not found" } with status 404
```

---

### **`src/utils/logger.ts`** - Logging System

**What it does:**
- Logs application events (info, warnings, errors)
- Writes logs to files
- Formats logs for readability

**Log Levels:**
- `error` - Something went wrong
- `warn` - Warning (not critical)
- `info` - General information
- `debug` - Detailed debugging info

**Configuration:**
```typescript
const logger = winston.createLogger({
  level: env.LOG_LEVEL,  // Only log this level and above
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console()  // Also log to console
  ]
});
```

**Usage:**
```typescript
logger.info('User logged in', { userId: '123' });
logger.error('Database connection failed', { error });
logger.warn('Rate limit approaching', { ip: '192.168.1.1' });
```

---

### **`src/utils/response.ts`** - Response Helpers

**What it does:**
- Standardizes API responses
- Makes responses consistent across the app

**Response Format:**
```typescript
// Success response
{
  "success": true,
  "message": "User created successfully",
  "data": { id: "123", email: "user@example.com" },
  "timestamp": "2024-01-01T00:00:00.000Z"
}

// Error response
{
  "success": false,
  "error": "User not found",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

**Usage:**
```typescript
// Instead of:
res.status(200).json({ user });

// We use:
sendSuccess(res, user, 'User retrieved successfully');
```

---

## 🔄 Part 4: Request Flow

Here's how a request flows through the application:

```
1. Client sends request
   ↓
2. Express receives request
   ↓
3. Middleware runs (in order):
   - Helmet (security)
   - CORS (allow cross-origin)
   - Body parser (parse JSON)
   - Compression
   - Morgan (logging)
   - Rate limiter
   ↓
4. Routes match request
   ↓
5. Route middleware (if any):
   - authenticate (verify JWT)
   - authorize (check permissions)
   - validate (validate input)
   ↓
6. Controller handles request
   ↓
7. Controller calls Service
   ↓
8. Service uses Prisma to query database
   ↓
9. Service returns data to Controller
   ↓
10. Controller uses response helper to send response
   ↓
11. Error handler catches any errors
   ↓
12. Response sent to client
```

**Example: User Registration**

```
POST /api/v1/auth/register
Body: { email: "user@example.com", password: "Password123" }

1. Request hits app.ts middleware
2. Routes to auth.routes.ts → register route
3. auth.controller.ts → register method
4. Runs validation middleware (checks email format, password strength)
5. Calls auth.service.ts → register method
6. Service checks if user exists (Prisma query)
7. Service hashes password (bcrypt)
8. Service creates user (Prisma create)
9. Service generates JWT tokens
10. Returns { user, accessToken, refreshToken }
11. Controller sends success response
12. Client receives response
```

---

## 🎯 Part 5: Key Concepts

### **Middleware**
Functions that run between receiving a request and sending a response. They can:
- Modify the request/response
- End the request-response cycle
- Call the next middleware

### **Service Layer Pattern**
Separates business logic from request handling:
- **Controllers**: Handle HTTP requests/responses
- **Services**: Contain business logic
- **Models/Database**: Data access

### **Dependency Injection**
Passing dependencies (like database, logger) to functions instead of creating them inside. Makes code testable and flexible.

### **Type Safety**
TypeScript ensures you use the correct data types. Prevents bugs like:
```typescript
// TypeScript catches this:
const user = await prisma.user.findUnique({ where: { emial: '...' } });
// Error: 'emial' doesn't exist, should be 'email'
```

---

## 📝 Summary

**Tools:**
- **Prisma**: Database toolkit (type-safe queries)
- **ESLint**: Code quality checker
- **Prettier**: Code formatter
- **Jest**: Testing framework

**Architecture:**
- **Layered**: Routes → Controllers → Services → Database
- **Middleware**: Security, logging, validation
- **Error Handling**: Centralized, consistent
- **Type Safety**: TypeScript throughout

**Best Practices:**
- ✅ Environment variable validation
- ✅ Password hashing (never plain text)
- ✅ JWT authentication
- ✅ Rate limiting
- ✅ Error handling
- ✅ Logging
- ✅ Graceful shutdown

This structure makes the codebase:
- **Maintainable**: Easy to find and change code
- **Scalable**: Easy to add new features
- **Testable**: Easy to write tests
- **Secure**: Built-in security measures
- **Type-safe**: Catches errors at compile time
