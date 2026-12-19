import { AdminLegacyRedirect } from "./redirect";

export function generateStaticParams() {
  return [
    { slug: [] },
    { slug: ["approvals"] },
    { slug: ["areas"] },
    { slug: ["attendance"] },
    { slug: ["certificates"] },
    { slug: ["dashboard"] },
    { slug: ["executives"] },
    { slug: ["hostels"] },
    { slug: ["licenses"] },
    { slug: ["login"] },
    { slug: ["members"] },
    { slug: ["notifications"] },
    { slug: ["profile"] },
    { slug: ["subscription"] },
    { slug: ["meetings"] },
    { slug: ["meetings", "create"] },
    { slug: ["area", "dashboard"] },
    { slug: ["area", "documents"] },
    { slug: ["area", "hostels"] },
    { slug: ["area", "licenses"] },
    { slug: ["area", "meetings"] },
    { slug: ["area", "members"] },
    { slug: ["area", "notifications"] },
    { slug: ["area", "profile"] },
    { slug: ["area", "subscription"] },
  ];
}

export default function AdminRedirectPage() {
  return <AdminLegacyRedirect />;
}
