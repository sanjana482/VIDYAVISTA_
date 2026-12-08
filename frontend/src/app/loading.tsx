export default function Loading() {
  return (
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center bg-gradient-to-b from-[#F5FAFE] to-white px-4">
      <div className="relative flex h-20 w-20 items-center justify-center">
        {/* Outer glowing ring */}
        <span className="absolute inset-0 rounded-full border-4 border-[#0795DC]/20 border-t-[#0795DC] animate-spin" />
        {/* Inner reverse ring */}
        <span
          className="absolute inset-2.5 rounded-full border-4 border-[#EC0E58]/20 border-b-[#EC0E58]"
          style={{ animation: "spin 0.9s linear infinite reverse" }}
        />
        {/* Center branded monogram */}
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#0A5C91] via-[#0795DC] to-[#EC0E58] text-sm font-black text-white shadow-lg">
          V
        </div>
      </div>

      <p className="mt-5 text-sm font-extrabold tracking-wide text-[#0B2A47]">
        Loading VidyaVista
      </p>
      <p className="mt-1 text-xs font-medium text-[#64748B]">
        Finding the best schools for you...
      </p>

      <div className="mt-4 flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-[#0A5C91] animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="h-2 w-2 rounded-full bg-[#0795DC] animate-bounce" style={{ animationDelay: "150ms" }} />
        <span className="h-2 w-2 rounded-full bg-[#EC0E58] animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
    </div>
  );
}
