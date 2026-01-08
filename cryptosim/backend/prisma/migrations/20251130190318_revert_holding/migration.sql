/*
  Warnings:

  - You are about to drop the column `avgCost` on the `Holding` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Holding` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Holding` table. All the data in the column will be lost.
  - Added the required column `priceAtPurchase` to the `Holding` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Holding" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "dateBought" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "priceAtPurchase" DECIMAL NOT NULL,
    "quantity" REAL NOT NULL,
    "symbol" TEXT NOT NULL,
    "userID" INTEGER NOT NULL,
    CONSTRAINT "Holding_userID_fkey" FOREIGN KEY ("userID") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Holding" ("id", "quantity", "symbol", "userID") SELECT "id", "quantity", "symbol", "userID" FROM "Holding";
DROP TABLE "Holding";
ALTER TABLE "new_Holding" RENAME TO "Holding";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
