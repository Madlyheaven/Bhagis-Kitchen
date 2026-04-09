export default function StoreLoading() {
  return (
    <div
      className="fixed inset-x-0 top-0 z-[9999] h-[3px] overflow-hidden"
      role="progressbar"
      aria-label="Page loading"
    >
      <div className="animate-loading-bar h-full w-full bg-gradient-to-r from-[#2D6A4F] via-[#52B788] to-[#2D6A4F] bg-[length:200%_100%]" />
    </div>
  );
}
