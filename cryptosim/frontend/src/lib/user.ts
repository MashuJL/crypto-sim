import type { Currency, Session } from "@cryptosim/shared";
import type { User as UserData } from "@cryptosim/shared";
import type { APIContext } from "astro";

export class User {
    // Variables
    private baseURL: string;
    private sessionToken: Session|null;

    // Constructor
    private constructor(baseURL: string|null, sessionToken: Session|null){
        this.baseURL = baseURL || "";
        this.sessionToken = sessionToken;
    }

    // Functions
    private async fetch(url: string, method: string, headers?: {[key: string]: string}, body?: string){
        if(this.sessionToken){
            return fetch(`${this.baseURL}${url}`, {
                method: method,
                headers: {
                    ...headers,
                    Cookie: `session=${this.sessionToken}`
                },
                body: body
            });
        } else {
            return fetch(`${this.baseURL}${url}`, {
                method: method,
                headers: { ...headers },
                body: body,
                credentials: "include",
            });
        }
    }

    public async isValid(): Promise<boolean> {
        return (await this.getName()) !== null;
    }

    public async get(): Promise<UserData|null> {
        try {
            let res = await this.fetch("/api/user/get", "GET");
            let data = await res.json();
            
            if(!data.error){
                return data;
            } else {
                return null;
            }
        } catch(err){
            return null;
        }
    }

    public async getName(): Promise<string|null> {
        try {
            let res = await this.fetch("/api/user/get", "GET");
            let data = await res.json();
            
            if(!data.error){
                return data.name;
            } else {
                return null;
            }
        } catch(err){
            return null;
        }
    }

    public async getLayout(): Promise<Currency[]|undefined> {
        try {
            let res = await this.fetch("/api/layout", "GET");
            let data = await res.json();

            if(data){
                return data.layout;
            } else {
                return undefined;
            }
        } catch(err){
            return undefined;
        }
    }

    public async setName(name: string): Promise<boolean> {
        try {
            let res = await this.fetch("/api/user/set", "POST", {"Content-Type": "application/json"}, JSON.stringify({ name: name }));
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            return false;
        }
    }

    public async getEmail(): Promise<string|null> {
        try {
            let res = await this.fetch("/api/user/get", "GET");
            let data = await res.json();
            
            if(!data.error){
                return data.email;
            } else {
                return null;
            }
        } catch(err){
            return null;
        }
    }

    public async setEmail(email: string): Promise<boolean> {
        try {
            let res = await this.fetch("/api/user/set", "POST", {"Content-Type": "application/json"}, JSON.stringify({ email: email }));
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            return false;
        }
    }

    public async setPassword(password: string): Promise<boolean> {
        try {
            let res = await this.fetch("/api/user/set", "POST", {"Content-Type": "application/json"}, JSON.stringify({ password: password }));
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            return false;
        }
    }

    public async logout(): Promise<boolean> {
        try {
            let res = await this.fetch("/api/user/logout", "POST");
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            return false;
        }
    }

    public async logoutAll(): Promise<boolean> {
        try {
            let res = await this.fetch("/api/user/clear_sessions", "POST");
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            return false;
        }
    }

    public async reset(): Promise<boolean> {
        // After this is called, this object is invalid
        try {
            let res = await this.fetch("/api/user/reset", "POST");
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            console.error(err);
            return false;
        }
    }

    public async remove(): Promise<boolean> {
        // After this is called, this object is invalid
        try {
            let res = await this.fetch("/api/user", "DELETE");
            
            if(res.ok){
                return true;
            } else {
                return false;
            }
        } catch(err){
            console.error(err);
            return false;
        }
    }

    // Static functions
    static async create(astro?: APIContext): Promise<User|null> {
        // Create a user, if they exist. Otherwise its null
        if(astro){
            let sessionToken = astro.cookies.get("session")?.value;
            
            if(sessionToken){
                let user = new User(astro.url.origin, sessionToken);
                
                if(await user.isValid()){
                    return user;
                }
            }
        } else {
            return new User(null, null);
        }

        return null;
    }
};