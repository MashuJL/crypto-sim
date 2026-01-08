import { Router, Request, Response } from "express";
import { MarketController } from "../controllers/MarketController";
import { AccountController } from "../controllers/AccountController";
import { AuthenticatedRequest, createRequireAuthMiddleware } from "../middleware/requireAuth";
import { Currency } from "@cryptosim/shared";

interface MarketSellRequestBody{
  holdingID: number;
  amount: number;
}

interface MarketBuyRequestBody{
  symbol: Currency;
  amount: number;
  buyingUSD: boolean;
}

interface MarketExchangeRequestBody{
  holdingID: number;
  newSymbol: Currency;
  amount: number;
}

export function createMarketRouter(marketController: MarketController, accountController: AccountController) {
  const router = Router();
  const requireAuth = createRequireAuthMiddleware(accountController);

  // Buy crypto
  router.post("/buy", requireAuth, async(req: Request, res: Response) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const { symbol, amount, buyingUSD } = authReq.body as MarketBuyRequestBody;

      if(!symbol) return res.status(400).json({error: "missing symbol"});
      if(!symbol || !amount) return res.status(400).json({ error: "Missing symbol or amount" });

      let amountUSD = buyingUSD ? Number(amount) : (await marketController.getPrice(symbol.toUpperCase() as Currency) * Number(amount));
      if (isNaN(amountUSD) || amountUSD <= 0) return res.status(400).json({ error: "Invalid amount value" });

      const result = await marketController.buy(authReq.user.id, (symbol.toUpperCase() as Currency), amountUSD);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("Buy error:", error);
      const status = error.message.includes("Invalid or expired session") ? 401 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  router.post("/exchange", requireAuth, async(req: Request, res: Response) => {
    try{
      const authReq = req as AuthenticatedRequest;
      const { holdingID, newSymbol, amount } = req.body as MarketExchangeRequestBody;

      if(!holdingID || !newSymbol || amount === undefined) return res.status(400).json({ error: "missing required field"})
      if(isNaN(amount) || amount <= 0) return res.status(400).json({ error: "Invalid amount"})

      const result = await marketController.exchangeCrypto(holdingID, amount, newSymbol);
      res.status(200).json(result);
    }catch (error: any) {
      console.error("Exchange error:", error);
      const status = error.message.includes("Invalid or expired session") ? 401 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  // Sell crypto
  router.post("/sell", requireAuth, async(req: Request, res: Response) => {
    try {
      const authReq = req as AuthenticatedRequest;
      const { holdingID, amount } = authReq.body as MarketSellRequestBody;

      if (!holdingID || !amount) return res.status(400).json({ error: "Missing symbol or amount" });
      if (isNaN(amount) || amount <= 0) return res.status(400).json({ error: "Invalid amount value" });

      const result = await marketController.sell(holdingID, amount);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("Sell error:", error);
      const status = error.message.includes("Invalid or expired session") ? 401 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  // get crypto price
  router.get("/price/:symbol", async(req: Request, res: Response) => {
    try {
      const result = await marketController.getPrice(req.params.symbol as Currency);
      res.status(200).json(result);
    } catch (error: any) {
      console.error("Sell error:", error);
      const status = error.message.includes("Invalid or expired session") ? 401 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  return router;
}