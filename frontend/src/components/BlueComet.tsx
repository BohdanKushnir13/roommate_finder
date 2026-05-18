import React, { useEffect, useRef } from 'react';
import './BlueComet.css';

const BlueComet: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isLight = document.body.classList.contains('light');
  if (isLight) return null;

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars: { x: number; y: number; r: number; phase: number; speed: number }[] = [];
    for (let i = 0; i < 320; i++) {
      stars.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.5 + 0.2,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.025 + 0.006,
      });
    }

    let t = 0;

    function drawBackground() {
      const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      bg.addColorStop(0,   '#00000c');
      bg.addColorStop(0.5, '#010210');
      bg.addColorStop(1,   '#00000a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    function drawStars() {
      stars.forEach((s) => {
        const a = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * s.speed * 60 + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.fill();
      });
    }

    let animId: number;
    function animate() {
      t += 0.016;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBackground();
      drawStars();
      animId = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="comet-scene">
      <canvas ref={canvasRef} className="comet-canvas" />
    </div>
  );
};

export default BlueComet;