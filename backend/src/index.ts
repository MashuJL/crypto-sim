// Libraries
import cookieParser from "cookie-parser";
import express from "express";
import cron from "node-cron";

import { PrismaClient } from "@prisma/client";
import { Currency } from "@cryptosim/shared";

import { AccountController } from "./controllers/AccountController";
import { MarketController } from "./controllers/MarketController";
import { createUserRouter } from "./routes/user";
import { createMarketRouter } from "./routes/MarketRouter";
import { createCryptoRouter } from "./routes/crypto";
import { createLeaderboardRouter } from "./routes/leaderboard";
import { createTransactionsRouter } from "./routes/transactions";
import { createLayoutRouter } from "./routes/layout";
import { LayoutController } from "./controllers/LayoutController";

// Runtime config
const environment = process.env.NODE_ENV || "development";
const port = parseInt(process.env.PORT || "5001", 10);

const prisma = new PrismaClient();
const accountController = new AccountController(prisma);
const layoutController = new LayoutController(prisma);
const marketController = new MarketController(prisma, accountController);

// Setup cronjob to continually pull data
async function poll_data(){
	let data = await fetch("https://api.coinbase.com/v2/exchange-rates?currency=USD");
	let result = await data.json();
	let listOfCurrencies: Record<Currency, number> = result.data.rates;

	for(const [currency, rate] of Object.entries(listOfCurrencies)){
		await prisma.cryptoHistory.create({
			data: {
				currency: currency as Currency,
				rate: Number.parseFloat(Number(rate).toFixed(15))
			}
		})
	}

}
if (environment === "production") {
	cron.schedule("15 * * * *", poll_data);
	poll_data().catch(err => console.error("poll_data error:", err));
} else {
	// Seed fake data in non-production for graphs (only if DB empty)
	(async function seedFakeData() {
		try {
			const existing = await prisma.cryptoHistory.count();
			if(existing > 0){
				await prisma.cryptoHistory.deleteMany();
			}

			// Small set of example currencies and plausible base prices
			// const currencies = ["BTC", "ETH", "LTC", "DOGE", "XRP", "MOBILE", "B3", "AMD"] as Currency[];
			const currencies = ["00","1INCH","A8","AAVE","ABT","ACH","ACS","ACX","ADA","AED","AERGO","AERO","AFN","AGLD","AIOZ","AKT","ALCX","ALEO","ALEPH","ALGO","ALICE","ALL","ALT","AMD","AMP","ANG","ANKR","ANT","AOA","APE","API3","APT","ARB","ARKM","ARPA","ARS","ARSMEP","ASM","AST","ATA","ATH","ATOM","AUCTION","AUD","AUDIO","AURORA","AVAX","AVNT","AVT","AWG","AXL","AXS","AZN","B3","BADGER","BAL","BAM","BAND","BARD","BAT","BBD","BCH","BDT","BERA","BGN","BHD","BICO","BIF","BIGTIME","BIO","BIT","BLAST","BLUR","BLZ","BMD","BND","BNKR","BNT","BOB","BOBA","BOND","BONK","BRL","BSD","BSV","BTC","BTN","BTRST","BUSD","BWP","BYN","BYR","BZD","C98","CAD","CAKE","CBETH","CDF","CELR","CFG","CGLD","CHF","CHZ","CLANKER","CLF","CLP","CLV","CNH","CNY","COMP","COOKIE","COP","CORECHAIN","COSMOSDYDX","COTI","COVAL","COW","CRC","CRO","CRPT","CRV","CTSI","CTX","CUC","CUP","CVC","CVE","CVX","CZK","DAI","DAR","DASH","DDX","DEGEN","DESO","DEXT","DIA","DIMO","DJF","DKK","DNT","DOGE","DOGINME","DOLO","DOP","DOT","DREP","DRIFT","DYP","DZD","EDGE","EEK","EGLD","EGP","EIGEN","ELA","ENA","ENJ","ENS","EOS","ERA","ERN","ETB","ETC","ETH","ETH2","ETHFI","EUL","EUR","EURC","FAI","FARM","FARTCOIN","FET","FIDA","FIL","FIS","FJD","FKP","FLOCK","FLOKI","FLOW","FLR","FORT","FORTH","FOX","FTM","FX","G","GAL","GALA","GBP","GEL","GFI","GGP","GHS","GHST","GIGA","GIP","GLM","GMD","GMT","GNF","GNO","GNT","GODS","GRT","GST","GTC","GTQ","GUSD","GYD","GYEN","HBAR","HFT","HIGH","HKD","HNL","HNT","HOME","HONEY","HOPR","HRK","HTG","HUF","ICP","IDEX","IDR","ILS","ILV","IMP","IMX","INDEX","INJ","INR","INV","IO","IOTX","IP","IQD","IRR","ISK","JASMY","JEP","JITOSOL","JMD","JOD","JPY","JTO","JUP","KAITO","KARRAT","KAVA","KEEP","KERNEL","KES","KEYCAT","KGS","KHR","KMF","KMNO","KNC","KPW","KRL","KRW","KSM","KWD","KYD","KZT","L3","LA","LAK","LAYER","LBP","LCX","LDO","LINK","LIT","LKR","LOKA","LOOM","LPT","LQTY","LRC","LRD","LRDS","LSETH","LSL","LTC","LTL","LVL","LYD","MAD","MAGIC","MAMO","MANA","MANTLE","MASK","MATH","MATIC","MCO2","MDL","MDT","ME","MEDIA","METIS","MGA","MINA","MIR","MKD","MKR","MLN","MMK","MNDE","MNT","MOBILE","MOG","MONA","MOODENG","MOP","MORPHO","MOVE","MPL","MPLX","MRO","MRU","MSOL","MTL","MULTI","MUR","MUSE","MVR","MWK","MXC","MXN","MYR","MZN","NAD","NCT","NEAR","NEON","NEST","NEWT","NGN","NIO","NKN","NMR","NOK","NPR","NU","NZD","OCEAN","OGN","OMG","OMNI","OMR","ONDO","OOKI","OP","ORCA","ORN","OSMO","OXT","PAB","PAX","PAXG","PEN","PENDLE","PENGU","PEPE","PERP","PGK","PHP","PIRATE","PKR","PLA","PLN","PLU","PNG","PNUT","POL","POLS","POLY","POND","POPCAT","POWR","PRCL","PRIME","PRO","PROMPT","PROVE","PRQ","PUMP","PUNDIX","PYG","PYR","PYTH","PYUSD","QAR","QI","QNT","QUICK","RAD","RAI","RARE","RARI","RBN","RED","REN","RENDER","REP","REPV2","REQ","REZ","RGT","RLC","RLY","RNDR","RON","RONIN","ROSE","RPL","RSC","RSD","RSR","RUB","RUNE","RWF","S","SAFE","SAND","SAPIEN","SAR","SBD","SCR","SD","SDG","SEAM","SEI","SEK","SGD","SHDW","SHIB","SHP","SHPING","SKK","SKL","SKY","SLL","SNT","SNX","SOL","SOS","SPA","SPELL","SPK","SPX","SQD","SRD","SSP","STD","STG","STORJ","STRK","STX","SUI","SUKU","SUPER","SUSHI","SVC","SWELL","SWFTC","SXT","SYLO","SYN","SYP","SYRUP","SZL","T","TAO","THB","THETA","TIA","TIME","TJS","TMM","TMT","TND","TNSR","TONE","TOP","TOSHI","TOWNS","TRAC","TRB","TREE","TRIBE","TROLL","TRU","TRUMP","TRY","TTD","TURBO","TVK","TWD","TZS","UAH","UGX","UMA","UNFI","UNI","UPI","USD","USD1","USDC","USDS","USDT","USELESS","UST","UYU","UZS","VARA","VEF","VELO","VES","VET","VGX","VND","VOXEL","VTHO","VUV","VVV","W","WAMPL","WAXL","WBTC","WCFG","WCT","WELL","WIF","WLD","WLFI","WLUNA","WST","XAF","XAG","XAN","XAU","XCD","XCN","XDR","XLM","XMON","XOF","XPD","XPF","XPT","XRP","XSGD","XTZ","XYO","YER","YFI","YFII","ZAR","ZEC","ZEN","ZETA","ZETACHAIN","ZK","ZKC","ZMK","ZMW","ZORA","ZRO","ZRX","ZWD"] as Currency[];
			const baseRates: Record<string, number> = {
				BTC: 50000,
				ETH: 3000,
				LTC: 150,
				DOGE: 0.15,
				XRP: 0.6
			};

			const now = Date.now();
			const hours = 48; // last 48 hours, hourly points
			const data: { currency: Currency; rate: number; time: Date }[] = [];

			for (const c of currencies) {
				const base = baseRates[c] ?? 100;
				for (let h = hours; h >= 0; h--) {
					// create some realistic-looking variation
					const hourFactor = Math.sin(h / 6) * 0.02; // slow cyclic
					const randomNoise = (Math.random() - 0.5) * 0.03; // ±1.5%
					const trend = (Math.random() - 0.5) * 0.005; // tiny drift
					const rate = base * (1 + hourFactor + randomNoise + trend);
					data.push({
						currency: c,
						rate: Number(rate.toFixed(8)),
						time: new Date(now - h * 60 * 60 * 1000)
					});
				}
			}

			// Bulk insert
			await prisma.cryptoHistory.createMany({
				data: data.map(d => ({
					currency: d.currency as any,
					rate: d.rate,
					time: d.time
				}))
			});
			console.log("Seeded fake cryptoHistory data:", data.length, "rows");
		} catch (err) {
			console.error("Failed to seed fake data:", err);
		}
	})();
}

// Setup server
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use("/api/crypto", createCryptoRouter(prisma));
app.use("/api/layout", createLayoutRouter(layoutController, accountController));
app.use("/api/user", createUserRouter(accountController));
app.use("/api/leaderboard", createLeaderboardRouter(accountController, marketController));
app.use("/api/market", createMarketRouter(marketController, accountController));
app.use("/api/transactions", createTransactionsRouter(prisma, accountController));

// Run server
app.listen(port, () => {
	console.log(`Listening on port ${port}`);
});