// dashboard home
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Globe, Loader2, Plus, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/sandbox/primitives";
import { MoneySummary } from "@/components/sandbox/MoneySummary";
import { PaymentsList } from "@/components/sandbox/PaymentsList";
import { SendMoneyDialog } from "@/components/sandbox/SendMoneyDialog";
import { useAuth } from "@/lib/auth-context";
import { toDate } from "@/lib/format";
import { useWebsites } from "@/lib/use-websites";
import type { Website } from "@/lib/websites";

export const Route = createFileRoute("/_dash/")({
  head: () => ({
    meta: [
      { title: "My websites â€” RatoPay" },
      {
        name: "description",
        content:
          "See what your websites have collected and send the money to any Rato Pay account.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { user } = useAuth();
  const { websites, total, loading, failed, stale, refresh } = useWebsites();
  const [send, setSend] = useState<{ open: boolean; websiteId?: string }>({ open: false });

  const firstName = user.name.split(" ")[0] || "there";
  const latest = websites
    .flatMap((w) => w.payments)
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
    .slice(0, 5);
  const names = Object.fromEntries(websites.map((w) => [w.id, w.name]));

  return (
    <div className="space-y-8">
      <PageHeader
        title={<span className="font-deva">à¤¨à¤®à¤¸à¥à¤¤à¥‡ {firstName}</span>}
        subtitle="Money your websites have collected, and where it is."
      >
        <Button asChild>
          <Link to="/projects/new">
            <Plus /> Add website
          </Link>
        </Button>
      </PageHeader>

      {user.isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-success-soft px-5 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-5 shrink-0 text-primary" />
            <div>
              <div className="text-sm font-semibold text-primary-dark">
                You are signed in as the admin
              </div>
              <div className="text-xs text-muted-foreground">
                Fund requests and accounts are in the admin panel. Your own websites are below.
              </div>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="bg-card">
            <Link to="/admin">
              Open admin panel <ArrowRight />
            </Link>
          </Button>
        </div>
      )}

      {failed ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive-soft px-5 py-4"
        >
          <p className="text-sm text-destructive">
            We could not load your websites and payments, so we are not showing any numbers. Check
            your connection and try again.
          </p>
          <Button variant="outline" size="sm" onClick={() => void refresh()}>
            Try again
          </Button>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : websites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
            <Globe className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-foreground">
            Add your first website
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            Give it a name and its address. You get the keys your website needs to take payments,
            and the money your customers pay shows up here.
          </p>
          <Button asChild className="mt-5">
            <Link to="/projects/new">
              <Plus /> Add website
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {stale && (
            <p className="text-xs text-muted-foreground">
              Some numbers could not be refreshed just now. They will update on their own.
            </p>
          )}

          {websites.length > 1 && (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-raised)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-foreground">All your websites</h2>
                <Button disabled={total.ready <= 0} onClick={() => setSend({ open: true })}>
                  <Send /> Send money
                </Button>
              </div>
              <MoneySummary money={total} />
            </section>
          )}

          <section className="space-y-4">
            {websites.length > 1 && (
              <h2 className="text-sm font-semibold text-foreground">Your websites</h2>
            )}
            {websites.map((w) => (
              <WebsiteCard
                key={w.id}
                website={w}
                hideStatus={websites.length > 1}
                onSend={() => setSend({ open: true, websiteId: w.id })}
              />
            ))}
            <p className="text-xs leading-relaxed text-muted-foreground">
              Customer payments are kept here for you first. Nothing leaves your website's balance
              until you press <strong>Send money</strong>.
            </p>
          </section>

          {latest.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">Latest payments</h2>
              <PaymentsList
                payments={latest}
                siteNames={websites.length > 1 ? names : {}}
                emptyText=""
                filterable={false}
              />
            </section>
          )}
        </>
      )}

      <SendMoneyDialog
        open={send.open}
        onOpenChange={(open) => setSend((s) => ({ ...s, open }))}
        websites={websites}
        initialWebsiteId={send.websiteId}
        onSent={() => void refresh()}
      />
    </div>
  );
}

function WebsiteCard({
  website,
  onSend,
  hideStatus,
}: {
  website: Website;
  onSend: () => void;
  hideStatus: boolean;
}) {
  const { money } = website;
  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">{website.name}</h3>
          {website.host && (
            <a
              href={/^https?:\/\//i.test(website.url) ? website.url : `https://${website.url}`}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <Globe className="size-3.5" /> {website.host}
            </a>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/projects/$projectId" params={{ projectId: website.id }}>
              Open
            </Link>
          </Button>
          <Button size="sm" disabled={money.ready <= 0} onClick={onSend}>
            <Send /> Send money
          </Button>
        </div>
      </div>
      <MoneySummary
        money={money}
        hideStatus={hideStatus}
        className="mt-5 border-t border-border pt-5"
      />
    </article>
  );
}

