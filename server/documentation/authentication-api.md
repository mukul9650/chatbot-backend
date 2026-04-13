# Authentication API Documentation

Base path is versioned via `env.API_VERSION`:

- **Base URL**: `/api/{version}`
- **Current default version**: `v1` (from `server/src/config/env.ts`)

So, by default:

- **Base URL**: `/api/v1`

All endpoints below are under: `/api/v1/auth`

---

## Register (create user + tenant)

- **Method**: `POST`
- **URL**: `/api/v1/auth/register`
- **Rate limit**: Yes (`authLimiter`)

### Request payload

```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "name": "John Doe",
  "tenantName": "Acme Corporation",
  "tenantSlug": "acme-corp"
}
```

### Validation rules

- `email`: required, valid email
- `password`: required, min 8 chars, must include at least 1 uppercase, 1 lowercase, 1 number
- `name`: optional string
- `tenantName`: required string, 2–100 chars
- `tenantSlug`: optional string, must match `^[a-z0-9-]+$`

### Success response (201)

```json
{
  "success": true,
  "message": "User and organization registered successfully",
  "data": {
    "user": {
      "id": "b2b6a3f1-2d59-4f07-8fb8-9f8e7a3c2c10",
      "email": "user@example.com",
      "name": "John Doe",
      "createdAt": "2026-01-15T05:30:00.000Z"
    },
    "tenant": {
      "id": "3e9c0c3d-0c66-4cbe-92a6-78c83b9c2f5b",
      "name": "Acme Corporation",
      "slug": "acme-corp"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Common error responses

- **409 Conflict** (email already exists)

```json
{
  "success": false,
  "message": "User with this email already exists"
}
```

- **409 Conflict** (tenant slug already exists)

```json
{
  "success": false,
  "message": "Organization name is already taken. Please choose a different name."
}
```

- **422 Unprocessable Entity** (validation failed)

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "password", "message": "Password must be at least 8 characters long" }
  ]
}
```

---

## Login

- **Method**: `POST`
- **URL**: `/api/v1/auth/login`
- **Rate limit**: Yes (`authLimiter`)

### Request payload

```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "tenantSlug": "acme-corp"
}
```

Notes:
- `tenantSlug` is optional. If provided, login will select that tenant (by `tenant.slug` or `tenant.subdomain`).
- If not provided, the API selects the first active tenant membership for the user.

### Success response (200)

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "b2b6a3f1-2d59-4f07-8fb8-9f8e7a3c2c10",
      "email": "user@example.com",
      "name": "John Doe",
      "createdAt": "2026-01-15T05:30:00.000Z"
    },
    "tenant": {
      "id": "3e9c0c3d-0c66-4cbe-92a6-78c83b9c2f5b",
      "name": "Acme Corporation",
      "slug": "acme-corp"
    },
    "roles": [
      { "id": "8f1a6c0d-3b9f-4d2d-9f6a-7c2b1a0d9e8f", "name": "Owner" }
    ],
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Common error responses

- **401 Unauthorized** (invalid credentials)

```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

- **401 Unauthorized** (no active tenant membership)

```json
{
  "success": false,
  "message": "No active organization found for this user"
}
```

- **401 Unauthorized** (tenantSlug provided but user not in that tenant)

```json
{
  "success": false,
  "message": "You do not have access to this organization"
}
```

---

## Refresh Token

- **Method**: `POST`
- **URL**: `/api/v1/auth/refresh`

### Request payload

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Success response (200)

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Common error responses

- **401 Unauthorized** (invalid/expired refresh token)

```json
{
  "success": false,
  "message": "Invalid refresh token"
}
```

---

## JWT Payload (what the backend signs)

Access/refresh tokens include (current implementation):

```json
{
  "id": "user-id",
  "email": "user@example.com",
  "tenantId": "tenant-uuid",
  "roleIds": ["role-uuid-1", "role-uuid-2"],
  "iat": 1234567890,
  "exp": 1234569999
}
```

---

## Quick cURL examples

### Register

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email":"user@example.com",
    "password":"SecurePass123",
    "name":"John Doe",
    "tenantName":"Acme Corporation",
    "tenantSlug":"acme-corp"
  }'
```

### Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email":"user@example.com",
    "password":"SecurePass123",
    "tenantSlug":"acme-corp"
  }'
```

### Refresh

```bash
curl -X POST http://localhost:3000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken":"<refresh-token>"
  }'
```

