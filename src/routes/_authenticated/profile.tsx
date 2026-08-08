import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/hooks/use-account";
import { useTheme } from "@/lib/theme";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Resuvexa" },
      {
        name: "description",
        content: "Manage your Resuvexa profile, plan and notification settings.",
      },
      { property: "og:title", content: "Profile — Resuvexa" },
      { property: "og:description", content: "Manage your profile and settings." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const account = useAccount();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [productUpdates, setProductUpdates] = useState(true);
  const [saving, setSaving] = useState(false);

  const profile = account.data?.profile;

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setHeadline(profile.headline ?? "");
    setTargetRole(profile.target_role ?? "");
    setEmailNotifications(profile.email_notifications);
    setProductUpdates(profile.product_updates);
  }, [profile]);

  async function save() {
    const userId = account.data?.user.id;
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim().slice(0, 100) || null,
        headline: headline.trim().slice(0, 160) || null,
        target_role: targetRole.trim().slice(0, 100) || null,
        email_notifications: emailNotifications,
        product_updates: productUpdates,
        theme,
      })
      .eq("id", userId);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["account"] });
    toast.success("Profile saved");
  }

  return (
    <AppShell isAdmin={account.data?.isAdmin} userLabel={account.data?.label}>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{account.data?.user.email}</p>
        </div>

        <Card className="rounded-2xl border-border/60 shadow-soft">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Account details</CardTitle>
            <Badge variant="outline" className="rounded-full capitalize">
              {profile?.plan ?? "free"} plan
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="headline">Headline</Label>
              <Input
                id="headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Senior Frontend Engineer"
                maxLength={160}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="targetRole">Target role</Label>
              <Input
                id="targetRole"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Staff Product Designer"
                maxLength={100}
              />
              <p className="text-xs text-muted-foreground">Used to tailor keyword suggestions.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border/60 shadow-soft">
          <CardHeader>
            <CardTitle className="text-base">Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">Analysis emails</p>
                <p className="text-xs text-muted-foreground">Get a copy of each report by email.</p>
              </div>
              <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">Product updates</p>
                <p className="text-xs text-muted-foreground">Occasional news about new features.</p>
              </div>
              <Switch checked={productUpdates} onCheckedChange={setProductUpdates} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">Appearance</p>
                <p className="text-xs text-muted-foreground">Light, dark or match your system.</p>
              </div>
              <div className="flex shrink-0 gap-1 rounded-full bg-secondary p-1">
                {(["light", "dark", "system"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTheme(option)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      theme === option ? "bg-card shadow-soft" : "text-muted-foreground"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Button className="rounded-full" onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
          Save changes
        </Button>
      </div>
    </AppShell>
  );
}
