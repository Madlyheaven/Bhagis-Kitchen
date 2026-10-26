import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FoodCategoryPage } from "@/components/food/FoodCategoryPage";
import type { DishCategory } from "@/data/food-menu";

// Slug → DishCategory mapping
export const dynamicParams = false;

const slugToCategory: Record<string, DishCategory> = {
  "starters-fry-items": "Starters & Fry Items",
  pulavs: "Pulavs",
  "curries-gravies": "Curries & Gravies",
  combos: "Combos",
};

export function generateStaticParams() {
  return Object.keys(slugToCategory).map((cat) => ({ cat }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cat: string }>;
}): Promise<Metadata> {
  const { cat } = await params;
  const category = slugToCategory[cat];
  if (!category) return {};
  return {
    title: `${category} | Bhagi's Kitchen - Pulavs & Curries`,
    description: `Order fresh ${category} from Bhagi's Kitchen. Made daily, delivered hot. Order before 10 AM for lunch,  5 PM for dinner.`,
    alternates: { canonical: `/food/category/${cat}` },
  };
}

export default async function FoodCategoryRoute({
  params,
}: {
  params: Promise<{ cat: string }>;
}) {
  const { cat } = await params;
  const category = slugToCategory[cat];

  if (!category) return notFound();

  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-[#F8F8F8]"
          aria-label="Loading food category"
        />
      }
    >
      <FoodCategoryPage category={category} />
    </Suspense>
  );
}
