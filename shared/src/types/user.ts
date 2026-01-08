import { Holding } from "@prisma/client";

export type Session = string;

export interface User {
    id: number;
    email: string;
    name: string;
    sessions?: Session[];
    holdings?: Holding[];
    balance: number
};

export interface NetWorth {
    liquidBalance: number;
    assetBalance: number;
    net: number;
};

export interface LeaderboardPlacement {
    id: number;
    name: string;
    worth: NetWorth;
};