# Practical Example: Creating a "Products" Table

## Step 1: Add Model to Schema

Edit `prisma/schema.prisma` and add:

```prisma
model Product {
  id          String   @id @default(uuid())
  name        String
  description String?
  price       Float
  stock       Int      @default(0)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("products")
}
```

## Step 2: Create Migration

```bash
cd server
npm run db:migrate
```

When prompted, enter migration name:
```
Migration name: add_products_table
```

## Step 3: Generate Prisma Client

```bash
npm run db:generate
```

## Step 4: Use in Your Code

```typescript
import prisma from '@/config/database';

// Create product
const product = await prisma.product.create({
  data: {
    name: 'Laptop',
    description: 'Gaming laptop',
    price: 1299.99,
    stock: 10,
  },
});

// Get all products
const products = await prisma.product.findMany();

// Update product
const updated = await prisma.product.update({
  where: { id: product.id },
  data: { stock: 5 },
});
```

## Step 5: Share with Others

**What to commit:**
- `prisma/schema.prisma` (updated)
- `prisma/migrations/` (new migration folder)

**What others do:**
```bash
git pull
npm install
npm run db:migrate
npm run db:generate
```

Done! They now have the same table. ✅
