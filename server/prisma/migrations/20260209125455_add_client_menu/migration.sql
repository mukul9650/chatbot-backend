-- CreateTable
CREATE TABLE "client_menus" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "route" TEXT,
    "icon" TEXT,
    "parentId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_menus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "client_menus_name_key" ON "client_menus"("name");

-- CreateIndex
CREATE INDEX "client_menus_parentId_idx" ON "client_menus"("parentId");

-- CreateIndex
CREATE INDEX "client_menus_order_idx" ON "client_menus"("order");

-- AddForeignKey
ALTER TABLE "client_menus" ADD CONSTRAINT "client_menus_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "client_menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;
