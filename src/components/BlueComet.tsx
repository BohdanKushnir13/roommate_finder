import React, { useEffect, useRef } from 'react';
import './BlueComet.css';

const BlueComet: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Зірки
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

    // Стрічки хвоста — кожна має свій кут відхилення, довжину, колір
    interface TailStrand {
      angleOffset: number;   // кут відхилення від основного
      length: number;        // довжина стрічки
      width: number;         // ширина на кінці
      blur: number;
      phaseA: number;        // фаза хвилювання A
      phaseB: number;        // фаза хвилювання B
      speedA: number;
      speedB: number;
      color: [number, number, number]; // RGB
      alpha: number;
    }

    const strands: TailStrand[] = [
      // Центральний яскравий білий стержень
      { angleOffset: 0,     length: 0.72, width: 30,   blur: 25,  phaseA: 0,    phaseB: 1.2,  speedA: 1.8, speedB: 2.4, color: [255,255,255], alpha: 1.00 },
      { angleOffset: 0,     length: 0.65, width: 30,   blur: 25,  phaseA: 0.3,  phaseB: 0.9,  speedA: 2.0, speedB: 1.6, color: [220,240,255], alpha: 0.95 },
      { angleOffset: 0,     length: 0.28, width: 30,   blur: 6,  phaseA: 0.6,  phaseB: 1.8,  speedA: 1.5, speedB: 2.0, color: [54, 255, 248], alpha: 0.90 },
      { angleOffset: 0,     length: 0.22, width: 30,   blur: 6,  phaseA: 1.0,  phaseB: 1.0,  speedA: 1.2, speedB: 1.8, color: [77, 255, 249], alpha: 0.85 },
      
      // Внутрішні блакитні промені
      { angleOffset: 0.012, length: 0.60, width: 34,   blur: 18,  phaseA: 0.6,  phaseB: 2.1,  speedA: 1.5, speedB: 2.8, color: [160,210,255], alpha: 0.88 },
      { angleOffset:-0.012, length: 0.58, width: 34,   blur: 18,  phaseA: 1.1,  phaseB: 0.5,  speedA: 2.2, speedB: 1.4, color: [140,200,255], alpha: 0.85 },
      { angleOffset: 0.025, length: 0.55, width: 44,  blur: 24,  phaseA: 1.8,  phaseB: 3.0,  speedA: 1.3, speedB: 2.1, color: [100,175,255], alpha: 0.80 },
      { angleOffset:-0.025, length: 0.53, width: 44,  blur: 24,  phaseA: 2.3,  phaseB: 1.7,  speedA: 1.9, speedB: 2.6, color: [90,165,255],  alpha: 0.78 },
      
      // Середні синьо-фіолетові промені
      { angleOffset: 0.045, length: 0.50, width: 42,  blur: 18,  phaseA: 0.4,  phaseB: 2.5,  speedA: 1.1, speedB: 1.8, color: [66, 245, 221],  alpha: 0.72 },
      { angleOffset:-0.045, length: 0.48, width: 42,  blur: 18,  phaseA: 2.8,  phaseB: 0.3,  speedA: 1.6, speedB: 2.3, color: [30, 250, 220],  alpha: 0.70 },
      { angleOffset: 0.07,  length: 0.46, width: 30,  blur: 7,  phaseA: 1.3,  phaseB: 3.4,  speedA: 0.9, speedB: 1.5, color: [78, 235, 237],   alpha: 0.65 },
      { angleOffset:-0.07,  length: 0.44, width: 30,  blur: 7,  phaseA: 3.1,  phaseB: 1.0,  speedA: 1.4, speedB: 2.0, color: [91, 243, 245],   alpha: 0.63 },
      
      // Зовнішні фіолетові промені
      { angleOffset: 0.10,  length: 0.42, width: 40,  blur: 10, phaseA: 2.0,  phaseB: 0.8,  speedA: 0.8, speedB: 1.3, color: [140, 255, 251],  alpha: 0.55 },
      { angleOffset:-0.10,  length: 0.40, width: 40,  blur: 10, phaseA: 0.9,  phaseB: 2.7,  speedA: 1.2, speedB: 1.7, color: [119, 237, 233],   alpha: 0.53 },
      { angleOffset: 0.14,  length: 0.38, width: 55,  blur: 14, phaseA: 3.5,  phaseB: 1.5,  speedA: 0.7, speedB: 1.1, color: [120,40,200],  alpha: 0.44 },
      { angleOffset:-0.14,  length: 0.36, width: 55,  blur: 14, phaseA: 1.6,  phaseB: 2.1,  speedA: 1.0, speedB: 1.4, color: [43, 234, 255],  alpha: 0.42 },
      { angleOffset: 0.19,  length: 0.34, width: 72,  blur: 18, phaseA: 0.2,  phaseB: 2.2,  speedA: 0.6, speedB: 0.9, color: [74, 237, 255],   alpha: 0.32 },
      { angleOffset:-0.19,  length: 0.32, width: 72,  blur: 18, phaseA: 2.9,  phaseB: 0.6,  speedA: 0.8, speedB: 1.2, color: [85,18,165],   alpha: 0.30 },

      // Широкий зовнішній туманний ореол
      { angleOffset: 0.25,  length: 0.30, width: 95,  blur: 25, phaseA: 1.0,  phaseB: 1.8,  speedA: 0.5, speedB: 0.8, color: [31, 240, 219],   alpha: 0.20 },
      { angleOffset:-0.25,  length: 0.28, width: 95,  blur: 25, phaseA: 3.3,  phaseB: 0.4,  speedA: 0.6, speedB: 0.7, color: [31, 219, 200],   alpha: 0.18 },
      { angleOffset: 0,     length: 0.90, width: 110, blur: 32, phaseA: 0.5,  phaseB: 2.2,  speedA: 0.4, speedB: 0.6, color: [60,15,130],   alpha: 0.14 },
    ];

    let t = 0;
    const BASE_ANGLE = -0.30;
    const getHX = () => canvas.width  * 0.15;
    const getHY = () => canvas.height * 0.42;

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

    function drawTail(hx: number, hy: number) {
      strands.forEach((s) => {
        const tL = canvas.width * s.length;

        // Хаотичне хвилювання кута — кожна стрічка незалежна
        const wobble = Math.sin(t * s.speedA + s.phaseA) * 0.028
                     + Math.sin(t * s.speedB + s.phaseB) * 0.014;
        const finalAngle = BASE_ANGLE + s.angleOffset + wobble;

        // Хвилювання ширини
        const wWobble = Math.sin(t * s.speedA * 1.3 + s.phaseB) * s.width * 0.12
                      + Math.sin(t * s.speedB * 0.7 + s.phaseA) * s.width * 0.06;
        const w = s.width + wWobble;

        const ex = hx + Math.cos(finalAngle) * tL;
        const ey = hy + Math.sin(finalAngle) * tL;

        // Контрольні точки для безьє (хаотичний вигин)
        const bendY1 = Math.sin(t * s.speedA * 0.8 + s.phaseA + 0.5) * tL * 0.06;
        const bendY2 = Math.sin(t * s.speedB * 0.6 + s.phaseB + 1.2) * tL * 0.09;

        const cp1x = hx + Math.cos(finalAngle) * tL * 0.33;
        const cp1y = hy + Math.sin(finalAngle) * tL * 0.33 + bendY1;
        const cp2x = hx + Math.cos(finalAngle) * tL * 0.67;
        const cp2y = hy + Math.sin(finalAngle) * tL * 0.67 + bendY2;

        // Перпендикуляр до кінця стрічки
        const perpAngle = finalAngle + Math.PI / 2;
        const px = Math.cos(perpAngle) * w;
        const py = Math.sin(perpAngle) * w;

        const [r, g, b] = s.color;
        const grad = ctx.createLinearGradient(hx, hy, ex, ey);
        grad.addColorStop(0,   `rgba(${r},${g},${b},${s.alpha})`);
        grad.addColorStop(0.15,`rgba(${r},${g},${b},${(s.alpha*0.75).toFixed(2)})`);
        grad.addColorStop(0.5, `rgba(${r},${g},${b},${(s.alpha*0.35).toFixed(2)})`);
        grad.addColorStop(1,   `rgba(${r},${g},${b},0)`);

        ctx.save();
        ctx.filter = s.blur > 0 ? `blur(${s.blur}px)` : 'none';
        ctx.globalAlpha = 1;

        ctx.beginPath();
        // Верхня крива
        ctx.moveTo(hx, hy);
        ctx.bezierCurveTo(cp1x, cp1y - Math.abs(py)*0.3, cp2x, cp2y - Math.abs(py)*0.7, ex - px, ey - py);
        // Кінець
        ctx.lineTo(ex + px, ey + py);
        // Нижня крива назад
        ctx.bezierCurveTo(cp2x, cp2y + Math.abs(py)*0.7, cp1x, cp1y + Math.abs(py)*0.3, hx, hy);

        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      });
    }

    function drawHead(hx: number, hy: number) {
      const pulse = 1 + Math.sin(t * 2.8) * 0.13;

      ctx.save();
      ctx.translate(hx, hy);

      // Великий фіолетовий ореол
      const g1 = ctx.createRadialGradient(0,0,0, 0,0, 140*pulse);
      g1.addColorStop(0,   'rgba(120,80,255,0.24)');
      g1.addColorStop(0.35,'rgba(70,30,200,0.10)');
      g1.addColorStop(0.7, 'rgba(40,15,150,0.04)');
      g1.addColorStop(1,   'transparent');
      ctx.beginPath(); ctx.arc(0,0,140*pulse,0,Math.PI*2);
      ctx.fillStyle = g1; ctx.filter = 'blur(12px)'; ctx.fill();

      // Середній синій ореол
      const g2 = ctx.createRadialGradient(0,0,0, 0,0, 75*pulse);
      g2.addColorStop(0,   'rgba(170,215,255,0.80)');
      g2.addColorStop(0.4, 'rgba(17, 7, 151, 0.4)');
      g2.addColorStop(1,   'transparent');
      ctx.beginPath(); ctx.arc(0,0,75*pulse,0,Math.PI*2);
      ctx.fillStyle = g2; ctx.filter = 'blur(5px)'; ctx.fill();

      // Внутрішній білий ореол
      const g3 = ctx.createRadialGradient(0,0,0, 0,0, 32*pulse);
      g3.addColorStop(0,   'rgba(255,255,255,1)');
      g3.addColorStop(0.45,'rgba(210,235,255,0.90)');
      g3.addColorStop(1,   'rgba(229, 255, 80, 0.18)');
      ctx.beginPath(); ctx.arc(0,0,32*pulse,0,Math.PI*2);
      ctx.fillStyle = g3; ctx.filter = 'blur(2px)'; ctx.fill();

      // Тверде ядро
      ctx.filter = 'none';
      ctx.beginPath(); ctx.arc(0,0,8*pulse,0,Math.PI*2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#88bbff';
      ctx.shadowBlur = 30;
      ctx.fill();

      // Lens flare промені що обертаються
      for (let i = 0; i < 6; i++) {
        const fa = (i * Math.PI) / 3 + t * 0.2;
        const fl = 28 + Math.sin(t * 2.5 + i * 1.1) * 10;
        ctx.globalAlpha = 0.28 + Math.sin(t * 2 + i) * 0.10;
        ctx.strokeStyle = 'rgba(180,220,255,0.75)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(fa)*9, Math.sin(fa)*9);
        ctx.lineTo(Math.cos(fa)*fl, Math.sin(fa)*fl);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    let animId: number;
    function animate() {
      t += 0.016;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBackground();
      drawStars();
      drawTail(getHX(), getHY());
      drawHead(getHX(), getHY());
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