import { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";
import * as bcrypt from "bcrypt";

import { CreateResult, Session, User } from "@cryptosim/shared";
import { validateEmail, validatePassword } from "../lib/validators";

export class AccountController {
    // Variables
    private prisma: PrismaClient;

    // Functions
    constructor(prisma: PrismaClient){
        this.prisma = prisma;
    }

    private async generateSession(user: User): Promise<string> {
        // Creates a new session object
        const sessionToken = randomBytes(32).toString("hex");

        // Send data to database
        await this.prisma.session.create({
            data: {
                userID: user.id,
                sessionToken,
            },
        });

        // Return the resultant session token
        return sessionToken;
    }

    public async emailExists(email: string): Promise<boolean> {
        // This function returns true or false depending on if the email exists for a user
        const prisma = this.prisma;

        // Creates the password hash to check for
        try {
            const userExists = await prisma.user.findUnique({ where: { email } });
            return userExists !== null;
        } catch (error) {
            console.error("Error finding user: ", error);
            return false;
        }
    }

    public async isValidSession(sessionToken: Session): Promise<boolean> {
        // This function returns true or false depending on if the session is valid
        const prisma = this.prisma;

        // Creates the password hash to check for
        try {
            const sessionExists = await prisma.session.findUnique({ where: { sessionToken } });
            return sessionExists !== null;
        } catch (error) {
            console.error("Error finding session: ", error);
            return false;
        }
    }

    public async getUserSession(sessionToken: Session){
        // This function returns true or false depending on if the session is valid
        const prisma = this.prisma;

        // Creates the password hash to check for
        try {
            const sessionExists = await prisma.session.findUnique({
                where: { sessionToken },
                include: { user: { include: { holdings: true } } }
            });

            if(sessionExists){
                return sessionExists.user;
            }

            return null;
        } catch (error) {
            console.error("Error finding session: ", error);
            return null;
        }
    }

    public async getAllUsers(includes?: {[key: string]: boolean}){
        // Returns the user
        const prisma = this.prisma;

        try {
            const user = await prisma.user.findMany({
                include: includes || {}
            });

            return user;
        } catch (error) {
            console.error("Error finding session: ", error);
            return null;
        }
    }

    public async getUser(userID: number, includes?: {[key: string]: boolean}): Promise<User|null> {
        // Returns the user
        const prisma = this.prisma;

        try {
            const user = await prisma.user.findUnique({
                where: { id: userID },
                include: includes || {}
            });

            return user;
        } catch (error) {
            console.error("Error finding session: ", error);
            return null;
        }
    }

    public async logoutAll(userID: number): Promise<boolean> {
        try {
            // Attempt to delete the session from the database based on the session token
            await this.prisma.session.deleteMany({
                where: { userID },
            });
            // If successful, return true
            return true;
        // Log any error that occurred during the session deletion
        } catch (error) {
            console.error("Error logging out: ", error);
            // Return false to indicate logout failure
            return false;
        }
    }

    public async logout(sessionToken: Session): Promise<boolean> {
        try {
            // Attempt to delete the session from the database based on the session token
            await this.prisma.session.delete({
                where: { sessionToken },
            });
            // If successful, return true
            return true;
        // Log any error that occurred during the session deletion
        } catch (error) {
            console.error("Error logging out: ", error);
            // Return false to indicate logout failure
            return false;
        }
    }

    public async login(email: string, password: string): Promise<Session|null> {
        // Simple login function to check for existing user and matching password.
        // If authenticates, it will create a new session for the user
        const prisma = this.prisma;

        // Creates the password hash to check for
        try {
            const user = await prisma.user.findUnique({
                where: {
                    email: email
                },
            });

            // Make sure the user exists and the password checks out
            if(user && await bcrypt.compare(password, user.passwordHash)) {
                return this.generateSession(user);
            } else {
                // Email doesn't exist, return no session
                return null;
            }
        } catch (error) {
            console.error("Error finding user: ", error);
            return null; // Errored out, so no session can be returned
        }
    }

    public async createAccount(email: string, password: string, name: string): Promise<CreateResult> {
        // Creates a new user object. It returns true if the user was created successfully and false
        // if it fails. i.e. email in use.
        const prisma = this.prisma;

        try {
            // Make sure the email is correct
            if(!validateEmail(email)){
                return { success: false, error: "Invalid email" };
            }

            // Make sure the password has the right entropy
            if(!validatePassword(password)){
                return { success: false, error: "Invalid password" };
            }

            // Creates the password hash to insert to the DB
            const salt = await bcrypt.genSalt();
            const passwordHash = await bcrypt.hash(password, salt);

            // Insert the data into the DB
            const user: Omit<User, "id"|"sessions"|"holdings"|"balance"> = {
                email,
                name
            };
            await prisma.user.create({ data: {
                passwordHash,
                ...user
            }});

            return { success: true };
        } catch (error) {
            console.error("Error creating user: ", error);
            return { success: false, error: "Email exists" };
        }
    }

    public async removeAccount(userID: number): Promise<boolean> {
        // This simply removes the userID from the database
        const prisma = this.prisma;

        try {
            await prisma.user.delete({
                where: { id: userID }
            });
            return true;
        } catch (error) {
            console.error("Error creating user: ", error);
            return false;
        }
    }

    public async resetAccount(userID: number): Promise<boolean> {
        // This simply removes the userID from the database
        const prisma = this.prisma;

        try {
            await prisma.holding.deleteMany({ where: { userID: userID }});
            await prisma.transaction.deleteMany({ where: { userId: userID }});
            await prisma.user.update({
                where: {
                    id: userID
                },
                data: {
                    balance: 10000
                }
            });

            return true;
        } catch (error) {
            console.error("Error creating user: ", error);
            return false;
        }
    }

    public async updateAccount(userID: number, email?: string, password?: string, name?: string): Promise<boolean> {
        // Creates a new user object. It returns true if the user was created successfully and false
        // if it fails. i.e. email in use.
        const prisma = this.prisma;

        try {
            // Make sure the email is correct
            if(email && !validateEmail(email)){
                return false;
            }

            // Make sure the password has the right entropy
            if(password && !validatePassword(password)){
                return false;
            }

            // Creates the password hash to insert to the DB
            const salt = await bcrypt.genSalt();
            const passwordHash = password ? await bcrypt.hash(password, salt) : undefined;

            // Insert the data into the DB
            await prisma.user.update({
                where: {
                    id: userID
                },
                data: {
                    email,
                    passwordHash,
                    name
                }
            });

            return true;
        } catch (error) {
            console.error("Error updating user: ", error);
            return false;
        }
    }

    public async getHoldingsList(userID: number){
        try {
            const user = await this.prisma.user.findUnique({ where: { id: userID }, include: { holdings: true } });
            return user?.holdings;
        } catch(e){
            console.error(e);
        }

        return undefined;
    }
};
