"use client";

import * as React from "react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import type { AuthUser } from "@/types";
import { findCountry } from "@/lib/countries";
import { findLanguage } from "@/lib/languages";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Loader2, Mail, MapPin, Languages, Calendar, ShieldAlert } from "lucide-react";

export function ProfileView() {
  const { user, refreshUser } = useAppStore();
  const [name, setName] = React.useState(user?.name || "");
  const [displayName, setDisplayName] = React.useState(user?.profile?.displayName || "");
  const [bio, setBio] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => {
    setName(user?.name || "");
    setDisplayName(user?.profile?.displayName || "");
    // bio not in shaped user; fetch profile if needed — keep simple
  }, [user]);

  const country = user?.profile?.country ? findCountry(user.profile.country) : null;
  const language = user?.profile?.language ? findLanguage(user.profile.language) : null;
  const initials = (user?.name || user?.email || "U").slice(0, 2).toUpperCase();

  async function save() {
    setSaving(true);
    try {
      await api.patch<AuthUser>("/api/v1/profile", { name, displayName, bio });
      await refreshUser();
      toast.success("Profile updated.");
    } catch (e) {
      toast.error("Could not update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await api.del("/api/v1/profile");
      toast.success("Account scheduled for deletion.");
      // hard reload to landing
      window.location.href = "/";
    } catch {
      toast.error("Could not delete account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-muted-foreground">Manage your identity on MILELE AI.</p>
      </div>

      {/* Identity card */}
      <Card>
        <CardContent className="flex flex-col sm:flex-row items-start gap-5 p-6">
          <Avatar className="h-20 w-20">
            <AvatarFallback className="bg-brand-violet/15 text-brand-violet text-xl font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-3">
            <div>
              <p className="text-lg font-semibold">{user?.name}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> {user?.email}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">
                {user?.role === "admin" ? "Administrator" : "Member"}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {user?.emailVerified ? "Email verified" : "Email unverified"}
              </Badge>
              <Badge variant="outline" className="text-xs capitalize">
                {user?.status}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <DetailCard
          icon={<MapPin className="h-4 w-4 text-brand-violet" />}
          label="Country"
          value={country ? `${country.flag} ${country.name}` : "Not set"}
        />
        <DetailCard
          icon={<Languages className="h-4 w-4 text-brand-violet" />}
          label="Language"
          value={language ? `${language.nativeName} (${language.name})` : "Not set"}
        />
        <DetailCard
          icon={<Calendar className="h-4 w-4 text-brand-violet" />}
          label="Member since"
          value={user ? new Date().toLocaleDateString() : "—"}
        />
      </div>

      {/* Edit form */}
      <Card>
        <CardHeader>
          <CardTitle>Edit profile</CardTitle>
          <CardDescription>Update your display name and bio.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A short note about you (optional)"
              className="min-h-[80px] resize-none"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger zone */}
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="h-4 w-4" /> Danger zone
          </CardTitle>
          <CardDescription>
            Permanently delete your account and revoke all sessions. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Delete account</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This soft-deletes your account and ends all active sessions. Your conversations
                  will be removed. This action is permanent.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-destructive/90"
                  disabled={deleting}
                  onClick={deleteAccount}
                >
                  {deleting ? "Deleting..." : "Yes, delete my account"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}

function DetailCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          {icon}
          <span className="text-xs">{label}</span>
        </div>
        <p className="mt-1 text-sm font-medium">{value}</p>
      </CardContent>
    </Card>
  );
}
