import { ChangePasswordForm } from "@/components/change-password-form";
import { InstallApp } from "@/components/install-app";
import { PushNotifications } from "@/components/push-notifications";

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          Settings
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Account settings
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Update the password you use to open your capsules and install the app
          on this device.
        </p>
      </header>

      <section className="card p-5 sm:p-7">
        <h2 className="text-lg font-bold tracking-tight">Change password</h2>
        <p className="mb-4 mt-1 text-sm text-neutral-600">
          Enter your current password, then choose a new one of at least 8
          characters.
        </p>
        <ChangePasswordForm />
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-lg font-bold tracking-tight">Notifications</h2>
        <p className="mb-4 mt-1 text-sm text-neutral-600">
          Choose whether Capsule Letter can reach you outside the app.
        </p>
        <PushNotifications />
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-lg font-bold tracking-tight">Install app</h2>
        <p className="mb-4 mt-1 text-sm text-neutral-600">
          Use Capsule Letter like a native app with progressive web app
          support.
        </p>
        <InstallApp />
      </section>
    </div>
  );
}
