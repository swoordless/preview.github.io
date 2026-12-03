import { User } from "@/lib/db/models/user";
import { connectToDatabase } from "@/lib/db/mongoose";
import { isAdminEmail } from "@/lib/auth/admin";

export const metadata = {
  title: "Admin customers | Foldren",
  robots: { index: false, follow: false },
};

export default async function AdminCustomersPage() {
  await connectToDatabase();

  const users = await User.find({})
    .select({ email: 1, name: 1, createdAt: 1 })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow text-muted-foreground">Customers</p>
        <h1 className="mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-[1] font-medium tracking-[-0.04em] text-ink">
          Registered accounts
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Accounts stored in MongoDB. Password hashes are never returned by
          queries. Admin access is derived live from the{" "}
          <code className="font-mono text-xs text-ink">ADMIN_EMAILS</code>{" "}
          allowlist.
        </p>
      </div>

      <div className="overflow-hidden rounded-[1.5rem] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-line bg-paper text-xs tracking-[0.08em] text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Access</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    No accounts yet.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const admin = isAdminEmail(user.email);
                  return (
                    <tr key={String(user._id)}>
                      <td className="px-4 py-3 font-medium text-ink">
                        {user.name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {user.email}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            admin
                              ? "bg-ink text-white"
                              : "bg-secondary text-ink"
                          }`}
                        >
                          {admin ? "admin" : "customer"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Showing up to 200 most recent accounts.
      </p>
    </div>
  );
}
