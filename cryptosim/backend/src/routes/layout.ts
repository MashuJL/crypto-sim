import express from "express";
import { AuthenticatedRequest, createRequireAuthMiddleware } from "../middleware/requireAuth";
import { AccountController } from "../controllers/AccountController";
import { LayoutController } from "../controllers/LayoutController";
import { Currency } from "@cryptosim/shared";

interface LayoutBody {
    layout: Currency[];
};

export function createLayoutRouter(layoutController: LayoutController, accountController: AccountController){
    const router = express.Router();
    const requireAuth = createRequireAuthMiddleware(accountController);

    router.get("/", requireAuth, async (req, res) => {
        // This should return the layout for the user, if any.
        let authReq = (req as AuthenticatedRequest);
        let layout = await layoutController.getLayout(authReq.user);

        if(layout){
            res.status(200).json({ layout: layout });
        } else {
            res.status(200).json({ layout: [] });
        }
    });

    router.post("/", requireAuth, async (req, res) => {
        // This should save the layout send in the body JSON
        let authReq = (req as AuthenticatedRequest);
        let body = authReq.body as LayoutBody;

        if(await layoutController.saveLayout(authReq.user, body.layout)){
            res.status(200).end();
        } else {
            res.status(500).end();
        }
    });

    return router;
}