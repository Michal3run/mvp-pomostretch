import React, { useState } from "react";
import { Mail, Lock, LogIn } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { PasswordToggle } from "@/components/auth/PasswordToggle";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { ServerError } from "@/components/auth/ServerError";
import { translateAuthError } from "@/lib/auth-errors";
import { getTranslations } from "@/lib/i18n";
import type { Locale } from "@/types";

interface Props {
  serverError?: string | null;
  locale?: Locale;
}

export default function SignInForm({ serverError, locale = "pl" }: Props) {
  const t = getTranslations(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  function validate(formData?: FormData) {
    const emailEntry = formData?.get("email");
    const rawEmail = typeof emailEntry === "string" ? emailEntry : "";
    const passwordEntry = formData?.get("password");
    const rawPassword = typeof passwordEntry === "string" ? passwordEntry : "";
    const targetEmail = rawEmail.trim() || email.trim();
    const targetPassword = rawPassword || password;

    const emailError = !targetEmail
      ? t.auth.validation.emailRequired
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)
        ? t.auth.validation.emailInvalid
        : undefined;
    const passwordError = !targetPassword ? t.auth.validation.passwordRequired : undefined;

    const next: typeof errors = {
      ...(emailError ? { email: emailError } : {}),
      ...(passwordError ? { password: passwordError } : {}),
    };
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function clearError(field: keyof typeof errors) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    const data = new FormData(e.currentTarget);
    const emailVal = (data.get("email") as string) || "";
    const passVal = (data.get("password") as string) || "";

    // If form data has values, allow native form POST submission
    if (emailVal.trim() && passVal) {
      return;
    }

    if (!validate(data)) {
      e.preventDefault();
    }
  }

  return (
    <form method="POST" action="/api/auth/signin" className="space-y-4" onSubmit={handleSubmit} noValidate>
      <FormField
        id="email"
        type="email"
        label={t.auth.fields.emailLabel}
        value={email}
        onChange={(v) => {
          setEmail(v);
          clearError("email");
        }}
        placeholder={t.auth.fields.emailPlaceholder}
        error={errors.email}
        icon={<Mail className="size-4" />}
      />

      <FormField
        id="password"
        label={t.auth.fields.passwordLabel}
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(v) => {
          setPassword(v);
          clearError("password");
        }}
        placeholder={t.auth.fields.passwordPlaceholderSignIn}
        error={errors.password}
        icon={<Lock className="size-4" />}
        endContent={
          <PasswordToggle
            visible={showPassword}
            showLabel={t.auth.fields.showPasswordAriaLabel}
            hideLabel={t.auth.fields.hidePasswordAriaLabel}
            onToggle={() => {
              setShowPassword(!showPassword);
            }}
          />
        }
      />

      <ServerError message={translateAuthError(serverError, locale)} />

      <SubmitButton pendingText={t.auth.signIn.pendingText} icon={<LogIn className="size-4" />}>
        {t.auth.signIn.submitButton}
      </SubmitButton>
    </form>
  );
}
