import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

// Optional allowlist: set ALLOWED_EMAILS="you@gmail.com,friend@gmail.com"
// to lock sign-in down. Leave unset to allow any Google account.
const allowedEmails = process.env.ALLOWED_EMAILS?.split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [Google],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    signIn({ user }) {
      if (!allowedEmails?.length) return true;
      return allowedEmails.includes(user.email?.toLowerCase() ?? "");
    },
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user) session.user.id = token.id as string;
      return session;
    },
  },
});

/**
 * Returns the signed-in user's id, or redirects to /login.
 * Use at the top of every server action / page that touches the DB.
 */
import { redirect } from "next/navigation";

export async function requireUserId(): Promise<string> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) redirect("/login");
  return id;
}
