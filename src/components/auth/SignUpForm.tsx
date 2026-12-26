import React, { useState } from "react";
import { Mail, Lock, UserPlus } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { PasswordToggle } from "@/components/auth/PasswordToggle";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { ServerError } from "@/components/auth/ServerError";
import { translateAuthError } from "@/lib/auth-errors";
import { formatRemainingCharsHint, getTranslations } from "@/lib/i18n";
import type { Locale } from "@/types";

const MIN_PASSWORD_LENGTH = 6;

interface Props {
  serverError?: string | null;
  locale?: Locale;
}

export default function SignUpForm({ serverError, locale = "pl" }: Props) {
  const t = getTranslations(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirmPassword?: string }>({});

  function validate(formData?: FormData) {
    const emailEntry = formData?.get("email");
    const rawEmail = typeof emailEntry === "string" ? emailEntry : "";
    const passwordEntry = formData?.get("password");
    const rawPassword = typeof passwordEntry === "string" ? passwordEntry : "";
    const confirmPasswordEntry = formData?.get("confirmPassword");
    const rawConfirmPassword = typeof confirmPasswordEntry === "string" ? confirmPasswordEntry : "";

    const targetEmail = rawEmail.trim() || email.trim();
    const targetPassword = rawPassword || password;
    const targetConfirmPassword = rawConfirmPassword || confirmPassword;

    const emailError = !targetEmail
      ? t.auth.validation.emailRequired
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)
        ? t.auth.validation.emailInvalid
        : undefined;

    const passwordError = !targetPassword
      ? t.auth.validation.passwordRequired
      : targetPassword.length < MIN_PASSWORD_LENGTH
        ? t.auth.validation.passwordTooShort
        : undefined;

    const confirmPasswordError = !targetConfirmPassword
      ? t.auth.validation.confirmPasswordRequired
      : targetPassword !== targetConfirmPassword
        ? t.auth.validation.passwordsMismatch
        : undefined;

    const next: typeof errors = {
      ...(emailError ? { email: emailError } : {}),
      ...(passwordError ? { password: passwordError } : {}),
      ...(confirmPasswordError ? { confirmPassword: confirmPasswordError } : {}),
    };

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
      <p className="mt-1 text-xs text-blue-100/50">
        {formatRemainingCharsHint(locale, MIN_PASSWORD_LENGTH - password.length)}
      </p>
    ) : undefined;

  return (
    <form method="POST" action="/api/auth/signup" className="space-y-4" onSubmit={handleSubmit} noValidate>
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
        placeholder={t.auth.fields.passwordPlaceholderSignUp}
        error={errors.password}
        hint={passwordHint}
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

      <FormField
        id="confirmPassword"
        name="confirmPassword"
        label={t.auth.fields.confirmPasswordLabel}
        type={showConfirmPassword ? "text" : "password"}
        value={confirmPassword}
        onChange={(v) => {
          setConfirmPassword(v);
          clearError("confirmPassword");
        }}
        placeholder={t.auth.fields.confirmPasswordPlaceholder}
        error={errors.confirmPassword}
        icon={<Lock className="size-4" />}
        endContent={
          <PasswordToggle
            visible={showConfirmPassword}
            showLabel={t.auth.fields.showPasswordAriaLabel}
            hideLabel={t.auth.fields.hidePasswordAriaLabel}
            onToggle={() => {
              setShowConfirmPassword(!showConfirmPassword);
            }}
          />
        }
      />

      <ServerError message={translateAuthError(serverError, locale)} />

      <SubmitButton pendingText={t.auth.signUp.pendingText} icon={<UserPlus className="size-4" />}>
        {t.auth.signUp.submitButton}
      </SubmitButton>
    </form>
  );
}
