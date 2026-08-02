import { foodMenu } from "@/data/food-menu";
import { FreshFoodProductClient } from "./client";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return foodMenu.map((dish) => ({
    id: dish.id,
  }));
}

export default async function FreshFoodProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  if (!foodMenu.find((d) => d.id === id)) {
    return notFound();
  }
  
  return <FreshFoodProductClient id={id} />;
}
