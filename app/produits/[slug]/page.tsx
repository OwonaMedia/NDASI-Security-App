import { notFound } from "next/navigation";
import ProductPage from "../../../components/ProductPage";
import { PRODUCTS } from "../../../lib/products";
export const dynamicParams = false;
export const generateStaticParams = () => PRODUCTS.map((p) => ({ slug: p.slug }));
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!PRODUCTS.some((p) => p.slug === slug)) notFound();
  return <ProductPage slug={slug} />;
}
