import { useEffect, useRef, useState, useCallback } from "react";
import { useSubmitScore } from "@/hooks/use-scores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, RotateCcw, Trophy, ArrowUp, ArrowDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";

// --- Game Constants ---
const GRAVITY = 0.6;
const JUMP_FORCE = -12;
const SPEED_INITIAL = 5;
const SPEED_INCREMENT = 0.001;
const OBSTACLE_SPAWN_RATE = 100; // Frames

interface GameState {
  isPlaying: boolean;
  isGameOver: boolean;
  score: number;
}

export function GameCanvas() {
  const isMobile = useIsMobile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isGameOver: false,
    score: 0,
  });
  const [username, setUsername] = useState("");
  const submitScore = useSubmitScore();

  // Mutable game logic state (refs for performance in game loop)
  const playerRef = useRef({
    x: 50,
    y: 0, // Will be set relative to ground
    width: 30,
    height: 50,
    dy: 0,
    isJumping: false,
    isCrouching: false,
    color: "#84ff2e", // Primary neon green
  });

  const gameRef = useRef({
    obstacles: [] as { x: number; y: number; width: number; height: number; type: 'box' | 'bird' }[],
    speed: SPEED_INITIAL,
    frame: 0,
    groundY: 300,
  });

  // Track pressed keys and touch buttons
  const keysRef = useRef({
    jump: false,
    crouch: false,
  });

  // Particle system for visual effects
  const particlesRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
  }>>([]);

  // --- Input Handling ---
  const handleJump = useCallback(() => {
    if (gameState.isPlaying && !gameState.isGameOver) {
      if (!playerRef.current.isJumping) {
        playerRef.current.dy = JUMP_FORCE;
        playerRef.current.isJumping = true;
      }
    }
  }, [gameState]);

  const handleCrouchStart = useCallback(() => {
    if (gameState.isPlaying && !gameState.isGameOver) {
      playerRef.current.isCrouching = true;
      keysRef.current.crouch = true;
    }
  }, [gameState]);

  const handleCrouchEnd = useCallback(() => {
    playerRef.current.isCrouching = false;
    keysRef.current.crouch = false;
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!gameState.isPlaying || gameState.isGameOver) {
        if (e.code === "Space" && !gameState.isPlaying && !gameState.isGameOver) startGame();
        return;
    }

    // Jump: Space, ArrowUp, W
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      handleJump();
    }
    // Crouch: ArrowDown, Ctrl, S
    if (e.code === "ArrowDown" || e.code === "ControlLeft" || e.code === "KeyS") {
      handleCrouchStart();
    }
  }, [gameState, handleJump, handleCrouchStart]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code === "ArrowDown" || e.code === "ControlLeft" || e.code === "KeyS") {
      handleCrouchEnd();
    }
  }, [handleCrouchEnd]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);


  // --- Game Loop ---
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const game = gameRef.current;
    const player = playerRef.current;

    // Clear Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Background (Simple grid effect)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.beginPath();
    for (let i = 0; i < canvas.width; i += 50) {
      ctx.moveTo(i - (game.frame * game.speed) % 50, 0);
      ctx.lineTo(i - (game.frame * game.speed) % 50, canvas.height);
    }
    ctx.stroke();

    // Draw Ground
    ctx.fillStyle = "#2d3748"; // Dark gray ground
    ctx.fillRect(0, game.groundY, canvas.width, 2);
    
    // Logic Update
    if (gameState.isPlaying && !gameState.isGameOver) {
      game.speed += SPEED_INCREMENT;
      game.frame++;
      setGameState(prev => ({ ...prev, score: Math.floor(game.frame / 5) }));

      // Player Physics
      player.dy += GRAVITY;
      player.y += player.dy;

      // Ground Collision
      if (player.y + player.height > game.groundY) {
        player.y = game.groundY - player.height;
        player.dy = 0;
        player.isJumping = false;
      }

      // Crouching logic (halve height)
      if (player.isCrouching) {
         player.height = 25;
         // Adjust Y if on ground so we don't float
         if(!player.isJumping) player.y = game.groundY - 25;
      } else {
         player.height = 50;
         // If uncrouching into ground, push up
         if(player.y + 50 > game.groundY) player.y = game.groundY - 50;
      }

      // Obstacle Spawning
      if (game.frame % OBSTACLE_SPAWN_RATE === 0) {
        const type = Math.random() > 0.5 ? 'box' : 'bird';
        if (type === 'box') {
          game.obstacles.push({
            x: canvas.width,
            y: game.groundY - 40,
            width: 30,
            height: 40,
            type: 'box'
          });
        } else {
           // Bird (fly high, need to crouch)
           // Actually, let's make it simpler for "medium" difficulty:
           // Birds fly LOW so you must jump, or HIGH so you must crouch?
           // Let's go with classic: Boxes to jump over.
           // Occasional "low ceiling" to crouch under.
           
           if(Math.random() > 0.7) {
               // Floating platform/barrier you must crouch under
               game.obstacles.push({
                   x: canvas.width,
                   y: game.groundY - 90, // Higher up
                   width: 50,
                   height: 40,
                   type: 'bird' // Actually a floating block
               });
           } else {
               game.obstacles.push({
                x: canvas.width,
                y: game.groundY - 40,
                width: 30,
                height: 40,
                type: 'box'
              });
           }
        }
      }

      // Obstacle Logic
      for (let i = game.obstacles.length - 1; i >= 0; i--) {
        const obs = game.obstacles[i];
        obs.x -= game.speed;

        // Collision Detection (AABB)
        if (
          player.x < obs.x + obs.width &&
          player.x + player.width > obs.x &&
          player.y < obs.y + obs.height &&
          player.y + player.height > obs.y
        ) {
          // Collision!
          setGameState(prev => ({ ...prev, isGameOver: true }));
        }

        // Cleanup off-screen
        if (obs.x + obs.width < 0) {
          game.obstacles.splice(i, 1);
        }
      }
    }

    // --- Drawing ---

    // Draw Parallax Background
    const bgLayers = [
      { offset: 0.3, color: "rgba(100, 100, 150, 0.1)" },
      { offset: 0.6, color: "rgba(80, 80, 120, 0.15)" }
    ];
    
    bgLayers.forEach(layer => {
      const scrollOffset = (game.frame * game.speed * layer.offset) % 400;
      ctx.fillStyle = layer.color;
      for (let i = -1; i < Math.ceil(canvas.width / 400) + 1; i++) {
        const x = i * 400 - scrollOffset;
        ctx.fillRect(x, 0, 400, game.groundY - 20);
        // Draw vertical accent lines
        ctx.strokeStyle = layer.color.replace(/[\d.]+\)/, "0.3)");
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 50, 0);
        ctx.lineTo(x + 50, game.groundY - 20);
        ctx.stroke();
      }
    });

    // Draw Ground with gradient
    const groundGradient = ctx.createLinearGradient(0, game.groundY - 10, 0, game.groundY + 20);
    groundGradient.addColorStop(0, "#404856");
    groundGradient.addColorStop(1, "#2a2e38");
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, game.groundY - 10, canvas.width, 30);
    
    // Ground edge highlight
    ctx.strokeStyle = "#84ff2e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, game.groundY);
    ctx.lineTo(canvas.width, game.groundY);
    ctx.stroke();

    // Draw Player Character (stick figure style with better detail)
    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y);
    
    // Head
    ctx.fillStyle = player.color;
    ctx.shadowBlur = 20;
    ctx.shadowColor = player.color;
    const headRadius = player.isCrouching ? 6 : 8;
    ctx.beginPath();
    ctx.arc(0, headRadius, headRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(-2.5, headRadius - 1, 2, 0, Math.PI * 2);
    ctx.arc(2.5, headRadius - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Body
    const bodyLength = player.isCrouching ? 12 : 24;
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, headRadius * 2);
    ctx.lineTo(0, headRadius * 2 + bodyLength);
    ctx.stroke();
    
    // Arms
    const armOffset = player.isJumping ? -5 : 8;
    ctx.beginPath();
    ctx.moveTo(-6, headRadius * 2 + 6);
    ctx.lineTo(6, headRadius * 2 + 6);
    ctx.stroke();
    
    // Legs
    if (!player.isCrouching) {
      ctx.beginPath();
      ctx.moveTo(0, headRadius * 2 + bodyLength);
      const legOffset = Math.sin(game.frame * 0.1) * 3;
      ctx.lineTo(-4, headRadius * 2 + bodyLength + 10 + legOffset);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, headRadius * 2 + bodyLength);
      ctx.lineTo(4, headRadius * 2 + bodyLength + 10 - legOffset);
      ctx.stroke();
    }
    
    ctx.shadowBlur = 0;
    ctx.restore();

    // Draw Obstacles with better visuals
    game.obstacles.forEach((obs, idx) => {
      ctx.save();
      
      if (obs.type === 'box') {
        // Metallic box
        const boxGradient = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
        boxGradient.addColorStop(0, "#ff6b6b");
        boxGradient.addColorStop(0.5, "#ff4444");
        boxGradient.addColorStop(1, "#cc0000");
        ctx.fillStyle = boxGradient;
        
        ctx.shadowBlur = 15;
        ctx.shadowColor = "rgba(255, 68, 68, 0.6)";
        
        // Draw box
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        
        // Highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.width - 4, obs.height / 3);
        
        // Border
        ctx.strokeStyle = "#990000";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      } else {
        // Floating barrier
        const barrierGradient = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.width, obs.y);
        barrierGradient.addColorStop(0, "#ff8c42");
        barrierGradient.addColorStop(0.5, "#ff6b2e");
        barrierGradient.addColorStop(1, "#ff8c42");
        ctx.fillStyle = barrierGradient;
        
        ctx.shadowBlur = 20;
        ctx.shadowColor = "rgba(255, 140, 66, 0.5)";
        
        // Draw with rounded corners
        const radius = 8;
        ctx.beginPath();
        ctx.moveTo(obs.x + radius, obs.y);
        ctx.lineTo(obs.x + obs.width - radius, obs.y);
        ctx.quadraticCurveTo(obs.x + obs.width, obs.y, obs.x + obs.width, obs.y + radius);
        ctx.lineTo(obs.x + obs.width, obs.y + obs.height - radius);
        ctx.quadraticCurveTo(obs.x + obs.width, obs.y + obs.height, obs.x + obs.width - radius, obs.y + obs.height);
        ctx.lineTo(obs.x + radius, obs.y + obs.height);
        ctx.quadraticCurveTo(obs.x, obs.y + obs.height, obs.x, obs.y + obs.height - radius);
        ctx.lineTo(obs.x, obs.y + radius);
        ctx.quadraticCurveTo(obs.x, obs.y, obs.x + radius, obs.y);
        ctx.closePath();
        ctx.fill();
        
        // Pattern
        ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
        ctx.lineWidth = 1;
        for (let i = 0; i < obs.width; i += 10) {
          ctx.beginPath();
          ctx.moveTo(obs.x + i, obs.y);
          ctx.lineTo(obs.x + i, obs.y + obs.height);
          ctx.stroke();
        }
      }
      
      ctx.shadowBlur = 0;
      ctx.restore();
    });

    // Update and draw particles
    const particles = particlesRef.current;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2; // Gravity
      p.life -= 0.02;
      
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        ctx.fillStyle = p.color.replace(/[\d.]+\)/, p.life.toString() + ")");
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Create particles on jump
    if (gameState.isPlaying && !player.isJumping && player.dy === 0 && game.frame % 3 === 0) {
      for (let i = 0; i < 2; i++) {
        particles.push({
          x: player.x + player.width / 2 + (Math.random() - 0.5) * 10,
          y: player.y + player.height,
          vx: (Math.random() - 0.5) * 4,
          vy: Math.random() * 2 - 1,
          life: 1,
          color: "rgba(132, 255, 46, 0.8)"
        });
      }
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [gameState.isPlaying, gameState.isGameOver]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  const startGame = () => {
    // Reset Game
    playerRef.current.y = 0;
    playerRef.current.dy = 0;
    gameRef.current.obstacles = [];
    gameRef.current.score = 0;
    gameRef.current.frame = 0;
    gameRef.current.speed = SPEED_INITIAL;
    
    setGameState({
      isPlaying: true,
      isGameOver: false,
      score: 0,
    });
  };

  const handleSubmitScore = async () => {
      if (!username.trim()) return;
      try {
          await submitScore.mutateAsync({ username, score: gameState.score });
          // Reset for new game but keep score visible
          setGameState(prev => ({ ...prev, isPlaying: false }));
      } catch (e) {
          console.error(e);
      }
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto aspect-[16/9] bg-black/50 rounded-xl overflow-hidden border-2 border-primary/20 shadow-2xl backdrop-blur-sm">
      <canvas
        ref={canvasRef}
        width={800}
        height={450}
        className="w-full h-full block"
      />

      {/* Start Screen */}
      <AnimatePresence>
        {!gameState.isPlaying && !gameState.isGameOver && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-10"
          >
            <h2 className="text-5xl font-display text-primary neon-text mb-2">PARKOUR UNLIMITED</h2>
            <p className="text-muted-foreground mb-8">Ready to run?</p>
            
            {!isMobile && (
              <div className="flex gap-8 mb-8 text-sm text-gray-400 font-mono">
                  <div className="flex flex-col items-center gap-2">
                      <div className="flex gap-1">
                          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20"><ArrowUp className="w-4 h-4" /></kbd>
                          <span className="self-center">/</span>
                          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20">W</kbd>
                          <span className="self-center">/</span>
                          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20">SPACE</kbd>
                      </div>
                      <span>JUMP</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                      <div className="flex gap-1">
                          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20"><ArrowDown className="w-4 h-4" /></kbd>
                          <span className="self-center">/</span>
                          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20">S</kbd>
                          <span className="self-center">/</span>
                          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20">CTRL</kbd>
                      </div>
                      <span>CROUCH</span>
                  </div>
              </div>
            )}

            <Button 
                size="lg" 
                onClick={startGame}
                className="text-xl px-12 py-6 rounded-none bg-primary text-black hover:bg-primary/90 font-display uppercase tracking-widest clip-path-polygon"
            >
              <Play className="mr-2 w-6 h-6" /> Start Run
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Screen */}
      <AnimatePresence>
        {gameState.isGameOver && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 p-6"
          >
            <h2 className="text-6xl font-display text-destructive neon-text mb-4">GAME OVER</h2>
            <div className="text-3xl mb-8 font-mono">
                SCORE: <span className="text-primary">{gameState.score}</span>
            </div>

            {!submitScore.isSuccess ? (
                <div className="bg-card p-6 rounded-lg border border-border w-full max-w-sm space-y-4">
                    <h3 className="text-xl font-bold text-center">Save Your Record</h3>
                    <div className="flex gap-2">
                        <Input 
                            placeholder="ENTER NAME" 
                            className="font-mono uppercase bg-black/20"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            maxLength={10}
                        />
                        <Button 
                            onClick={handleSubmitScore} 
                            disabled={submitScore.isPending || !username}
                            className="bg-accent hover:bg-accent/90"
                        >
                            {submitScore.isPending ? "SAVING..." : "SUBMIT"}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="text-green-400 text-xl font-bold mb-6 flex items-center gap-2">
                    <Trophy className="w-6 h-6" /> Score Submitted!
                </div>
            )}

            <Button 
                variant="outline" 
                size="lg" 
                onClick={startGame}
                className="mt-8 border-primary/50 text-primary hover:bg-primary/10 hover:text-primary font-display"
            >
              <RotateCcw className="mr-2 w-5 h-5" /> TRY AGAIN
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD */}
      {gameState.isPlaying && (
          <div className="absolute top-4 right-4 bg-black/40 backdrop-blur px-4 py-2 rounded border border-white/10">
              <span className="text-2xl font-mono text-white font-bold">{gameState.score}</span>
          </div>
      )}

      {/* Mobile Controls */}
      {isMobile && gameState.isPlaying && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 z-30">
              <button
                onTouchStart={handleCrouchStart}
                onTouchEnd={handleCrouchEnd}
                onMouseDown={handleCrouchStart}
                onMouseUp={handleCrouchEnd}
                onMouseLeave={handleCrouchEnd}
                className="px-6 py-3 bg-accent text-black font-bold rounded-lg active:bg-accent/80 touch-none"
              >
                CROUCH
              </button>
              <button
                onTouchStart={handleJump}
                className="px-6 py-3 bg-primary text-black font-bold rounded-lg active:bg-primary/80 touch-none"
              >
                JUMP
              </button>
          </div>
      )}
    </div>
  );
}
