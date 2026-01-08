import express, { Request } from "express";
import { AccountController } from "../controllers/AccountController";
import { Currency, LeaderboardPlacement, NetWorth, User } from "@cryptosim/shared";
import { MarketController } from "src/controllers/MarketController";

export interface LeaderboardQuery {
    count?: number;
};

export function createLeaderboardRouter(accountController: AccountController, marketController: MarketController){
    // State for leaderboard cache
    interface UserWorth {
        userID: number;
        worth: NetWorth;
    };

    let leaders: UserWorth[] = [];
    let lastUpdate = 0;

    // Create helper functions
    async function calcNetWorth(user: User): Promise<NetWorth> {
        // The net worth is the user's balance plus all their holdings at current market value
        let liquidBalance = 0;
        let assetBalance = 0;
        
        if(user){
            liquidBalance += user.balance;
            
            if(user.holdings){
                for(let holding of user.holdings){
                    let exchangeRate = await marketController.getPrice(holding.symbol as Currency);
                    assetBalance += parseFloat((holding.quantity * exchangeRate).toFixed(8));
                }
            }
        }

        return { liquidBalance, assetBalance, net: liquidBalance + assetBalance };
    }

    async function calculateLeaders(){
        // Invalidate old cache and recalculate the users placements
        const users = await accountController.getAllUsers({ holdings: true });
        
        if(users){
            leaders = [];

            for(let user of users){
                // Calculate user's worth
                let worth = await calcNetWorth(user);
                let userWorth: UserWorth = { userID: user.id, worth };
                leaders.push(userWorth);
            }

            leaders.sort((a, b) => (b.worth.net - a.worth.net));
        }

        lastUpdate = Date.now();
    }

    // Create router
    const router = express.Router();
    
    router.get("/net_worth/:userID", async (req: Request, res) => {
        // Obtain the net worth for the userID given. This should be in the user schema.
        const user = await accountController.getUser(parseInt(req.params.userID), { holdings: true });

        if(user){
            res.json(await calcNetWorth(user));
        } else {
            res.status(400).end();
        }
    });

    router.get("/", async (req: Request<{}, {}, {}, LeaderboardQuery>, res) => {
        // This is the base route for a leaderboard and its a GET
        // therefore it should return the top amount of users given
        let userCount = req.query.count || 50;
        
        // Update cache if its old
        if(Date.now() - lastUpdate > 5000 || leaders.length == 0){
            await calculateLeaders();
        }
        
        userCount = Math.min(leaders.length, userCount);

        let leadersSplice = leaders.slice(0, userCount);
        let leadersClean: LeaderboardPlacement[] = [];

        // Reconstruct data to avoid user leakage
        for(let leader of leadersSplice){
            const user = await accountController.getUser(leader.userID);

            leadersClean.push({
                id: user!.id,
                name: user!.name,
                worth: leader.worth
            });
        }
        
        // Return the top userCount in the array
        res.json(leadersClean);
    });

    return router;
}