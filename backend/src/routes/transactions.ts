import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { AccountController } from "../controllers/AccountController";
import { AuthenticatedRequest, createRequireAuthMiddleware } from "../middleware/requireAuth";

export function createTransactionsRouter(prisma: PrismaClient, accountController: AccountController) {
  const router = Router();
  const requireAuth = createRequireAuthMiddleware(accountController);

  // Get user's transactions
  router.get("/", requireAuth, async (req, res) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const transactions = await prisma.transaction.findMany({
        where: { userId: authReq.user.id },
        orderBy: { timestamp: 'desc' },
      });
      res.json(transactions);
    } catch (error: any) {
      console.error("Transaction fetch error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
}