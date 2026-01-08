import express from "express";
import { AccountController } from "../controllers/AccountController";
import { AuthenticatedRequest, createRequireAuthMiddleware } from "../middleware/requireAuth";

export function createUserRouter(accountController: AccountController){
    const router = express.Router();
    const requireAuth = createRequireAuthMiddleware(accountController);
    
    router.post("/create", async (req, res) => {
        // Create a user with the account manager
        let data = req.body;
        let name: string = data.name;
        let email: string = data.email;
        let password: string = data.password;
    
        const result = await accountController.createAccount(email, password, name);
    
        if(result.success){
            // Successful creation
            res.status(200).json(result);
        } else {
            // Send an error
            res.status(400).json(result);
        }
    });
    
    router.delete("/", requireAuth, async (req, res) => {
        // Ask the account manager to delete the user
        let auth = (req as AuthenticatedRequest);
    
        if(await accountController.removeAccount(auth.user.id)){
            // Successful
            res.status(200).end();
        } else {
            // Send an error
            res.status(400).end();
        }
    });
    
    router.post("/login", async (req, res) => {
        // Ask the account manager to log the user in
        let data = req.body;
        let email: string = data.email;
        let password: string = data.password;
    
        if(!email || !password){
            return res.status(400).json({ error: "Missing email or password" });
        }
    
        let sessionToken = await accountController.login(email, password);
    
        if(sessionToken){
            // Successful creation
            res.cookie("session", sessionToken, {
                httpOnly: true,
                secure: false,
                sameSite: "lax"
            });
    
            res.status(200).end();
        } else {
            // Send an error
            res.status(400).end();
        }
    });
    
    router.post("/logout", requireAuth, async (req, res) => {
        // Ask the account manager to log the user out
        const sessionToken = (req as any).cookies?.session;
    
        if(sessionToken){
            // Successful
            accountController.logout(sessionToken);
            res.status(200).end();
        } else {
            // Send an error
            res.status(400).end();
        }
    });
    
    router.post("/clear_sessions", requireAuth, async (req, res) => {
        // Ask the account manager to log the user in
        let auth = (req as AuthenticatedRequest);
    
        if(await accountController.logoutAll(auth.user.id)){
            res.status(200).end();
        } else {
            res.status(400).end();
        }
    });
    
    router.post("/reset", requireAuth, async (req, res) => {
        // Ask the account manager to log the user in
        let auth = (req as AuthenticatedRequest);
    
        if(await accountController.resetAccount(auth.user.id)){
            res.status(200).end();
        } else {
            res.status(400).end();
        }
    });
    
    router.get("/get", requireAuth, async (req, res) => {
        // Ask the account manager to log the user in
        let auth = (req as AuthenticatedRequest);
        
        let json = {
            name: auth.user.name,
            email: auth.user.email,
            holdings: auth.user.holdings,
            balance: auth.user.balance
        };
    
        res.json(json);
    });
    
    router.post("/set", requireAuth, async (req, res) => {
        // Ask the account manager to log the user in
        let auth = (req as AuthenticatedRequest);
        let data = auth.body;
    
        let name: string|undefined = data.name;
        let email: string|undefined = data.email;
        let password: string|undefined = data.password;
    
        if(await accountController.updateAccount(auth.user.id, email, password, name)){
            res.status(200).end();
        } else {
            res.status(400).end();
        }
    });

    // get list of user holdings
    router.get("/holdings", requireAuth, async (req, res) => {
        try {
            const authReq = req as AuthenticatedRequest;
            const holdingsList = await accountController.getHoldingsList(authReq.user.id);
            res.status(200).json(holdingsList);
        } catch (error: any) {
            console.error("Sell error:", error);
            const status = error.message.includes("Invalid or expired session") ? 401 : 400;
            res.status(status).json({ error: error.message });
        }
    });

    return router;
}