"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AuthAlert,
  AuthField,
  AuthShell,
  PasswordField,
  SubmitButton,
} from "@/src/components/auth/auth-shell";
import { registerRequest } from "@/src/lib/api";

const ROLES = [
  { value: "employee", label: "Employee" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
] as const;

type Role = (typeof ROLES)[number]["value"];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("employee");
  const [managerId, setManagerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    let parsedManagerId: number | null = null;
    if (role === "employee" && managerId.trim()) {
      const n = Number(managerId.trim());
      if (!Number.isInteger(n) || n <= 0) {
        setError("Manager ID must be a positive whole number.");
        return;
      }
      parsedManagerId = n;
    }

    setLoading(true);
    try {
      await registerRequest({
        name: trimmedName,
        email: trimmedEmail,
        password,
        role,
        manager_id: parsedManagerId,
      });
      setSuccess("Account created! Redirecting to sign in...");
      setTimeout(() => router.push("/auth/login"), 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your TaskFlow profile in seconds."
      footerText="Already have an account?"
      footerLinkLabel="Sign in"
      footerHref="/auth/login"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <AuthAlert message={error} />}
        {success && <AuthAlert type="success" message={success} />}

        <AuthField
          id="name"
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Yash Kumar"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <AuthField
          id="email"
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="yash@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <PasswordField
          autoComplete="new-password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {/* Role Selector */}
        <div className="space-y-1.5">
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Role
          </span>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-1 dark:border-zinc-800 dark:bg-zinc-950/60">
            {ROLES.map((item) => {
              const active = role === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRole(item.value)}
                  aria-pressed={active}
                  className={`rounded-lg py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "bg-white text-indigo-600 shadow-xs dark:bg-zinc-800 dark:text-indigo-400"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {role === "employee" && (
          <AuthField
            id="manager_id"
            label="Manager ID (optional)"
            type="number"
            min={1}
            placeholder="e.g. 1"
            value={managerId}
            onChange={(e) => setManagerId(e.target.value)}
          />
        )}

        <SubmitButton
          loading={loading}
          label="Create account"
          loadingLabel="Creating account..."
        />
      </form>
    </AuthShell>
  );
}
