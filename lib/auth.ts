import { Lucia, TimeSpan } from "lucia";
import { DrizzlePostgreSQLAdapter } from "@lucia-auth/adapter-drizzle";
import type { Session, User } from "lucia";
import { db } from "./db";
import { users, sessions } from "../drizzle/schema";

const adapter = new DrizzlePostgreSQLAdapter(db, sessions, users);

export const lucia = new Lucia(adapter, {
  sessionExpiresIn: new TimeSpan(30, "d"),
  getSessionAttributes: (attributes) => {
    return {
      expiresAt: attributes.expiresAt,
    };
  },
  getUserAttributes: (attributes) => {
    return {
      email: attributes.email,
      name: attributes.name,
      role: attributes.role,
      phone: attributes.phone,
    };
  },
});

export type Auth = typeof lucia;
export type AuthSession = Session;
export type AuthUser = User;

declare module "lucia" {
  interface Register {
    Lucia: typeof lucia;
    DatabaseSessionAttributes: {
      expiresAt: Date;
    };
    DatabaseUserAttributes: {
      email: string;
      name: string | null;
      role: string;
      phone: string | null;
    };
  }
}

