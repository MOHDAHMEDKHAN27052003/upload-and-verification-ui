"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { getMe, uploadAndSaveProfileImage, signOut, type User } from "./api";
import { clearAuth } from "@/store/slice/authSlice";
import { descriptionStyles, headingStyles } from "@/styles/text";

export default function ProfileUi() {
  const [user, setUser] = useState<User | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const dispatch = useDispatch();

  useEffect(() => {
    async function fetchProfile() {
      try {
        const data = await getMe();
        setUser(data.user);
      } catch (err) {
        return err;
      }
    }
    fetchProfile();
    return () => {};
  }, []);

  useEffect(() => {
    if (user?.profileImage?.url) setAvatarUrl(user.profileImage.url);
  }, [user]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const result = await uploadAndSaveProfileImage(file, "/uav/avatars");
      setAvatarUrl(result.profileImage.url);
    } catch (err: any) {
      setError(err?.message ?? "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSignOut() {
    setError(null);
    setSigningOut(true);
    try {
      await signOut();
    } catch (err: any) {
      // Even if the server call fails, we still clear local auth so the
      // user isn't stuck in a half-signed-in state.
      setError(err?.message ?? "Sign out failed. Please try again.");
    } finally {
      dispatch(clearAuth());
      // Drop cached user/avatar so this component doesn't flash stale data
      setUser(null);
      setAvatarUrl(null);
      setSigningOut(false);
      router.replace("/auth/send-otp");
    }
  }

  if (!user) return null;

  const initials = user.email.charAt(0).toUpperCase();
  const joined = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className={headingStyles}>My Profile</h1>
            <p className={descriptionStyles}>
              Manage your account details and view your membership.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="shrink-0 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-card-fg transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </header>

        {/* Profile card */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex flex-col items-center gap-4 border-b border-border bg-muted px-6 py-8 sm:flex-row sm:items-center">
            <div className="relative">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary text-2xl font-semibold text-primary-fg focus:outline-none focus:ring-2 focus:ring-secondary disabled:cursor-not-allowed"
                aria-label="Upload avatar"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt="Profile avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}

                <span className="absolute inset-0 flex items-center justify-center bg-foreground/50 text-xs font-medium text-primary-fg opacity-0 transition-opacity group-hover:opacity-100">
                  {uploading ? "Uploading…" : "Change"}
                </span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-lg font-semibold text-card-fg">{user.email}</h2>
              <span className="mt-1 inline-flex items-center rounded-full bg-secondary/15 px-3 py-0.5 text-xs font-medium capitalize text-secondary">
                {user.role}
              </span>
            </div>
          </div>

          {error && (
            <div className="border-b border-border bg-danger/10 px-6 py-3 text-sm text-danger">
              {error}
            </div>
          )}

          {/* Detail rows */}
          <dl className="divide-y divide-border">
            <div className="flex items-center justify-between px-6 py-4">
              <dt className="text-sm font-medium text-muted-fg">User ID</dt>
              <dd className="max-w-[60%] truncate font-mono text-sm text-card-fg">
                {user._id}
              </dd>
            </div>
            <div className="flex items-center justify-between px-6 py-4">
              <dt className="text-sm font-medium text-muted-fg">Email</dt>
              <dd className="text-sm text-card-fg">{user.email}</dd>
            </div>
            <div className="flex items-center justify-between px-6 py-4">
              <dt className="text-sm font-medium text-muted-fg">Role</dt>
              <dd className="text-sm capitalize text-card-fg">{user.role}</dd>
            </div>
            <div className="flex items-center justify-between px-6 py-4">
              <dt className="text-sm font-medium text-muted-fg">Joined</dt>
              <dd className="text-sm text-card-fg">{joined}</dd>
            </div>
            <div className="flex items-center justify-between px-6 py-4">
              <dt className="text-sm font-medium text-muted-fg">Last updated</dt>
              <dd className="text-sm text-card-fg">
                {new Date(user.updatedAt).toLocaleString()}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}