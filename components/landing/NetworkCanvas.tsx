'use client';

import { useEffect, useRef } from 'react';

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  label: string;
  active: boolean;
  pulse: number;
  pulseSpeed: number;
}

const STATIONS = [
  { label: 'Indore Central', active: true },
  { label: 'Mumbai CST', active: true },
  { label: 'Delhi NDLS', active: true },
  { label: 'Bangalore', active: true },
  { label: 'Chennai', active: true },
  { label: 'Pune Jn', active: false },
  { label: 'Ahmedabad', active: false },
  { label: 'Hyderabad', active: false },
  { label: 'Jaipur', active: false },
  { label: 'Surat', active: false },
  { label: 'Lucknow', active: false },
  { label: 'Kochi', active: false },
  { label: 'Bhopal', active: false },
  { label: 'Nagpur', active: false },
  { label: 'Vadodara', active: false },
];

export function NetworkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.offsetWidth;
    let height = canvas.offsetHeight;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Grid lines
    const drawGrid = () => {
      ctx.strokeStyle = 'rgba(41,151,255,0.06)';
      ctx.lineWidth = 1;
      const spacing = 40;
      for (let x = 0; x < width; x += spacing) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = 0; y < height; y += spacing) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }
    };

    const nodes: Node[] = STATIONS.map((s) => ({
      x: 60 + Math.random() * (width - 120),
      y: 60 + Math.random() * (height - 120),
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      radius: s.active ? 5 : 3,
      label: s.label,
      active: s.active,
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.018 + Math.random() * 0.015,
    }));

    const packets: { from: number; to: number; progress: number; speed: number }[] = [];

    const addPacket = () => {
      const from = Math.floor(Math.random() * nodes.length);
      const to = Math.floor(Math.random() * nodes.length);
      if (from !== to) packets.push({ from, to, progress: 0, speed: 0.003 + Math.random() * 0.004 });
    };
    for (let i = 0; i < 10; i++) addPacket();

    let frameId: number;
    let tick = 0;

    const draw = () => {
      frameId = requestAnimationFrame(draw);
      tick++;
      ctx.clearRect(0, 0, width, height);

      // Grid
      drawGrid();

      // Move nodes
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        n.pulse += n.pulseSpeed;
        if (n.x < 40 || n.x > width - 40) n.vx *= -1;
        if (n.y < 40 || n.y > height - 40) n.vy *= -1;
      });

      // Edges
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 190) {
            const alpha = (1 - dist / 190) * 0.22;
            const isActiveEdge = nodes[i].active && nodes[j].active;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = isActiveEdge
              ? `rgba(41,151,255,${alpha * 2})`
              : `rgba(41,151,255,${alpha})`;
            ctx.lineWidth = isActiveEdge ? 1 : 0.5;
            ctx.stroke();
          }
        }
      }

      // Packets
      if (tick % 50 === 0 && packets.length < 18) addPacket();
      for (let p = packets.length - 1; p >= 0; p--) {
        const pkt = packets[p];
        pkt.progress += pkt.speed;
        if (pkt.progress >= 1) { packets.splice(p, 1); continue; }

        const from = nodes[pkt.from];
        const to = nodes[pkt.to];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 210) { packets.splice(p, 1); continue; }

        const px = from.x + dx * pkt.progress;
        const py = from.y + dy * pkt.progress;

        // Tail
        const tailProgress = Math.max(0, pkt.progress - 0.1);
        const tx = from.x + dx * tailProgress;
        const ty = from.y + dy * tailProgress;
        const grad = ctx.createLinearGradient(tx, ty, px, py);
        grad.addColorStop(0, 'rgba(41,151,255,0)');
        grad.addColorStop(1, 'rgba(41,151,255,0.8)');
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#2997ff';
        ctx.fill();

        // Head glow
        const headGlow = ctx.createRadialGradient(px, py, 0, px, py, 8);
        headGlow.addColorStop(0, 'rgba(41,151,255,0.4)');
        headGlow.addColorStop(1, 'rgba(41,151,255,0)');
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fillStyle = headGlow;
        ctx.fill();
      }

      // Nodes
      nodes.forEach((n) => {
        const pulse = Math.sin(n.pulse);
        const pr = n.radius + pulse * 1.2;

        // Outer glow
        const glowSize = n.active ? 24 : 14;
        const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, glowSize);
        glow.addColorStop(0, n.active ? 'rgba(41,151,255,0.25)' : 'rgba(41,151,255,0.08)');
        glow.addColorStop(1, 'rgba(41,151,255,0)');
        ctx.beginPath();
        ctx.arc(n.x, n.y, glowSize, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Pulse ring
        const ringAlpha = ((pulse + 1) / 2) * (n.active ? 0.5 : 0.2);
        ctx.beginPath();
        ctx.arc(n.x, n.y, pr + 5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(41,151,255,${ringAlpha})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Main circle
        ctx.beginPath();
        ctx.arc(n.x, n.y, pr, 0, Math.PI * 2);
        ctx.fillStyle = n.active ? '#2997ff' : 'rgba(41,151,255,0.4)';
        ctx.fill();

        // Inner dot
        ctx.beginPath();
        ctx.arc(n.x, n.y, pr * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = n.active ? '#ffffff' : 'rgba(255,255,255,0.5)';
        ctx.fill();

        // Label for active nodes
        if (n.active) {
          ctx.font = '500 10px Inter, system-ui, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.textAlign = 'center';
          ctx.fillText(n.label, n.x, n.y + pr + 14);
        }
      });
    };

    draw();

    const onResize = () => {
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
  );
}
