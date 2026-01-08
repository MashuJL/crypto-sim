import express from "express";
import { PrismaClient } from "@prisma/client";
import { CryptoDataPoint, Currency } from "@cryptosim/shared";

export function createCryptoRouter(prisma: PrismaClient){
    const router = express.Router();

    router.get("/history/:currency", async (req, res) => {
        // This should return all the crypto history for a specific currency
        let currency = req.params.currency;

        let rawValues = await prisma.cryptoHistory.findMany({
            select: {
                time: true,
                rate: true
            },
            where: {
                currency: currency
            }
        });

        let values: CryptoDataPoint[] = rawValues.map((d: any) => ({
            ...d,
            currency: currency as Currency,
            rate: d.rate.toNumber()
        }));

        res.end(JSON.stringify(values));
    });

    return router;
}