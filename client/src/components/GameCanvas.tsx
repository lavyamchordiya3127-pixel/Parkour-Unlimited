import { useEffect, useRef, useState, useCallback } from "react";
import { useSubmitScore } from "@/hooks/use-scores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Play, RotateCcw, Trophy } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";

// --- Game Constants ---
const GRAVITY = 0.6;
const JUMP_FORCE = -12;

// Difficulty settings
const DIFFICULTIES = {
  easy: {
    name: "EASY",
    speedInitial: 3,
    speedIncrement: 0.0005,
    spawnRate: 150,
    playerSpeed: 3,
    color: "#4ade80",
  },
  medium: {
    name: "MEDIUM",
    speedInitial: 5,
    speedIncrement: 0.001,
    spawnRate: 100,
    playerSpeed: 4,
    color: "#84ff2e",
  },
  hard: {
    name: "HARD",
    speedInitial: 7,
    speedIncrement: 0.0015,
    spawnRate: 70,
    playerSpeed: 5,
    color: "#ff8c42",
  },
  expert: {
    name: "EXPERT",
    speedInitial: 9,
    speedIncrement: 0.002,
    spawnRate: 50,
    playerSpeed: 6,
    color: "#ff1744",
  },
  nightmare: {
    name: "NIGHTMARE",
    speedInitial: 11,
    speedIncrement: 0.003,
    spawnRate: 40,
    playerSpeed: 7,
    color: "#9333ea",
  },
  god: {
    name: "GOD MODE",
    speedInitial: 14,
    speedIncrement: 0.005,
    spawnRate: 30,
    playerSpeed: 8,
    color: "#facc15",
  },
} as const;

type Difficulty = keyof typeof DIFFICULTIES;

interface GameState {
  isPlaying: boolean;
  isGameOver: boolean;
  score: number;
  difficulty: Difficulty | null;
  selectingDifficulty: boolean;
  lastCheckpointScore: number;
}

