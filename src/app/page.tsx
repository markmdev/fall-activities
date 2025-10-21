import BentoShowcase from "@/components/BentoShowcase";
import AuthHeader from "@/components/AuthHeader";

export default function Home() {
  return (
    <div className="min-h-screen relative">
      {/* Background overlay for better text readability */}
      <div className="absolute inset-0 bg-black/10 backdrop-blur-[1px]"></div>
      
      <AuthHeader />
      
      <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 space-y-10 pt-20">
        <div>
          <h1 className="text-5xl sm:text-6xl font-bold text-white drop-shadow-lg">Fall Activities</h1>
          <p className="text-white/90 drop-shadow-md mt-3">Your fall activities app is ready!</p>
        </div>

        {/* Bento Grid */}
        <section className="pt-6 -mx-8 sm:-mx-16 md:-mx-24 lg:-mx-32">
          <BentoShowcase />
        </section>
      </main>
    </div>
  );
}
