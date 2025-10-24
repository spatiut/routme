import SearchBar from "@/components/searchbar";
import FaqSection from "@/components/faq";

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* ✅ Hero Section (Background + SearchBar) */}
      <div className="relative h-[400px] w-full">
        <div
          className="absolute inset-0 bg-cover bg-center z-0"
          style={{ backgroundImage: "url('/istambul.jpg')" }}
        />
        <div className="absolute inset-0 bg-black/40 z-10" />
        <div className="relative z-20 flex h-full items-center justify-center">
          <SearchBar />
        </div>
      </div>

      {/* ✅ SSS Bölümü */}
      <div className="mt-10">
        <FaqSection />
      </div>
    </div>
  );
}