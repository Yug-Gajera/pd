import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { DesktopNav, MobileTabBar } from "@/components/nav";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-ink/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-display text-xl font-bold tracking-tight">
              pd<span className="text-amber">.</span>
            </Link>
            <DesktopNav />
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button
              type="submit"
              title={`Sign out ${session.user.email ?? ""}`}
              className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-surface hover:text-fg"
            >
              {session.user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={session.user.image}
                  alt=""
                  className="h-6 w-6 rounded-full border border-border"
                />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-raised font-mono">
                  {(session.user.name ?? "?").slice(0, 1)}
                </span>
              )}
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24 pt-6 sm:pb-10">
        {children}
      </main>

      <MobileTabBar />
    </div>
  );
}
