# Parkour Unlimited - Game Design Guidelines

## Design Approach
**Reference-Based: Modern Runner Games**  
Drawing inspiration from Subway Surfers' vibrant polish, Vector's parkour fluidity, and Alto's Adventure's atmospheric depth. Focus on dynamic visual feedback and immersive gameplay aesthetics.

## Core Design Principles
- **Kinetic Energy**: Fast-paced visual language with motion blur and trail effects
- **Urban Realism**: Grounded parkour environment with realistic textures and depth
- **Clarity First**: Game elements remain readable at high speeds
- **Rewarding Feedback**: Every action has satisfying visual confirmation

## Typography
**Primary Font**: Orbitron (Google Fonts) - futuristic, athletic energy  
**Secondary Font**: Inter (Google Fonts) - clean readability for UI text

**Hierarchy**:
- Game Title/Logo: Orbitron Bold, 48-64px with slight letter-spacing
- Score Display: Orbitron SemiBold, 32-40px, tabular numbers
- UI Labels: Inter Medium, 14-16px
- Menu Items: Inter SemiBold, 18-20px

## Layout System
**Spacing Units**: Tailwind 2, 4, 6, 8 units for consistency  
**HUD Layout**: Fixed positioning with safe zones (p-6 on all edges)  
**Canvas**: Full viewport (100vw × 100vh) with responsive scaling

## Component Library

### Game HUD Overlay
**Top Bar** (fixed top, w-full, px-6, py-4):
- Score counter (left): Large numeric display with subtle glow
- Distance meter (center): Progress bar with km markers
- Lives/Health (right): Icon-based indicators

**Bottom Action Bar** (fixed bottom, px-6, py-6):
- Pause button (left): Rounded, semi-transparent with backdrop blur
- Power-up slots (center): 3 circular slots with active state glow
- Settings gear (right): Matching pause button style

### Menu Screens
**Start Screen** (centered overlay):
- Large title with metallic gradient effect
- Play button: Oversized (min-w-64), with subtle pulse animation
- Secondary buttons (Settings, Leaderboard): Ghost style below primary
- Social icons footer: Horizontal row with even spacing

**Game Over Screen** (slide-up modal):
- Score breakdown card: Semi-transparent background with blur
- Statistics grid: 2-column layout (Distance | Coins, Best Combo | Obstacles)
- CTA buttons: Retry (primary), Menu (secondary), Share (tertiary)

### Visual Effects Layer
**Particle Systems**:
- Dust clouds on landing: 8-12 particles, fade-out 0.3s
- Speed lines: Horizontal streaks when sprinting
- Coin collect burst: 6 radial particles with scale animation
- Impact effects: Screen shake (2-4px displacement) on hard landings

**Environmental Depth**:
- Parallax background layers: 3 layers at 0.3x, 0.6x, 1x speeds
- Atmospheric fog: Gradient overlay increasing with distance
- Dynamic shadows: Real-time player shadow with blur

### Interactive Elements
**Buttons** (all game UI):
- Base: Rounded-xl, px-8, py-3, backdrop-blur-md
- Primary: Solid with inner shadow for depth
- Secondary: Border-2 with transparent bg
- On-image buttons: bg-white/20 with backdrop-blur-lg

**Power-up Icons**: 
- Circular containers (w-12 h-12), border-2
- Active state: Glowing ring animation, scale-110
- Cooldown: Radial progress overlay

## Images

### Hero/Background Treatment
**Cityscape Backdrop**: 
- Full-screen parallax urban environment
- Rooftop silhouettes with industrial elements
- Placement: Canvas background layer (z-0)
- Style: Stylized realism with depth gradient (darker at top, lighter at horizon)

**Player Character**:
- Detailed sprite with realistic motion blur trails
- Dynamic pose system for running, jumping, sliding
- Placement: Mid-ground (z-10)

**Environment Assets**:
- Modular building segments with realistic textures
- Obstacle variations: Walls, gaps, barriers with depth shadows
- Placement: Scrolling on main game layer (z-5)

### UI Graphics
**Power-up Icons**: Shield, Speed Boost, Magnet, Double Points
**Menu Backgrounds**: Blurred in-game screenshot with dark overlay (opacity-60)

## Visual Polish

**Transitions**:
- Screen changes: 0.4s ease-out with slight scale
- Modal overlays: Slide-up with backdrop fade
- Button interactions: 0.15s with transform

**Responsive Scaling**:
- Canvas maintains 16:9 aspect with letterboxing on extremes
- HUD elements scale proportionally (clamp between mobile/desktop)
- Touch targets minimum 44px for mobile play

**Performance Optimizations**:
- Particle count reduces on lower-end devices
- Shadow quality adjusts based on performance
- Background layers can be disabled in settings

This design creates an immersive, high-energy parkour experience with professional polish while maintaining 60fps gameplay performance.