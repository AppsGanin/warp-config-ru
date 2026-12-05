import type { Metadata } from "next";
import { FormatLanding } from "@/components/FormatLanding";
import { FORMAT_PAGES } from "@/config/seo-content";
import { formatMetadata } from "@/lib/seo";

const page = FORMAT_PAGES.amneziawg;

export const metadata: Metadata = formatMetadata(page);

export default function Page() {
  return <FormatLanding page={page} format="amneziawg" />;
}
