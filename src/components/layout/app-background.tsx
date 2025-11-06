"use client";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";

export function AppBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas dimensions
    const setCanvasDimensions = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    setCanvasDimensions();
    window.addEventListener("resize", setCanvasDimensions);

    // Theme-aware floating orb particles
    class FloatingOrb {
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      hue: number;
      alpha: number;
      life: number;

      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 40 + 15;
        this.speedX = (Math.random() - 0.5) * 0.3;
        this.speedY = (Math.random() - 0.5) * 0.3;
        // Theme-aware colors
        if (theme === 'dark') {
          this.hue = Math.random() * 60 + 200; // Blue to purple for dark
        } else {
          this.hue = Math.random() * 60 + 45; // Orange to yellow for light
        }
        this.alpha = theme === 'dark' ? Math.random() * 0.15 + 0.05 : Math.random() * 0.1 + 0.03;
        this.life = Math.random() * 200 + 100;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life--;
        this.hue += 0.1;

        // Wrap around edges
        if (this.x > canvas.width + this.size) this.x = -this.size;
        if (this.x < -this.size) this.x = canvas.width + this.size;
        if (this.y > canvas.height + this.size) this.y = -this.size;
        if (this.y < -this.size) this.y = canvas.height + this.size;

        // Respawn when life ends
        if (this.life <= 0) {
          this.life = Math.random() * 200 + 100;
          this.x = Math.random() * canvas.width;
          this.y = Math.random() * canvas.height;
        }
      }

      draw() {
        // Theme-aware gradient
        const gradient = ctx.createRadialGradient(
          this.x, this.y, 0,
          this.x, this.y, this.size
        );
        
        if (theme === 'dark') {
          gradient.addColorStop(0, `hsla(${this.hue}, 70%, 60%, ${this.alpha})`);
          gradient.addColorStop(0.3, `hsla(${this.hue}, 70%, 50%, ${this.alpha * 0.3})`);
          gradient.addColorStop(1, `hsla(${this.hue}, 70%, 40%, 0)`);
        } else {
          gradient.addColorStop(0, `hsla(${this.hue}, 60%, 70%, ${this.alpha})`);
          gradient.addColorStop(0.3, `hsla(${this.hue}, 60%, 60%, ${this.alpha * 0.3})`);
          gradient.addColorStop(1, `hsla(${this.hue}, 60%, 50%, 0)`);
        }

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Create theme-aware orbs
    const orbs: FloatingOrb[] = [];
    const numberOfOrbs = Math.min(8, Math.floor((canvas.width * canvas.height) / 60000));

    for (let i = 0; i < numberOfOrbs; i++) {
      orbs.push(new FloatingOrb());
    }

    let animationId: number;

    // Animation function
    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update and draw orbs
      for (const orb of orbs) {
        orb.update();
        orb.draw();
      }

      animationId = requestAnimationFrame(animate);
    }

    animate();

    // Cleanup
    return () => {
      window.removeEventListener("resize", setCanvasDimensions);
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [theme, mounted]);

  // Don't render anything on server side to prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-background" />
      </div>
    );
  }

    return (
    <div className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      {/* Theme-aware primary background - STATIC for performance */}
      <div className={`absolute inset-0 transition-all duration-500 ${
        theme === 'dark' 
          ? 'bg-gradient-to-br from-slate-900 via-slate-800/80 to-slate-900/90' 
          : 'bg-gradient-to-br from-gray-50 via-white to-gray-100/90'
      }`} />
      
      {/* Theme-aware secondary gradient - STATIC for performance */}
      <div className={`absolute inset-0 transition-all duration-500 ${
        theme === 'dark'
          ? 'bg-gradient-to-tl from-blue-900/20 via-transparent to-purple-900/20'
          : 'bg-gradient-to-tl from-orange-100/40 via-transparent to-yellow-100/30'
      }`} />
      
      {/* Floating orbs canvas - DISABLED for performance - Causes severe lag */}
      {/* <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${
        theme === 'dark' ? 'opacity-60' : 'opacity-40'
      }`} /> */}
      
      {/* Theme-aware glass morphism - VERY SUBTLE */}
      <div className={`absolute inset-0 backdrop-blur-[0.5px] ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-black/[0.1] to-transparent'
          : 'bg-gradient-to-br from-white/[0.7] to-white/[0.3]'
      }`} />
      
      {/* Theme-aware geometric pattern - BARELY VISIBLE */}
      <div className={`absolute inset-0 transition-opacity duration-500 ${
        theme === 'dark' ? 'opacity-[0.01]' : 'opacity-[0.02]'
      }`} style={{
        backgroundImage: theme === 'dark' 
          ? `radial-gradient(circle at 25% 25%, rgba(99,102,241,0.1) 1px, transparent 1px),
             radial-gradient(circle at 75% 75%, rgba(59,130,246,0.1) 1px, transparent 1px)`
          : `radial-gradient(circle at 25% 25%, rgba(251,191,36,0.1) 1px, transparent 1px),
             radial-gradient(circle at 75% 75%, rgba(245,158,11,0.1) 1px, transparent 1px)`,
        backgroundSize: '80px 80px',
        backgroundPosition: '0 0, 40px 40px'
      }} />
    </div>
  );
}