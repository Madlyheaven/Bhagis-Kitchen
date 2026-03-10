import { notFound } from "next/navigation";
import Image from "next/image";
import { db } from "@/lib/db";
import { products } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

type ProductPageProps = {
  params: { slug: string };
};

export default async function ProductPage({ params }: ProductPageProps) {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.slug, params.slug))
    .limit(1);

  if (!product) {
    notFound();
  }

  const images = product.images ?? [];

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:flex-row">
      <section className="flex-1 space-y-4">
        {images[0] && (
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border bg-background">
            <Image
              src={images[0]}
              alt={product.name}
              fill
              className="object-cover"
            />
          </div>
        )}
      </section>
      <section className="flex-1 space-y-4">
        <h1 className="text-2xl font-semibold md:text-3xl">{product.name}</h1>
        {product.description && (
          <p className="text-sm text-muted-foreground md:text-base">
            {product.description}
          </p>
        )}
      </section>
    </main>
  );
}