export function GameCanvas() {
  const isMobile = useIsMobile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isGameOver: false,
    score: 0,
    difficulty: null,
    selectingDifficulty: false,
    lastCheckpointScore: 0,
  });
  const [username, setUsername] = useState("");
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const submitScore = useSubmitScore();

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleDownload = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      // Fallback or instructions
      alert("To install this game:\n\nAndroid: Tap 'Add to Home Screen' in Chrome menu.\niOS: Tap 'Share' and then 'Add to Home Screen' in Safari.\nPC: Look for the install icon in the address bar.");
    }
  };

  // Mutable game logic state
  const playerRef = useRef({
    x: 50,
    y: 0,
    width: 30,
    height: 50,
    dy: 0,
    isJumping: false,
    isCrouching: false,
    color: "#84ff2e",
    vx: 0, // Horizontal velocity
  });

  const gameRef = useRef({
    obstacles: [] as { x: number; y: number; width: number; height: number; type: 'box' | 'bird' }[],
    speed: 5,
    frame: 0,
    groundY: 300,
  });

  const keysRef = useRef({
    left: false,
    right: false,
  });

  // Particles for visual effects
  const particlesRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    color: string;
    size: number;
  }>>([]);

  // Sound management
  const audioCtxRef = useRef<AudioContext | null>(null);
  
  const playSound = (freq: number, type: OscillatorType, duration: number, vol: number, decay = true) => {
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'suspended') {
        const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
        if (AudioContextClass) {
          audioCtxRef.current = new AudioContextClass();
        }
      }
      
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      
      // Resume context if needed (browser policy)
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (decay) {
        osc.frequency.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      }
      
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  };

  // --- Input Handling ---
  const handleJump = useCallback(() => {
    if (gameState.isPlaying && !gameState.isGameOver) {
      if (!playerRef.current.isJumping) {
        playerRef.current.dy = JUMP_FORCE;
        playerRef.current.isJumping = true;
        // High pitched "boing"
        playSound(600, "sine", 0.15, 0.1);
      }
    }
  }, [gameState]);

  const handleCrouchStart = useCallback(() => {
    if (gameState.isPlaying && !gameState.isGameOver) {
      if (!playerRef.current.isCrouching) {
        // Quick slide sound
        playSound(150, "triangle", 0.1, 0.08);
      }
      playerRef.current.isCrouching = true;
    }
  }, [gameState]);

  const handleCrouchEnd = useCallback(() => {
    playerRef.current.isCrouching = false;
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!gameState.isPlaying || gameState.isGameOver) {
      if (e.code === "Space" && !gameState.isPlaying && !gameState.isGameOver) {
        setGameState(prev => ({ ...prev, selectingDifficulty: true }));
      }
      return;
    }

    // Jump: W, Space, ArrowUp
    if (e.code === "KeyW" || e.code === "Space" || e.code === "ArrowUp") {
      handleJump();
    }
    // Crouch: S, ArrowDown, Ctrl
    if (e.code === "KeyS" || e.code === "ArrowDown" || e.code === "ControlLeft") {
      handleCrouchStart();
    }
    // Left: A, ArrowLeft
    if (e.code === "KeyA" || e.code === "ArrowLeft") {
      keysRef.current.left = true;
    }
    // Right: D, ArrowRight
    if (e.code === "KeyD" || e.code === "ArrowRight") {
      keysRef.current.right = true;
    }
  }, [gameState, handleJump, handleCrouchStart]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code === "KeyS" || e.code === "ArrowDown" || e.code === "ControlLeft") {
      handleCrouchEnd();
    }
    if (e.code === "KeyA" || e.code === "ArrowLeft") {
      keysRef.current.left = false;
    }
    if (e.code === "KeyD" || e.code === "ArrowRight") {
      keysRef.current.right = false;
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
    const diff = gameState.difficulty ? DIFFICULTIES[gameState.difficulty] : DIFFICULTIES.medium;

    // Clear Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw animated starfield background
    ctx.fillStyle = "#0a0e27";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Animated stars
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    for (let i = 0; i < 50; i++) {
      const x = (i * 73 + game.frame * 0.3) % canvas.width;
      const y = (i * 97) % (game.groundY - 50);
      const size = (i % 3) * 0.5 + 0.5;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Urban Parallax Background
    const bgLayers = [
      { speed: 0.1, color: "rgba(15, 20, 40, 0.4)", height: 180, detail: "buildings" },
      { speed: 0.3, color: "rgba(25, 30, 60, 0.6)", height: 120, detail: "rooftops" },
      { speed: 0.6, color: "rgba(35, 45, 80, 0.8)", height: 80, detail: "industrial" },
    ];
    
    bgLayers.forEach(layer => {
      ctx.fillStyle = layer.color;
      const scrollOffset = (game.frame * game.speed * layer.speed) % 400;
      
      for (let i = -1; i < Math.ceil(canvas.width / 400) + 1; i++) {
        const x = i * 400 - scrollOffset;
        if (layer.detail === "buildings") {
          // Tall skyscraper silhouettes
          ctx.fillRect(x, game.groundY - layer.height, 60, layer.height);
          ctx.fillRect(x + 100, game.groundY - layer.height - 40, 80, layer.height + 40);
          ctx.fillRect(x + 220, game.groundY - layer.height + 20, 50, layer.height - 20);
          // Windows
          ctx.fillStyle = "rgba(255, 255, 150, 0.1)";
          for(let w = 0; w < 3; w++) {
            ctx.fillRect(x + 10 + w*15, game.groundY - layer.height + 20, 5, 5);
          }
          ctx.fillStyle = layer.color;
        } else if (layer.detail === "rooftops") {
          // Mid-range rooftops with vents
          ctx.fillRect(x, game.groundY - layer.height, 150, layer.height);
          ctx.fillRect(x + 50, game.groundY - layer.height - 10, 30, 10); // Vent
          ctx.fillRect(x + 200, game.groundY - layer.height, 120, layer.height);
          ctx.fillRect(x + 260, game.groundY - layer.height - 15, 20, 15); // AC unit
        } else {
          // Near industrial elements
          ctx.fillRect(x, game.groundY - layer.height, 80, layer.height);
          ctx.fillRect(x + 150, game.groundY - layer.height, 100, layer.height);
          // Pipes
          ctx.lineWidth = 4;
          ctx.strokeStyle = layer.color;
          ctx.beginPath();
          ctx.moveTo(x + 80, game.groundY - 30);
          ctx.lineTo(x + 150, game.groundY - 30);
          ctx.stroke();
        }
      }
    });

    // Atmospheric Fog
    const fogGradient = ctx.createLinearGradient(0, 0, 0, game.groundY);
    fogGradient.addColorStop(0, "rgba(10, 14, 39, 0)");
    fogGradient.addColorStop(1, "rgba(132, 255, 46, 0.05)");
    ctx.fillStyle = fogGradient;
    ctx.fillRect(0, 0, canvas.width, game.groundY);

    // Draw Ground with multiple layers
    const groundGradient = ctx.createLinearGradient(0, game.groundY - 20, 0, game.groundY + 40);
    groundGradient.addColorStop(0, "#1a2a4a");
    groundGradient.addColorStop(0.5, "#0f1f3a");
    groundGradient.addColorStop(1, "#050a15");
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, game.groundY - 20, canvas.width, 60);
    
    // Ground edge glow
    const glowGradient = ctx.createLinearGradient(0, game.groundY - 2, 0, game.groundY + 3);
    glowGradient.addColorStop(0, diff.color);
    glowGradient.addColorStop(0.5, "rgba(255, 255, 255, 0.3)");
    glowGradient.addColorStop(1, diff.color);
    ctx.fillStyle = glowGradient;
    ctx.fillRect(0, game.groundY - 2, canvas.width, 4);

    // Logic Update
    if (gameState.isPlaying && !gameState.isGameOver) {
      game.speed += diff.speedIncrement;
      game.frame++;
      const currentScore = Math.floor(game.frame / 5);
      
      // Hitbox padding for more forgiving gameplay
      const hitPadding = 4;

      // Checkpoint logic: Every 500 points
      if (currentScore > 0 && currentScore % 500 === 0 && currentScore !== gameState.lastCheckpointScore) {
        setGameState(prev => ({ ...prev, lastCheckpointScore: currentScore, score: currentScore }));
        // Triumphant checkpoint chime
        playSound(523.25, "sine", 0.1, 0.1, false); // C5
        setTimeout(() => playSound(659.25, "sine", 0.1, 0.1, false), 100); // E5
        setTimeout(() => playSound(783.99, "sine", 0.3, 0.1, false), 200); // G5
        // Visual feedback for checkpoint
        for (let i = 0; i < 20; i++) {
          particlesRef.current.push({
            x: player.x + player.width / 2,
            y: player.y + player.height / 2,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 1.5,
            color: "rgba(255, 255, 255, 0.9)",
            size: 4
          });
        }
      } else {
        setGameState(prev => ({ ...prev, score: currentScore }));
      }

      // Player Physics
      player.dy += GRAVITY;
      player.y += player.dy;

      // Horizontal Movement
      if (keysRef.current.left) {
        player.vx = -diff.playerSpeed;
      } else if (keysRef.current.right) {
        player.vx = diff.playerSpeed;
      } else {
        player.vx = 0;
      }
      player.x += player.vx;

      // Boundary constraints
      if (player.x < 0) player.x = 0;
      if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

      // Ground Collision
      if (player.y + player.height > game.groundY) {
        player.y = game.groundY - player.height;
        player.dy = 0;
        player.isJumping = false;
      }

      // Crouching logic
      if (player.isCrouching) {
        player.height = 25;
        if (!player.isJumping) player.y = game.groundY - 25;
      } else {
        player.height = 50;
        if (player.y + 50 > game.groundY) player.y = game.groundY - 50;
      }

      // Obstacle Spawning
      if (game.frame % diff.spawnRate === 0) {
        const type = Math.random() > 0.5 ? 'box' : 'bird';
        const lastObs = game.obstacles[game.obstacles.length - 1];
        
        // Ensure at least 200px gap between obstacles
        if (!lastObs || (canvas.width - lastObs.x) > 200) {
          if (type === 'box') {
            game.obstacles.push({
              x: canvas.width,
              y: game.groundY - 40,
              width: 30,
              height: 40,
              type: 'box'
            });
          } else {
            // Birds: vary height slightly but stay duckable
            const birdY = Math.random() > 0.5 ? game.groundY - 75 : game.groundY - 65;
            game.obstacles.push({
              x: canvas.width,
              y: birdY,
              width: 50,
              height: 40,
              type: 'bird'
            });
          }
        }
      }

      // Obstacle Logic
      for (let i = game.obstacles.length - 1; i >= 0; i--) {
        const obs = game.obstacles[i];
        obs.x -= game.speed;

        // Collision Detection
        if (
          player.x + hitPadding < obs.x + obs.width - hitPadding &&
          player.x + player.width - hitPadding > obs.x + hitPadding &&
          player.y + hitPadding < obs.y + obs.height - hitPadding &&
          player.y + player.height - hitPadding > obs.y + hitPadding
        ) {
          setGameState(prev => ({ ...prev, isGameOver: true }));
          // Dramatic game over impact sound
          playSound(80, "sawtooth", 0.4, 0.3);
          setTimeout(() => playSound(40, "sine", 0.6, 0.2), 100);
        }

        if (obs.x + obs.width < 0) {
          game.obstacles.splice(i, 1);
        }
      }
    }

    // --- Drawing ---

    // Draw Player Character with volumetric details
    ctx.save();
    
    // Add motion blur trail
    if (gameState.isPlaying && !gameState.isGameOver) {
      const trailOpacity = Math.min(game.speed / 20, 0.3);
      ctx.fillStyle = `rgba(132, 255, 46, ${trailOpacity})`;
      for (let i = 1; i <= 3; i++) {
        ctx.fillRect(player.x - i * 5, player.y, player.width, player.height);
      }
    }

    ctx.translate(player.x + player.width / 2, player.y);
    
    // Body with gradient and depth
    const bodyWidth = player.isCrouching ? 20 : 16;
    const bodyHeight = player.isCrouching ? 15 : 30;
    const bodyGradient = ctx.createLinearGradient(-bodyWidth/2, 0, bodyWidth/2, 0);
    bodyGradient.addColorStop(0, diff.color);
    bodyGradient.addColorStop(1, "#22c55e");
    
    ctx.fillStyle = bodyGradient;
    ctx.shadowBlur = 15;
    ctx.shadowColor = diff.color;
    
    // Torso
    ctx.beginPath();
    ctx.roundRect(-bodyWidth/2, 12, bodyWidth, bodyHeight, 4);
    ctx.fill();
    
    // Head with realistic shading
    const headRadius = player.isCrouching ? 7 : 9;
    const headGradient = ctx.createRadialGradient(-2, 4, 1, 0, 5, headRadius);
    headGradient.addColorStop(0, "#fff");
    headGradient.addColorStop(0.2, diff.color);
    headGradient.addColorStop(1, "#166534");
    
    ctx.fillStyle = headGradient;
    ctx.beginPath();
    ctx.arc(0, 5, headRadius, 0, Math.PI * 2);
    ctx.fill();
    
    // Visor/Eyes (Cyberpunk look)
    ctx.fillStyle = "#000";
    ctx.fillRect(-5, 3, 10, 3);
    ctx.fillStyle = "rgba(132, 255, 46, 0.8)";
    ctx.fillRect(-4, 4, 8, 1);
    
    // Limbs with joints
    ctx.strokeStyle = diff.color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    
    // Dynamic Running Animation
    const runCycle = game.frame * 0.15;
    const limbSwing = Math.sin(runCycle) * 12;
    
    if (!player.isCrouching) {
      // Arms
      ctx.beginPath();
      ctx.moveTo(-4, 15);
      ctx.lineTo(-8 - limbSwing, 25 + limbSwing * 0.5); // Back arm
      ctx.stroke();
      
      ctx.beginPath();
      ctx.moveTo(4, 15);
      ctx.lineTo(8 + limbSwing, 25 - limbSwing * 0.5); // Front arm
      ctx.stroke();
      
      // Legs
      ctx.beginPath();
      ctx.moveTo(-3, 12 + bodyHeight);
      ctx.lineTo(-6 - limbSwing, 12 + bodyHeight + 12 + limbSwing);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.moveTo(3, 12 + bodyHeight);
      ctx.lineTo(6 + limbSwing, 12 + bodyHeight + 12 - limbSwing);
      ctx.stroke();
    } else {
      // Crouching limbs
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-6, 20);
      ctx.lineTo(-12, 25);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, 20);
      ctx.lineTo(12, 25);
      ctx.stroke();
    }
    
    ctx.shadowBlur = 0;
    ctx.restore();

    // Draw Obstacles with enhanced visuals
    game.obstacles.forEach((obs) => {
      ctx.save();
      
      if (obs.type === 'box') {
        // Metallic box with 3D effect
        const boxGradient = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
        boxGradient.addColorStop(0, "#ff9999");
        boxGradient.addColorStop(0.5, "#ff4444");
        boxGradient.addColorStop(1, "#bb0000");
        ctx.fillStyle = boxGradient;
        
        ctx.shadowBlur = 20;
        ctx.shadowColor = "rgba(255, 68, 68, 0.8)";
        
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        
        // Highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.width - 4, obs.height / 2.5);
        
        // Border
        ctx.strokeStyle = "#660000";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        
        // Danger stripes
        ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
        ctx.lineWidth = 1;
        for (let i = -10; i < obs.height + 10; i += 8) {
          ctx.beginPath();
          ctx.moveTo(obs.x, obs.y + i);
          ctx.lineTo(obs.x + obs.width, obs.y + i + 4);
          ctx.stroke();
        }
      } else {
        // Floating barrier with pulsing effect
        const pulse = Math.sin(game.frame * 0.05) * 0.1 + 0.95;
        const barrierGradient = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.width, obs.y);
        barrierGradient.addColorStop(0, `rgba(255, 140, 66, ${pulse})`);
        barrierGradient.addColorStop(0.5, `rgba(255, 107, 46, ${pulse})`);
        barrierGradient.addColorStop(1, `rgba(255, 140, 66, ${pulse})`);
        ctx.fillStyle = barrierGradient;
        
        ctx.shadowBlur = 25;
        ctx.shadowColor = "rgba(255, 140, 66, 0.7)";
        
        // Rounded corners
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
        
        // Pattern details
        ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
        ctx.lineWidth = 1;
        for (let i = 0; i < obs.width; i += 12) {
          ctx.beginPath();
          ctx.moveTo(obs.x + i, obs.y + 2);
          ctx.lineTo(obs.x + i, obs.y + obs.height - 2);
          ctx.stroke();
        }
        
        // Glow effect
        ctx.strokeStyle = "rgba(255, 200, 100, 0.3)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(obs.x + radius, obs.y - 3);
        ctx.lineTo(obs.x + obs.width - radius, obs.y - 3);
        ctx.stroke();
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
      p.vy += 0.15;
      p.life -= 0.015;
      
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        ctx.fillStyle = p.color.replace(/[\d.]+\)/, (p.life).toString() + ")");
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    // Create particles on movement
    if (gameState.isPlaying) {
      // Dust trail on ground
      if (!player.isJumping && game.frame % 3 === 0) {
        for (let i = 0; i < 2; i++) {
          particles.push({
            x: player.x,
            y: player.y + player.height,
            vx: -game.speed * 0.5 + (Math.random() - 0.5) * 2,
            vy: -Math.random() * 2,
            life: 0.8,
            color: "rgba(255, 255, 255, 0.3)",
            size: 2 + Math.random() * 3
          });
        }
      }

      // Movement energy trail
      if ((keysRef.current.left || keysRef.current.right) && game.frame % 2 === 0) {
        for (let i = 0; i < 3; i++) {
          particles.push({
            x: player.x + (Math.random() - 0.5) * 20,
            y: player.y + player.height,
            vx: (Math.random() - 0.5) * 3,
            vy: Math.random() * 1.5 - 0.5,
            life: 1,
            color: `rgba(${Math.floor(Math.random() * 100 + 155)}, ${Math.floor(Math.random() * 100 + 155)}, 255, 0.8)`,
            size: 2.5
          });
        }
      }
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [gameState.isPlaying, gameState.isGameOver, gameState.difficulty, gameState.lastCheckpointScore, playSound]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  const startGame = (difficulty: Difficulty, fromCheckpoint = false) => {
    const diff = DIFFICULTIES[difficulty];
    const startScore = fromCheckpoint ? gameState.lastCheckpointScore : 0;
    
    // Clear and reset all references
    playerRef.current = {
      ...playerRef.current,
      y: 0,
      dy: 0,
      x: 50,
      vx: 0,
      isJumping: false,
      isCrouching: false,
      color: diff.color
    };
    
    gameRef.current = {
      ...gameRef.current,
      obstacles: [],
      frame: startScore * 5,
      speed: diff.speedInitial + (startScore * 5 * diff.speedIncrement)
    };

    keysRef.current = {
      left: false,
      right: false
    };

    particlesRef.current = [];
    
    setGameState({
      isPlaying: true,
      isGameOver: false,
      score: startScore,
      difficulty,
      selectingDifficulty: false,
      lastCheckpointScore: fromCheckpoint ? gameState.lastCheckpointScore : 0,
    });
  };

  const handleSubmitScore = async () => {
    const finalUsername = username.trim() || "Anonymous";
    try {
      await submitScore.mutateAsync({ username: finalUsername, score: gameState.score });
      setGameState(prev => ({ ...prev, isPlaying: false }));
    } catch (e) {
      console.error(e);
    }
  };

  const diffColor = gameState.difficulty ? DIFFICULTIES[gameState.difficulty].color : "#84ff2e";

  return (
    <div className="relative w-full max-w-4xl mx-auto aspect-[16/9] bg-black/50 rounded-xl overflow-hidden border-2 border-primary/20 shadow-2xl backdrop-blur-sm">
      <canvas
        ref={canvasRef}
        width={800}
        height={450}
        className="w-full h-full block"
      />

      {/* Difficulty Selection Screen */}
      <AnimatePresence>
        {gameState.selectingDifficulty && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 p-6"
          >
            <h2 className="text-4xl font-display text-primary neon-text mb-8">SELECT DIFFICULTY</h2>
            
            <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
              {(Object.entries(DIFFICULTIES) as [Difficulty, typeof DIFFICULTIES[Difficulty]][]).map(([key, diff]) => (
                <button
                  key={key}
                  onClick={() => startGame(key)}
                  className="p-4 rounded-lg font-bold text-black transition-all hover:scale-105 active:scale-95"
                  style={{ backgroundColor: diff.color }}
                >
                  {diff.name}
                </button>
              ))}
            </div>

            <p className="text-gray-400 text-sm mt-6 text-center">
              W/SPACE = Jump | S = Crouch | A/D = Move Left/Right
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Start Screen */}
      <AnimatePresence>
        {!gameState.isPlaying && !gameState.isGameOver && !gameState.selectingDifficulty && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-10"
          >
            <h2 className="text-5xl font-display text-primary neon-text mb-2">PARKOUR UNLIMITED</h2>
            <p className="text-muted-foreground mb-8">Ready to run?</p>
            
            <Button 
              size="lg" 
              onClick={() => setGameState(prev => ({ ...prev, selectingDifficulty: true }))}
              className="text-xl px-12 py-6 rounded-none bg-primary text-black hover:bg-primary/90 font-display uppercase tracking-widest"
            >
              <Play className="mr-2 w-6 h-6" /> Start Run
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="mt-4 border-primary/30 text-primary/70 hover:text-primary hover:border-primary font-display uppercase tracking-tighter"
            >
              {deferredPrompt ? "Download Game" : "How to Install"}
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
            <div className="text-3xl mb-4 font-mono">
              DIFFICULTY: <span style={{ color: diffColor }}>{gameState.difficulty?.toUpperCase()}</span>
            </div>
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
                    {submitScore.isPending ? "..." : "SUBMIT"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-green-400 text-xl font-bold mb-6 flex items-center gap-2">
                <Trophy className="w-6 h-6" /> Score Submitted!
              </div>
            )}

            <div className="flex gap-4 mt-8">
              <Button 
                variant="outline" 
                size="lg" 
                onClick={() => setGameState(prev => ({ ...prev, selectingDifficulty: true, isGameOver: false, lastCheckpointScore: 0 }))}
                className="border-primary/50 text-primary hover:bg-primary/10 hover:text-primary font-display"
              >
                <RotateCcw className="mr-2 w-5 h-5" /> RESTART NEW
              </Button>

              {gameState.lastCheckpointScore > 0 && (
                <Button 
                  size="lg" 
                  onClick={() => startGame(gameState.difficulty!, true)}
                  className="bg-primary text-black hover:bg-primary/90 font-display"
                >
                  RESPAWN AT {gameState.lastCheckpointScore}
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Interaction Layer */}
      {gameState.isPlaying && (
        <div 
          className="absolute inset-0 z-10"
          onTouchStart={(e) => {
            const touch = e.touches[0];
            const canvasRect = canvasRef.current?.getBoundingClientRect();
            if (!canvasRect) return;
            
            const relativeX = touch.clientX - canvasRect.left;
            const relativeY = touch.clientY - canvasRect.top;
            
            // Left half = Crouch, Right half = Jump
            if (relativeX < canvasRect.width / 2) {
              handleCrouchStart();
            } else {
              handleJump();
            }
          }}
          onTouchEnd={(e) => {
            // Check if any remaining touches are on the left side
            const hasLeftTouch = Array.from(e.touches).some(t => {
              const rect = canvasRef.current?.getBoundingClientRect();
              return rect && (t.clientX - rect.left < rect.width / 2);
            });
            
            if (!hasLeftTouch) {
              handleCrouchEnd();
            }
          }}
        />
      )}

      {/* HUD */}
      {gameState.isPlaying && (
        <div className="absolute inset-x-0 top-4 flex justify-between px-4 pointer-events-none">
          <div className="flex flex-col gap-1">
            <div className="bg-black/40 backdrop-blur px-4 py-2 rounded border border-white/10">
              <span className="text-sm font-mono text-white/70">{gameState.difficulty?.toUpperCase()}</span>
            </div>
            {gameState.lastCheckpointScore > 0 && (
              <div className="bg-white/10 backdrop-blur px-4 py-1 rounded border border-white/20">
                <span className="text-[10px] font-mono text-white/50">CP: {gameState.lastCheckpointScore}</span>
              </div>
            )}
          </div>
          <div className="bg-black/40 backdrop-blur px-4 py-2 rounded border border-white/10">
            <span className="text-2xl font-mono text-white font-bold">{gameState.score}</span>
          </div>
        </div>
      )}

      {/* Mobile Controls removed in favor of full-screen gestures */}
    </div>
  );
}
