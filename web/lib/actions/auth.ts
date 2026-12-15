"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { REMEMBER_COOKIE, REMEMBER_MAX_AGE } from "@/lib/supabase/session";
import type { ActionResult } from "@/lib/types";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

async function setRememberPreference(rememberMe: boolean) {
  const cookieStore = await cookies();
  cookieStore.set(REMEMBER_COOKIE, rememberMe ? "1" : "0", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    ...(rememberMe ? { maxAge: REMEMBER_MAX_AGE } : {}),
  });
}

export async function login(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const rememberMe = formData.get("remember_me") === "1";

  if (!email || !password) {
    return { error: "Enter your email and password, then try again." };
  }

  const supabase = await createClient({ rememberMe });
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      error: "That email and password do not match. Check both and try again.",
    };
  }

  await setRememberPreference(rememberMe);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function register(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const firstName = String(formData.get("first_name") ?? "").trim();
  const lastName = String(formData.get("last_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");
  const rememberMe = formData.get("remember_me") === "1";

  const errors: string[] = [];
  if (!firstName) errors.push("First name is required.");
  if (!lastName) errors.push("Last name is required.");
  if (!email) errors.push("Email is required.");
  if (password.length < 6) {
    errors.push("Use a password with at least 6 characters.");
  }
  if (password !== confirmPassword) {
    errors.push("The password confirmation does not match.");
  }
  if (errors.length > 0) return { error: errors.join(" ") };

  const supabase = await createClient({ rememberMe });
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { first_name: firstName, last_name: lastName },
      emailRedirectTo: `${siteUrl}/auth/callback`,
    },
  });

  if (error) return { error: error.message };

  if (data.session) {
    await setRememberPreference(rememberMe);
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    success:
      "Registration successful! Check your email to confirm your account, then log in.",
  };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.set(REMEMBER_COOKIE, "", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });

  revalidatePath("/", "layout");
  redirect("/login");
}

export async function changePassword(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  const current = await getCurrentUser();
  const email = current?.user?.email;
  if (!email) redirect("/login");

  if (!currentPassword) {
    return { error: "Current password is required." };
  }
  if (newPassword.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "Password confirmation does not match." };
  }
  if (newPassword === currentPassword) {
    return { error: "Choose a password different from your current one." };
  }

  const supabase = await createClient();

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (verifyError) {
    return { error: "Current password is incorrect." };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { success: "Password updated." };
}
