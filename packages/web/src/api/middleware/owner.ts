import { ORPCError } from "@orpc/server";
import { auth, ownerEmail } from "../auth";
import { base } from "../__core/app";
export const ownerUser = async (headers: Headers) => {
  const session = await auth.api.getSession({ headers });
  const user = session?.user;
  return user?.emailVerified && user.email.toLowerCase() === ownerEmail ? user : null;
};
export const owner = base.use(async ({ context, next }) => {
  const user = await ownerUser(context.headers);
  if (!user) throw new ORPCError("UNAUTHORIZED");
  return next({ context: { user } });
});
