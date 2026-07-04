import { LabPageClient } from "@/components/lab/LabPageClient";
import { getAllLabPlugins } from "@/labs/registry";

export function generateStaticParams() {
  return getAllLabPlugins().map((lab) => ({ slug: lab.slug }));
}

export default async function LabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LabPageClient slug={slug} />;
}
