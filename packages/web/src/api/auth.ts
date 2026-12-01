import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { runableManagedAuth } from "@runablehq/managed-auth/server";
import { db } from "./database";

export const ownerEmail = "tinashechigwende10@gmail.com";
export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: false },
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [
    "http://localhost:4200",
    "http://127.0.0.1:4200",
    ...(process.env.WEBSITE_URL ? [new URL(process.env.WEBSITE_URL).origin] : []),
  ],
  session: { expiresIn: 60 * 60 * 24 * 3 },
  plugins: [
    ...runableManagedAuth({
      applicationId: process.env.APPLICATION_ID!,
      issuer: process.env.VITE_RUNABLE_AUTH_ISSUER!,
    }),
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user) =>
          user.email.toLowerCase() === ownerEmail && user.emailVerified === true
            ? { data: user }
            : false,
      },
    },
  },
});
