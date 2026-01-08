import { User } from "@cryptosim/shared";
import { Request, Response, NextFunction } from "express";
import { AccountController } from "../controllers/AccountController";

export interface AuthenticatedRequest extends Request {
	user: User;
}

export function createRequireAuthMiddleware(accountController: AccountController){
    async function requireAuth(req: Request, res: Response, next: NextFunction){
        const sessionToken = (req as any).cookies?.session;
    
        if(!sessionToken){
            return res.status(401).json({ error: "Not authenticated" });
        }
    
        const session = await accountController.getUserSession(sessionToken);
    
        if(!session){
            return res.status(401).json({ error: "Session expired" });
        }
        
        // Attach user info for downstream handlers
        (req as AuthenticatedRequest).user = session;
        next();
    }

    return requireAuth;
}