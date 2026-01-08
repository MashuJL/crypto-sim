-- CreateTable
CREATE TABLE "UserLayout" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userID" INTEGER NOT NULL,
    CONSTRAINT "UserLayout_userID_fkey" FOREIGN KEY ("userID") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Layout" (
    "currency" TEXT NOT NULL,
    "layoutID" INTEGER NOT NULL,

    PRIMARY KEY ("layoutID", "currency"),
    CONSTRAINT "Layout_layoutID_fkey" FOREIGN KEY ("layoutID") REFERENCES "UserLayout" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "UserLayout_userID_key" ON "UserLayout"("userID");
