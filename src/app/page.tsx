import BentoShowcase from "@/components/BentoShowcase";
import AuthHeader from "@/components/AuthHeader";
import ActivityImageWizard from "@/components/ActivityImageWizard";

export default function Home() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated background layers */}
      <div className="absolute inset-0 z-0">
        {/* Primary animated gradient background */}
        <div 
          className="absolute inset-0 opacity-60"
          style={{
            background: `
              radial-gradient(circle at 20% 80%, rgba(255, 107, 53, 0.3) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, rgba(255, 193, 7, 0.25) 0%, transparent 50%),
              radial-gradient(circle at 40% 40%, rgba(255, 87, 34, 0.2) 0%, transparent 50%),
              linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 107, 53, 0.15) 100%)
            `,
            backgroundSize: '400% 400%, 300% 300%, 500% 500%, 100% 100%',
            animation: 'backgroundShift 20s ease-in-out infinite, gradientPulse 15s ease-in-out infinite'
          }}
        />
        
        {/* Floating orbs */}
        <div className="absolute inset-0">
          <div 
            className="absolute w-96 h-96 rounded-full opacity-20 blur-3xl"
            style={{
              background: 'linear-gradient(45deg, #ff6b35, #ffc107)',
              top: '10%',
              left: '10%',
              animation: 'floatOrb1 25s ease-in-out infinite'
            }}
          />
          <div 
            className="absolute w-80 h-80 rounded-full opacity-15 blur-3xl"
            style={{
              background: 'linear-gradient(135deg, #ff5722, #ff9800)',
              top: '60%',
              right: '15%',
              animation: 'floatOrb2 30s ease-in-out infinite'
            }}
          />
          <div 
            className="absolute w-64 h-64 rounded-full opacity-25 blur-2xl"
            style={{
              background: 'linear-gradient(225deg, #ffc107, #ff6b35)',
              bottom: '20%',
              left: '30%',
              animation: 'floatOrb3 35s ease-in-out infinite'
            }}
          />
        </div>
        
        {/* Animated mesh gradient overlay */}
        <div 
          className="absolute inset-0 opacity-30"
          style={{
            background: `
              conic-gradient(from 0deg at 50% 50%, 
                rgba(255, 107, 53, 0.1) 0deg,
                rgba(255, 193, 7, 0.1) 60deg,
                rgba(255, 87, 34, 0.1) 120deg,
                rgba(255, 152, 0, 0.1) 180deg,
                rgba(255, 107, 53, 0.1) 240deg,
                rgba(255, 193, 7, 0.1) 300deg,
                rgba(255, 107, 53, 0.1) 360deg
              )
            `,
            animation: 'meshRotate 40s linear infinite'
          }}
        />
      </div>
      
      <AuthHeader />
      
      <main className="relative z-10 p-8 sm:p-16 md:p-24 lg:p-32 space-y-10 pt-20">
        <div className="relative">
          {/* Text glow effect */}
          <div 
            className="absolute -inset-4 bg-gradient-to-r from-orange-500/20 via-yellow-500/20 to-red-500/20 blur-xl rounded-lg opacity-0 animate-pulse"
            style={{ animation: 'textGlow 3s ease-in-out infinite' }}
          />
          
          <h1 
            className="relative text-5xl sm:text-6xl font-bold bg-gradient-to-r from-orange-400 via-yellow-400 to-red-400 bg-clip-text text-transparent drop-shadow-2xl animate-fadeInUp"
            style={{
              textShadow: '0 0 30px rgba(255, 107, 53, 0.5), 0 0 60px rgba(255, 193, 7, 0.3)',
              animation: 'textFloat 6s ease-in-out infinite'
            }}
          >
            Fall Activities
          </h1>
          
          <p 
            className="text-white/90 drop-shadow-lg mt-3 text-lg sm:text-xl font-medium animate-fadeInUp"
            style={{ 
              animationDelay: '0.5s',
              textShadow: '0 2px 10px rgba(0,0,0,0.3)'
            }}
          >
            Your fall activities app is ready!
          </p>
        </div>

        {/* Additional content section */}
        <div className="space-y-8 py-16">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <div className="text-center lg:text-left">
                <p className="text-white/80 text-lg mb-6">
                  Discover amazing fall activities and create beautiful memories
                </p>
                <div className="flex flex-col sm:flex-row gap-4 lg:justify-start justify-center">
                  <a 
                    href="/dashboard" 
                    className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white font-semibold rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    🏠 Go to Dashboard
                  </a>
                  <a 
                    href="#activities" 
                    className="inline-flex items-center px-6 py-3 bg-white/10 border border-white/20 text-white font-semibold rounded-lg transition-all duration-200 hover:bg-white/20 backdrop-blur-sm"
                  >
                    🍂 Explore Activities
                  </a>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <ActivityImageWizard />
            </div>
          </section>
        </div>

        {/* Bento Grid - moved much further down */}
        <section id="activities" className="pt-16 -mx-8 sm:-mx-16 md:-mx-24 lg:-mx-32">
          <BentoShowcase />
        </section>
      </main>
    </div>
  );
}
