import { GameCanvas } from "@/components/GameCanvas";
import { Leaderboard } from "@/components/Leaderboard";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LogOut, User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Home() {
  const { user, isAuthenticated, isLoading, logout, isLoggingOut } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-primary animate-pulse font-display text-2xl">LOADING...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-white flex flex-col items-center justify-center p-4">
        <motion.h1 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-6xl md:text-8xl font-display font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white to-white/50 neon-text text-center mb-12"
        >
          PARKOUR
          <span className="block text-4xl md:text-6xl text-primary mt-2">UNLIMITED</span>
        </motion.h1>
        <Button 
          size="lg" 
          onClick={() => window.location.href = "/api/login"}
          className="text-xl px-12 py-8 rounded-none bg-primary text-black hover:bg-primary/90 font-display uppercase tracking-widest h-auto"
        >
          Login to Play
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-white p-4 md:p-8">
      
      {/* Background ambient glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none z-0" />
      
      <div className="fixed top-4 right-4 z-50 flex items-center gap-4 bg-black/40 backdrop-blur p-2 rounded-full border border-white/10">
        <div className="flex items-center gap-3 px-2">
          <Avatar className="h-8 w-8 border border-primary/50">
            <AvatarImage src={user?.profileImageUrl || ""} />
            <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
          </Avatar>
          <span className="text-sm font-mono font-bold hidden md:inline">{user?.firstName || "RUNNER"}</span>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => logout()} 
          disabled={isLoggingOut}
          className="rounded-full hover:bg-white/10 text-white/70 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <main className="relative z-10 max-w-7xl mx-auto space-y-12">
        
        {/* Header */}
        <header className="text-center space-y-4 pt-8">
          <motion.h1 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-6xl md:text-8xl font-display font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white to-white/50 neon-text"
          >
            PARKOUR
            <span className="block text-4xl md:text-6xl text-primary mt-2">UNLIMITED</span>
          </motion.h1>
          <p className="text-muted-foreground font-mono text-sm md:text-base max-w-md mx-auto">
            RUN. JUMP. SLIDE. SURVIVE.
          </p>
        </header>

        {/* Game Area */}
        <section className="w-full">
            <GameCanvas />
        </section>

        {/* Info & Leaderboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-12">
            
            {/* Instructions / Info */}
            <div className="lg:col-span-1 space-y-8">
                <div className="glass-panel rounded-xl p-6 border-l-4 border-accent">
                    <h3 className="text-xl font-display text-accent mb-4">HOW TO PLAY</h3>
                    <ul className="space-y-4 text-sm text-gray-300">
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded bg-accent/20 flex items-center justify-center text-accent shrink-0">1</span>
                            <span>Speed increases over time. Reflexes are key.</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded bg-accent/20 flex items-center justify-center text-accent shrink-0">2</span>
                            <span>Jump over <span className="text-red-400 font-bold">RED BOXES</span>.</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded bg-accent/20 flex items-center justify-center text-accent shrink-0">3</span>
                            <span>Slide under <span className="text-red-400 font-bold">FLOATING BARRIERS</span>.</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="w-6 h-6 rounded bg-accent/20 flex items-center justify-center text-accent shrink-0">4</span>
                            <span>Compete for the top spot on the global leaderboard.</span>
                        </li>
                    </ul>
                </div>

                <div className="text-xs text-center text-muted-foreground font-mono">
                    VER 1.0.0 • POWERED BY CANVAS ENGINE
                </div>
            </div>

            {/* Leaderboard */}
            <div className="lg:col-span-2">
                <Leaderboard />
            </div>
        </div>
      </main>
    </div>
  );
}
