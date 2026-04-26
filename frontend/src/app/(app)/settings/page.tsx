"use client";

import { useState } from "react";
import { useTheme } from "next-themes";

import { Button, Card, Input } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { useResume } from "@/hooks/useResume";
import { useChatStore } from "@/store/chatStore";

export default function SettingsPage() {
  const { user, refreshProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { uploadedResume, uploadResume, deleteResume } = useResume();
  const [name, setName] = useState(user?.name || "");
  const [currentRole, setCurrentRole] = useState(user?.preferences.default_current_role || "");
  const [targetRole, setTargetRole] = useState(user?.preferences.default_target_role || "");
  const setUser = useChatStore((state) => state.setUser);

  if (!user) {
    return <div className="p-8 text-muted">Loading profile...</div>;
  }

  const saveProfile = async () => {
    const response = await api.patch<{ user: typeof user }>("/user/profile", {
      name,
      preferences: {
        ...user.preferences,
        theme,
        default_current_role: currentRole || null,
        default_target_role: targetRole || null
      }
    });
    setUser(response.data.user);
    await refreshProfile();
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-8 md:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <Card className="rounded-[28px] p-6">
          <h1 className="font-display text-2xl font-semibold text-foreground">Settings</h1>
          <p className="mt-2 text-sm text-muted">Manage your profile, defaults, and saved resume.</p>
        </Card>

        <Card className="rounded-[28px] p-6">
          <h2 className="font-display text-xl font-semibold text-foreground">Profile</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-muted">Name</label>
              <Input value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div>
              <label className="mb-2 block text-sm text-muted">Email</label>
              <Input value={user.email} readOnly />
            </div>
          </div>
        </Card>

        <Card className="rounded-[28px] p-6">
          <h2 className="font-display text-xl font-semibold text-foreground">Preferences</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-muted">Default current role</label>
              <Input value={currentRole} onChange={(event) => setCurrentRole(event.target.value)} />
            </div>
            <div>
              <label className="mb-2 block text-sm text-muted">Default target role</label>
              <Input value={targetRole} onChange={(event) => setTargetRole(event.target.value)} />
            </div>
          </div>
          <div className="mt-6">
            <p className="mb-3 text-sm text-muted">Theme</p>
            <div className="flex flex-wrap gap-3">
              {["system", "light", "dark"].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTheme(option)}
                  className={`rounded-full border px-4 py-2 text-sm transition ${
                    theme === option
                      ? "border-accent/60 bg-accent/10 text-foreground"
                      : "border-border/100 bg-white/5 text-muted"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-6">
            <Button onClick={() => void saveProfile()}>Save changes</Button>
          </div>
        </Card>

        <Card className="rounded-[28px] p-6">
          <h2 className="font-display text-xl font-semibold text-foreground">Resume</h2>
          <p className="mt-2 text-sm text-muted">
            {uploadedResume?.file_name
              ? `Uploaded ${uploadedResume.file_name}`
              : "No resume uploaded yet."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <label className="cursor-pointer rounded-2xl border border-border/100 bg-white/5 px-4 py-2 text-sm text-foreground">
              Replace resume
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  void uploadResume(file);
                }}
              />
            </label>
            {uploadedResume?.file_name ? (
              <Button variant="outline" onClick={() => void deleteResume()}>
                Delete resume
              </Button>
            ) : null}
          </div>
        </Card>

        <Card className="rounded-[28px] border-red-500/20 p-6">
          <h2 className="font-display text-xl font-semibold text-red-300">Danger zone</h2>
          <p className="mt-2 text-sm text-muted">
            Delete all conversations or sign out of the application.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="danger"
              onClick={async () => {
                if (!window.confirm("Delete all conversations? This cannot be undone.")) return;
                await api.delete("/user/conversations");
                window.location.href = "/chat";
              }}
            >
              Delete all conversations
            </Button>
            <Button variant="outline" onClick={() => void logout()}>
              Sign out
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
