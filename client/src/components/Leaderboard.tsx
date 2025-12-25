import { useScores } from "@/hooks/use-scores";
import { Trophy, Medal, User } from "lucide-react";
import { motion } from "framer-motion";

export function Leaderboard() {
  const { data: scores, isLoading, error } = useScores();

  if (isLoading) return <div className="text-center py-8 text-primary animate-pulse">LOADING DATA...</div>;
  if (error) return <div className="text-center py-8 text-destructive">COULD NOT LOAD SCORES</div>;

  // Sort by score descending and take top 10
  const topScores = scores?.sort((a, b) => b.score - a.score).slice(0, 10) || [];

  return (
    <div className="w-full bg-card rounded-xl border border-white/5 overflow-hidden shadow-2xl">
      <div className="p-6 border-b border-white/5 bg-white/[0.02]">
        <h3 className="text-xl font-display uppercase tracking-wider flex items-center gap-3 text-accent-foreground">
          <Trophy className="w-5 h-5 text-accent" />
          Global Top 10
        </h3>
      </div>
      
      <div className="divide-y divide-white/5">
        {topScores.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground font-mono">
                NO RECORDS YET. BE THE FIRST!
            </div>
        ) : (
            topScores.map((score, index) => (
            <motion.div 
                key={score.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center justify-between p-4 hover:bg-white/[0.03] transition-colors group"
            >
                <div className="flex items-center gap-4">
                <div className={`
                    w-8 h-8 flex items-center justify-center rounded font-mono font-bold text-sm
                    ${index === 0 ? 'bg-yellow-500/20 text-yellow-500' : ''}
                    ${index === 1 ? 'bg-gray-400/20 text-gray-400' : ''}
                    ${index === 2 ? 'bg-amber-700/20 text-amber-700' : ''}
                    ${index > 2 ? 'bg-white/5 text-muted-foreground' : ''}
                `}>
                    {index <= 2 ? <Medal className="w-4 h-4" /> : `#${index + 1}`}
                </div>
                <div className="font-mono font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                    {score.username}
                </div>
                </div>
                <div className="font-display text-lg text-accent">
                {score.score.toLocaleString()}
                </div>
            </motion.div>
            ))
        )}
      </div>
    </div>
  );
}
