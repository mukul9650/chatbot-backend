# Chat Bot API Server

A production-ready Node.js backend server built with TypeScript, Express, and Prisma for a SaaS chat bot application.

## Features

- ✅ TypeScript for type safety
- ✅ Express.js with best practices
- ✅ Prisma ORM with PostgreSQL
- ✅ JWT-based authentication
- ✅ Role-based access control (RBAC)
- ✅ Request validation with express-validator
- ✅ Error handling middleware
- ✅ Structured logging with Winston
- ✅ Rate limiting
- ✅ Security middleware (Helmet, CORS)
- ✅ Docker support
- ✅ Environment variable validation
- ✅ Health check endpoints
- ✅ Graceful shutdown

## Project Structure

```
server/
├── src/
│   ├── config/          # Configuration files
│   │   ├── database.ts  # Prisma client setup
│   │   └── env.ts       # Environment variables
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Express middleware
│   │   ├── auth.ts      # Authentication & authorization
│   │   ├── errorHandler.ts
│   │   ├── rateLimiter.ts
│   │   └── validator.ts
│   ├── models/          # Database models (Prisma)
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utility functions
│   │   ├── errors.ts    # Custom error classes
│   │   ├── logger.ts    # Winston logger
│   │   └── response.ts  # Response helpers
│   ├── app.ts           # Express app setup
│   └── server.ts        # Server entry point
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Database seeding
├── logs/                # Application logs
├── dist/                # Compiled JavaScript
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 20+ 
- PostgreSQL 14+
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up the database:
```bash
# Generate Prisma Client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed the database (optional)
npm run db:seed
```

4. Start the development server:
```bash
npm run dev
```

The server will start on `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors
- `npm run format` - Format code with Prettier
- `npm test` - Run tests
- `npm run db:migrate` - Run database migrations
- `npm run db:generate` - Generate Prisma Client
- `npm run db:studio` - Open Prisma Studio
- `npm run db:seed` - Seed the database

## API Endpoints

### Health Check
- `GET /health` - Health check endpoint

### Authentication
- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh access token

## Docker

### Development with Docker Compose

```bash
docker-compose up -d
```

This will start:
- PostgreSQL database
- Redis (for caching)
- API server

### Build Docker Image

```bash
docker build -t chatbot-api .
```

### Run Docker Container

```bash
docker run -p 3000:3000 --env-file .env chatbot-api
```

## Environment Variables

See `.env.example` for all available environment variables.

## Security Best Practices

- ✅ Password hashing with bcrypt
- ✅ JWT token authentication
- ✅ Rate limiting
- ✅ Helmet for security headers
- ✅ CORS configuration
- ✅ Input validation
- ✅ SQL injection prevention (Prisma)
- ✅ Environment variable validation

## Database Schema

The application uses Prisma ORM. See `prisma/schema.prisma` for the database schema.

### Models

- **User**: User accounts with authentication
- **Chat**: Chat sessions
- **Message**: Individual messages in chats

## Error Handling

The API uses a consistent error response format:

```json
{
  "success": false,
  "error": "Error message",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Logging

Logs are written to:
- `logs/error.log` - Error logs only
- `logs/combined.log` - All logs
- Console (in development)

## Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Build the application: `npm run build`
3. Start the server: `npm run start:prod`
4. Ensure all environment variables are set
5. Set up proper logging and monitoring
6. Configure reverse proxy (nginx)
7. Set up SSL/TLS certificates

## License

ISC
