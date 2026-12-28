import { redirect } from "next/navigation";

// Profile and settings now live together in the unified account hub.
export default function SettingsRedirect() {
  redirect("/profile");
}
