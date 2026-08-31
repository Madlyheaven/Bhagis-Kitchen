import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

/** Shown instantly while the Reels JS chunk is loading (next/dynamic fallback) */
export function ReelsSkeleton({ dark = false }: { dark?: boolean }) {
  const cardBg = dark ? "bg-[#1A0000]" : "bg-white";
  const skelBg = dark ? "bg-white/10" : "bg-black/5";

  return (
    <section className={dark ? "bg-[#0D0000] py-14" : "bg-[#F9F5ED] py-14"}>
      <div className="site-container">
        {/* Header skeleton */}
        <div className="flex flex-col items-center gap-3 mb-10">
          <Skeleton className={`h-3 w-32 rounded-full ${skelBg}`} />
          <Skeleton className={`h-8 w-64 rounded-full ${skelBg}`} />
          <Skeleton className={`h-3 w-80 rounded-full ${skelBg}`} />
        </div>

        {/* Cards row */}
        <div className="flex gap-4 overflow-hidden pb-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card
              key={i}
              className={`flex-shrink-0 w-[300px] h-[520px] sm:w-[320px] sm:h-[540px] border-none shadow-none ${cardBg}`}
            >
              <CardHeader>
                <Skeleton className={`h-4 w-4/5 ${skelBg}`} />
                <Skeleton className={`h-4 w-2/3 ${skelBg}`} />
              </CardHeader>
              <CardContent>
                <Skeleton className={`h-[300px] w-full rounded ${skelBg}`} />
              </CardContent>
              <CardFooter className="gap-2">
                <Skeleton className={`h-8 w-20 ${skelBg}`} />
                <Skeleton className={`h-8 w-20 ${skelBg}`} />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
