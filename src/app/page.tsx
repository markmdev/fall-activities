import BentoShowcase from "@/components/BentoShowcase";
import AuthHeader from "@/components/AuthHeader";
import ActivityImageWizard from "@/components/ActivityImageWizard";

export default function Home() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="animated-background"></div>
      
      <AuthHeader />
      
      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen p-8 sm:p-16 md:p-24 lg:p-32">
        <div className="relative text-center space-y-6">
          {/* Text glow effect */}
          <div
            className="absolute -inset-4 bg-gradient-to-r from-orange-500/20 via-yellow-500/20 to-red-500/20 blur-xl rounded-lg opacity-0 animate-pulse"
            style={{ animation: "textGlow 3s ease-in-out infinite" }}
          />

          <div className="space-y-4">
            <h1
              className="relative text-5xl sm:text-6xl font-bold text-white drop-shadow-2xl animate-fadeInUp"
              style={{
                textShadow:
                  "0 0 30px rgba(255, 107, 53, 0.5), 0 0 60px rgba(255, 193, 7, 0.3)",
                animation: "textFloat 6s ease-in-out infinite",
              }}
            >
              fall activities
            </h1>
            <p className="text-2xl text-white/90 font-semibold">
              your new life starts here
            </p>
            <p className="text-white/80 max-w-2xl mx-auto text-lg">
              take a selfie. get photos of your jetsetter lifestyle. no actual travel required.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/generate"
              className="inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-semibold rounded-full transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              do fun things from home
            </a>
            <a
              href="/feed"
              className="inline-flex items-center justify-center px-6 py-3 bg-white/10 border border-white/20 text-white font-semibold rounded-full transition-all duration-200 hover:bg-white/20 backdrop-blur-sm"
            >
              peek at the feed
            </a>
          </div>
        </div>

        {/* Social proof */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl mt-14">
          {["\"my friends think i'm in japan rn\"", "\"finally experiencing everything i've wanted to do\"", "\"i've been to 12 countries this month and i haven't left the dogpatch\""]
            .map((quote) => (
              <div
                key={quote}
                className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl p-6 text-center text-white/90 text-sm"
              >
                {quote}
              </div>
            ))}
        </div>

        {/* How it works */}
        <div className="w-full max-w-3xl mt-14">
          <div className="rounded-3xl border border-white/20 bg-white/5 backdrop-blur-xl p-8">
            <p className="text-sm uppercase tracking-[0.3em] text-white/50 mb-4 text-center">
              how it works
            </p>
            <ol className="space-y-4 text-white/90">
              {[
                "take a selfie (that's it, no typing)",
                "ai drops you into fall activities worldwide",
                "post to spice up your feed",
                "repeat until winter",
              ].map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="text-white/50 font-semibold">{index + 1}.</span>
                  <span className="text-lg">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Bento Grid - moved much further down */}
        <section id="activities" className="pt-16 -mx-8 sm:-mx-16 md:-mx-24 lg:-mx-32">
          <BentoShowcase />
        </section>

        {/* Footer CTA */}
        <div className="mt-16 text-center max-w-2xl">
          <p className="text-white/80 text-xl mb-6">
            your couch called. it wants you to see the world from it.
          </p>
          <a
            href="/generate"
            className="inline-flex items-center justify-center px-6 py-3 bg-white text-black font-semibold rounded-full hover:bg-white/90 transition"
          >
            start a new adventure
          </a>
        </div>
      </main>
    </div>
  );
}
