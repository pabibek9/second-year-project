// projects list
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, SectionCard } from "@/components/sandbox/primitives";
import { api } from "@/lib/api";
import { useWebsites } from "@/lib/use-websites";

export const Route = createFileRoute("/_dash/projects/new")({
  head: () => ({
    meta: [
      { title: "Add website â€” RatoPay" },
      { name: "description", content: "Add a website so it can take payments through RatoPay." },
    ],
  }),
  component: AddWebsite,
});

function AddWebsite() {
  const navigate = useNavigate();
  const { refresh } = useWebsites();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !website.trim()) {
      setError("Please fill in the name and the address.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const created = await api.createProject({ name: name.trim(), websiteUrl: website.trim() });
      const projectId = created.project?.id || created.id;
      const secret = created.initialApiKey?.secretKey;
      if (secret) {
        try {
          sessionStorage.setItem(`ratopay:secret:${projectId}`, secret);
        } catch {
          
        }
      }
      await refresh();
      void navigate({ to: "/projects/$projectId/connect", params: { projectId } });
    } catch (err: any) {
      setError(err.message || "We could not add the website. Try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> My websites
      </Link>

      <PageHeader
        title="Add a website"
        subtitle="You will get the keys it needs to take payments."
      />

      <SectionCard>
        <form className="space-y-5" onSubmit={handleSubmit}>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              placeholder="e.g. Himalayan Crafts"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">Customers see this name when they pay.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="website">Website address</Label>
            <Input
              id="website"
              placeholder="e.g. https://mystore.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              required
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" /> Addingâ€¦
                </>
              ) : (
                "Add website"
              )}
            </Button>
            <Button asChild variant="outline">
              <Link to="/">Cancel</Link>
            </Button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}

