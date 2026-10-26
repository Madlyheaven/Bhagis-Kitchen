import { foodMenu } from "@/data/food-menu";
import { FreshFoodProductClient } from "./client";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { searchDescription } from "@/lib/seo";

export function generateStaticParams() {
  return foodMenu.map((dish) => ({
    id: dish.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const dish = foodMenu.find((item) => item.id === id);
  if (!dish) return {};

  return {
    title: `${dish.name} | Bhagi's Kitchen`,
    description: searchDescription(dish.description),
    alternates: { canonical: `/food/${id}` },
  };
}

export default async function FreshFoodProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  if (!foodMenu.find((d) => d.id === id)) {
    return notFound();
  }
  
  return <FreshFoodProductClient id={id} />;
}
