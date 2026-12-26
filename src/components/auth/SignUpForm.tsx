import React, { useState } from "react";
import { Mail, Lock, UserPlus } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { PasswordToggle } from "@/components/auth/PasswordToggle";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { ServerError } from "@/components/auth/ServerError";
import { translateAuthError } from "@/lib/auth-errors";
import type { Locale } from "@/types";

const MIN_PASSWORD_LENGTH = 6;

interface Props {
  serverError?: string | null;
  locale?: Locale;
}

export default function SignUpForm({ serverError }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirmPassword?: string }>({});

  function validate(formData?: FormData) {
    const next: typeof errors = {};
    const emailEntry = formData?.get("email");
    const rawEmail = typeof emailEntry === "string" ? emailEntry : "";
    const passwordEntry = formData?.get("password");
    const rawPassword = typeof passwordEntry === "string" ? passwordEntry : "";
    const confirmPasswordEntry = formData?.get("confirmPassword");
    const rawConfirmPassword = typeof confirmPasswordEntry === "string" ? confirmPasswordEntry : "";

    const targetEmail = rawEmail.trim() || email.trim();
    const targetPassword = rawPassword || password;
    const targetConfirmPassword = rawConfirmPassword || confirmPassword;

    if (!targetEmail) {
      next.email = "Adres e-mail jest wymagany";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      next.email = "Wprowadź poprawny adres e-mail";
    }

    if (!targetPassword) {
      next.password = "Hasło jest wymagane";
    } else if (targetPassword.length < MIN_PASSWORD_LENGTH) {
      next.password = `Hasło musi mieć co najmniej ${MIN_PASSWORD_LENGTH} znaków`;
    }

    if (!targetConfirmPassword) {
      next.confirmPassword = "Potwierdź swoje hasło";
    } else if (targetPassword !== targetConfirmPassword) {
      next.confirmPassword = "Hasła nie są identyczne";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function clearError(field: keyof typeof errors) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    const data = new FormData(e.currentTarget);
    const emailVal = ((data.get("email") as string) || "").trim();
    const passVal = (data.get("password") as string) || "";
    const confirmPassVal = (data.get("confirmPassword") as string) || "";

    // If form data has valid values, allow native form POST submission
    if (
      emailVal &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal) &&
      passVal.length >= MIN_PASSWORD_LENGTH &&
      passVal === confirmPassVal
    ) {
      return;
    }

    if (!validate(data)) {
      e.preventDefault();
    }
  }

  const passwordHint =
    !errors.password && password.length > 0 && password.length < MIN_PASSWORD_LENGTH ? (
      <p className="mt-1 text-xs text-blue-100/50">jeszcze {MIN_PASSWORD_LENGTH - password.length} znaków</p>
    ) : undefined;

  return (
    <form method="POST" action="/api/auth/signup" className="space-y-4" onSubmit={handleSubmit} noValidate>
      <FormField
        id="email"
        type="email"
        label="E-mail"
        value={email}
        onChange={(v) => {
          setEmail(v);
          clearError("email");
        }}
        placeholder="ty@przyklad.pl"
        error={errors.email}
        icon={<Mail className="size-4" />}
      />

      <FormField
        id="password"
        label="Hasło"
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(v) => {
          setPassword(v);
          clearError("password");
        }}
        placeholder="Min. 6 znaków"
        error={errors.password}
        hint={passwordHint}
        icon={<Lock className="size-4" />}
        endContent={
          <PasswordToggle
            visible={showPassword}
            onToggle={() => {
              setShowPassword(!showPassword);
            }}
          />
        }
      />

      <FormField
        id="confirmPassword"
        name="confirmPassword"
        label="Potwierdź hasło"
        type={showConfirmPassword ? "text" : "password"}
        value={confirmPassword}
        onChange={(v) => {
          setConfirmPassword(v);
          clearError("confirmPassword");
        }}
        placeholder="Wpisz hasło ponownie"
        error={errors.confirmPassword}
        icon={<Lock className="size-4" />}
        endContent={
          <PasswordToggle
            visible={showConfirmPassword}
            onToggle={() => {
              setShowConfirmPassword(!showConfirmPassword);
            }}
          />
        }
      />

      <ServerError message={translateAuthError(serverError)} />

      <SubmitButton pendingText="Rejestracja..." icon={<UserPlus className="size-4" />}>
        Zarejestruj się
      </SubmitButton>
    </form>
  );
}
