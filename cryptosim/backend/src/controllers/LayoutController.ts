import { Currency, User } from "@cryptosim/shared";
import { PrismaClient } from "@prisma/client";

export class LayoutController {
    // Variables
    private prisma: PrismaClient;

    // Functions
    constructor(prisma: PrismaClient){
        this.prisma = prisma;
    }

    public async getLayout(user: User){
        try {
            const userLayout = await this.prisma.userLayout.findUnique({
                where: { userID: user.id },
                include: { layouts: true },
            });
    
            let result = userLayout?.layouts.map((row: any) => row.currency);
            return result;
        } catch(err){
            console.error(err);
            return undefined;
        }
    }

    public async saveLayout(user: User, layoutList: Currency[]) {
        // Check if the UserLayout exists for the given user
        try {
            let existingUserLayout = await this.prisma.userLayout.findUnique({
                where: { userID: user.id },
                include: { layouts: true },
            });

            // Make sure a user layout exists
            if(existingUserLayout){
                await this.prisma.layout.deleteMany({ where: { layoutID: existingUserLayout.id }});
            } else {
                existingUserLayout = await this.prisma.userLayout.create({
                    data: {
                        userID: user.id
                    },
                    include: {
                        layouts: true
                    }
                });
            }

            // Insert new layout list
            await this.prisma.layout.createMany({
                data: layoutList.map(currency => ({ layoutID: existingUserLayout.id, currency }))
            });

            return true;
        } catch(err){
            console.error(err);
            return false;
        }
    }
};