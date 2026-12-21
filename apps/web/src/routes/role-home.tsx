import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth.js";
import { listVendors, selfRegisterVendor } from "../lib/vendors.js";
import { Button, Card, ErrorText, Field, TextInput } from "../components/ui.js";
import { DashboardPage } from "./dashboard.js";

const APPROVER_ROLES = ["FINANCE", "TAX", "LEGAL", "QUALITY", "IT_SECURITY"];

/** Landing page differs by role: procurement → control tower, approver → queue, vendor → onboarding. */
export function RoleHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === "VENDOR") return <Navigate to="/my" replace />;
  if (user.role === "BUSINESS") return <Navigate to="/requests" replace />;
  if (APPROVER_ROLES.includes(user.role)) return <Navigate to="/approvals" replace />;
  return <DashboardPage />;
}

/** Vendor entry point: sends them straight to their own onboarding portal. */
export function MyOnboardingPage() {
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "none" | "error">("loading");

  useEffect(() => {
    listVendors()
      .then((vs) => {
        if (vs[0]) setVendorId(vs[0].id);
        else setState("none");
      })
      .catch(() => setState("error"));
  }, []);

  if (vendorId) return <Navigate to={`/vendors/${vendorId}/portal`} replace />;
  if (state === "error") return <ErrorText>We couldn’t load your onboarding. Please try again.</ErrorText>;
  if (state === "none") return <StartRegistration onDone={setVendorId} />;
  return <p className="text-slate-400">Loading your onboarding…</p>;
}

/** A vendor who signed up without an invitation registers their company and goes straight to onboarding. */
function StartRegistration({ onDone }: { onDone: (vendorId: string) => void }) {
  const [legalName, setLegalName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card className="mx-auto max-w-lg text-sm text-slate-600">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          selfRegisterVendor(legalName)
            .then((vendor) => onDone(vendor.id))
            .catch((err: unknown) => {
              setError(err instanceof Error ? err.message : "We couldn’t start your registration. Please try again.");
              setBusy(false);
            });
        }}
      >
        <p>
          No company is linked to your account yet. If a buyer invited you, open the link in their email. Otherwise,
          register your company to start onboarding.
        </p>
        <Field label="Company legal name" error={error ?? undefined}>
          <TextInput value={legalName} onChange={(event) => setLegalName(event.target.value)} required minLength={2} maxLength={200} />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? "Starting…" : "Start registration"}
        </Button>
      </form>
    </Card>
  );
}
