import { redirect } from "next/navigation";

// Short address for the super admin space.
export function GET() {
  redirect("/staff/admin");
}
