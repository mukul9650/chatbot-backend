/*
  Warnings:

  - You are about to drop the column `role` on the `admin_users` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `admin_users` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `audit_logs` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `sessions` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `tenant_users` table. All the data in the column will be lost.
  - You are about to drop the column `assignedAt` on the `user_roles` table. All the data in the column will be lost.
  - You are about to drop the column `assignedBy` on the `user_roles` table. All the data in the column will be lost.
  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[email]` on the table `admin_users` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tenantId,email]` on the table `tenant_users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `email` to the `admin_users` table without a default value. This is not possible if the table is not empty.
  - Added the required column `password` to the `admin_users` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `role_permissions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `email` to the `tenant_users` table without a default value. This is not possible if the table is not empty.
  - Added the required column `password` to the `tenant_users` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `tenant_users` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `user_roles` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "admin_users" DROP CONSTRAINT "admin_users_userId_fkey";

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_userId_fkey";

-- DropForeignKey
ALTER TABLE "invitations" DROP CONSTRAINT "invitations_roleId_fkey";

-- DropForeignKey
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_userId_fkey";

-- DropForeignKey
ALTER TABLE "tenant_users" DROP CONSTRAINT "tenant_users_userId_fkey";

-- DropIndex
DROP INDEX "admin_users_role_idx";

-- DropIndex
DROP INDEX "admin_users_userId_idx";

-- DropIndex
DROP INDEX "admin_users_userId_key";

-- DropIndex
DROP INDEX "audit_logs_userId_idx";

-- DropIndex
DROP INDEX "sessions_userId_idx";

-- DropIndex
DROP INDEX "tenant_users_tenantId_userId_key";

-- DropIndex
DROP INDEX "tenant_users_userId_idx";

-- AlterTable
ALTER TABLE "admin_users" DROP COLUMN "role",
DROP COLUMN "userId",
ADD COLUMN     "avatar" TEXT,
ADD COLUMN     "backendRoleId" UUID,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "department" TEXT,
ADD COLUMN     "designation" TEXT,
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "name" TEXT,
ADD COLUMN     "password" TEXT NOT NULL,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "audit_logs" DROP COLUMN "userId",
ADD COLUMN     "adminUserId" UUID,
ADD COLUMN     "tenantUserId" UUID;

-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "backendRoleId" UUID,
ALTER COLUMN "roleId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "role_permissions" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "sessions" DROP COLUMN "userId",
ADD COLUMN     "adminUserId" UUID,
ADD COLUMN     "tenantUserId" UUID;

-- AlterTable
ALTER TABLE "tenant_users" DROP COLUMN "userId",
ADD COLUMN     "avatar" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "department" TEXT,
ADD COLUMN     "designation" TEXT,
ADD COLUMN     "email" TEXT NOT NULL,
ADD COLUMN     "emailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "name" TEXT,
ADD COLUMN     "password" TEXT NOT NULL,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "settings" JSONB,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "user_roles" DROP COLUMN "assignedAt",
DROP COLUMN "assignedBy",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- DropTable
DROP TABLE "users";

-- CreateTable
CREATE TABLE "backend_roles" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "backend_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "backend_role_permissions" (
    "id" UUID NOT NULL,
    "backendRoleId" UUID NOT NULL,
    "permissionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backend_role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "backend_roles_name_key" ON "backend_roles"("name");

-- CreateIndex
CREATE INDEX "backend_role_permissions_backendRoleId_idx" ON "backend_role_permissions"("backendRoleId");

-- CreateIndex
CREATE INDEX "backend_role_permissions_permissionId_idx" ON "backend_role_permissions"("permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "backend_role_permissions_backendRoleId_permissionId_key" ON "backend_role_permissions"("backendRoleId", "permissionId");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "admin_users_email_idx" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "admin_users_backendRoleId_idx" ON "admin_users"("backendRoleId");

-- CreateIndex
CREATE INDEX "audit_logs_tenantUserId_idx" ON "audit_logs"("tenantUserId");

-- CreateIndex
CREATE INDEX "audit_logs_adminUserId_idx" ON "audit_logs"("adminUserId");

-- CreateIndex
CREATE INDEX "sessions_tenantUserId_idx" ON "sessions"("tenantUserId");

-- CreateIndex
CREATE INDEX "sessions_adminUserId_idx" ON "sessions"("adminUserId");

-- CreateIndex
CREATE INDEX "tenant_users_email_idx" ON "tenant_users"("email");

-- CreateIndex
CREATE INDEX "tenant_users_isActive_idx" ON "tenant_users"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_users_tenantId_email_key" ON "tenant_users"("tenantId", "email");

-- AddForeignKey
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_backendRoleId_fkey" FOREIGN KEY ("backendRoleId") REFERENCES "backend_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backend_role_permissions" ADD CONSTRAINT "backend_role_permissions_backendRoleId_fkey" FOREIGN KEY ("backendRoleId") REFERENCES "backend_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backend_role_permissions" ADD CONSTRAINT "backend_role_permissions_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_tenantUserId_fkey" FOREIGN KEY ("tenantUserId") REFERENCES "tenant_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_backendRoleId_fkey" FOREIGN KEY ("backendRoleId") REFERENCES "backend_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_tenantUserId_fkey" FOREIGN KEY ("tenantUserId") REFERENCES "tenant_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
