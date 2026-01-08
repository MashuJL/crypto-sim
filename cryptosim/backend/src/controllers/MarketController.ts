import { PrismaClient } from "@prisma/client";
import { AccountController } from "./AccountController";
import { Currency } from "@cryptosim/shared";

type PriceCacheEntry = { price: number; timestamp: number };

export class MarketController {
  private priceCache: Record<string, PriceCacheEntry> = {};
  private cacheTTL = 15_000; // 15 seconds

  constructor(private prisma: PrismaClient, private accountController: AccountController) {}

  public async getPrice(symbol: Currency): Promise<number> {
    const key = symbol.toUpperCase();
    const now = Date.now();

    const cached = this.priceCache[key];
    if (cached && now - cached.timestamp < this.cacheTTL) return cached.price;

    try {
      const res = await fetch(`https://api.coinbase.com/v2/prices/${key}-USD/spot`);
      const data = await res.json();
      const price = parseFloat(data.data.amount);
      if (isNaN(price)) throw new Error("Invalid price data from API");
      this.priceCache[key] = { price, timestamp: now };
      return price;
    } catch (error: any) {
      throw new Error(`Failed to fetch price for ${symbol}: ${error.message}`);
    }
  }

  public async buy(userId: number, symbol: Currency, amountUSD: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");
    
    //Makes sure the user doesnt enter a value like $10.501
    amountUSD = amountUSD * 100;
    amountUSD = Math.round(amountUSD);
    amountUSD /= 100;

    const price = await this.getPrice(symbol);
    const quantity = parseFloat((amountUSD / price).toFixed(8));

    if(user.balance < amountUSD)
      throw new Error("Insufficient funds");

    await this.prisma.user.update({
      where: { id: userId },
      data: { balance: { decrement: amountUSD } },
    });

    await this.prisma.holding.create({
      data: {
        priceAtPurchase: price,
        quantity: quantity,
        symbol: symbol,
        userID: userId
      }
    });

    // Create transaction record
    await this.prisma.transaction.create({
      data: {
        userId: userId,
        type: "BUY",
        symbol: symbol,
        quantity: quantity,
        price: price,
        total: amountUSD,
        costBasis: amountUSD,
      }
    });

    return { message: `Bought ${quantity} ${symbol} for $${amountUSD}` };
  }

  public async sell(holdingID: number, amount: number) {
    const holding = await this.prisma.holding.findUnique({ where: { id: holdingID } });
    if(!holding) throw new Error("Holding does not exist");

    const price = await this.getPrice(holding.symbol as Currency);
    const amountUSD = parseFloat((amount * price).toFixed(8));

    if (holding.quantity < amount) throw new Error("Not enough crypto to sell");

    await this.prisma.user.update({
      where: { id: holding.userID },
      data: { balance: { increment: amountUSD } },
    });

    if(holding.quantity - amount <= 0){
      await this.prisma.holding.delete({
        where: { id: holding.id }
      });
    } else {
      await this.prisma.holding.update({
        where: { id: holding.id },
        data: { quantity: { decrement: amount } },
      });
    }

    // Create transaction record
    await this.prisma.transaction.create({
      data: {
        userId: holding.userID,
        type: "SELL",
        symbol: holding.symbol,
        quantity: amount,
        price: price,
        total: amountUSD,
        costBasis: Number((holding.priceAtPurchase as unknown as number) * amount),
      }
    });

    return { message: `Sold ${amount} ${holding.symbol} for $${amountUSD}` };
  }

  public async exchangeCrypto(holdingID: number, amount: number, newSymbol: Currency) {
    const holding = await this.prisma.holding.findUnique({ where: { id: holdingID } });
    if(!holding) throw new Error("Holding does not exist");

    const oldSymbol = holding.symbol as Currency;
    const oldCurrencyPrice = await this.getPrice(oldSymbol);

    let amountUSD = parseFloat((amount * oldCurrencyPrice).toFixed(8));
    amountUSD = amountUSD * 100;
    amountUSD = Math.round(amountUSD);
    amountUSD /= 100;

    const newCurrencyPrice = await this.getPrice(newSymbol);
    const newQuantity = parseFloat((amountUSD / newCurrencyPrice).toFixed(8));

    try {
      await this.sell(holding.id, amountUSD);
      await this.buy(holding.userID, newSymbol, amountUSD);
    } catch(e){
      console.error(e);
    }

    return{ message: `Exchanged ${amount} ${oldSymbol} for ${newQuantity} ${newSymbol}`};
  }
}