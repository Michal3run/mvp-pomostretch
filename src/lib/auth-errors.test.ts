import { describe, it, expect } from "vitest";
import { translateAuthError } from "./auth-errors";

describe("translateAuthError", () => {
  it("translates all known errors in Polish by default and when locale is pl", () => {
    const cases: [string, string][] = [
      ["Invalid login credentials", "Nieprawidłowy adres email lub hasło."],
      ["User already registered", "Użytkownik o tym adresie email już istnieje."],
      ["Email not confirmed", "Adres email nie został potwierdzony."],
      ["Password should be at least 6 characters", "Hasło musi mieć co najmniej 6 znaków."],
      ["Email and password are required", "Adres e-mail i hasło są wymagane."],
      ["Supabase is not configured", "Błąd konfiguracji bazy danych."],
    ];

    for (const [raw, expected] of cases) {
      expect(translateAuthError(raw)).toBe(expected);
      expect(translateAuthError(raw, "pl")).toBe(expected);
    }
  });

  it("translates all known errors in English when locale is en", () => {
    const cases: [string, string][] = [
      ["Invalid login credentials", "Invalid email or password."],
      ["User already registered", "An account with this email already exists."],
      ["Email not confirmed", "Email address has not been confirmed."],
      ["Password should be at least 6 characters", "Password must be at least 6 characters."],
      ["Email and password are required", "Email and password are required."],
      ["Supabase is not configured", "Database configuration error."],
    ];

    for (const [raw, expected] of cases) {
      expect(translateAuthError(raw, "en")).toBe(expected);
    }
  });

  it("returns localized fallback for unknown errors", () => {
    expect(translateAuthError("Some random error")).toBe("Wystąpił błąd autoryzacji. Spróbuj ponownie.");
    expect(translateAuthError("Some random error", "pl")).toBe("Wystąpił błąd autoryzacji. Spróbuj ponownie.");
    expect(translateAuthError("Some random error", "en")).toBe("Authentication error. Please try again.");
  });

  it("returns null for empty input in both locales", () => {
    expect(translateAuthError(null)).toBeNull();
    expect(translateAuthError(undefined)).toBeNull();
    expect(translateAuthError("")).toBeNull();
    expect(translateAuthError(null, "en")).toBeNull();
    expect(translateAuthError(undefined, "en")).toBeNull();
    expect(translateAuthError("", "en")).toBeNull();
  });
});
