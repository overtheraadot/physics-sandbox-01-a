// Everything the player sees: sky, ground and cliffs, beams with wood grain and
// steel rivets, stress colours that show force, the wrecking ball and its chain,
// the toolbar, the top bar and the challenge panel. One draw per frame, canvas 2D.
import { GAP, HEIGHT_LINE } from './structures.js';
import { GROUND_Y, MATERIALS, PLAY, TOOLBAR, TOPBAR, VIEW } from './config.js';
import { TOOL_BUTTONS, TOP_BUTTONS } from './toolbar.js';

/** Stress colour: slack green -> strained amber -> about-to-snap red. */
export function stressColor(strainRatio) {
  if (strainRatio < 0.45) return '#4caf6d';
  if (strainRatio < 0.75) return '#e8a13a';
  return '#e0483e';
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#7fb2e5');
  sky.addColorStop(0.55, '#a8c8e8');
  sky.addColorStop(1, '#e8d9b0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun with a soft halo.
  ctx.fillStyle = 'rgba(255, 236, 170, 0.55)';
  ctx.beginPath();
  ctx.arc(1120, 110, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(1120, 110, 38, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12) % 1500) - 120;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#8fae7d';
  ctx.beginPath();
  ctx.moveTo(PLAY.x, GROUND_Y);
  ctx.quadraticCurveTo(480, GROUND_Y - 150, 760, GROUND_Y);
  ctx.quadraticCurveTo(1020, GROUND_Y - 110, 1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx) {
  // The gap: two cliffs with a drop between them.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(PLAY.x, GROUND_Y, GAP.x1 - PLAY.x, VIEW.height - GROUND_Y);
  ctx.fillRect(GAP.x2, GROUND_Y, PLAY.x + PLAY.width - GAP.x2, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#8a6242';
  ctx.fillRect(PLAY.x, GROUND_Y, GAP.x1 - PLAY.x, 10);
  ctx.fillRect(GAP.x2, GROUND_Y, PLAY.x + PLAY.width - GAP.x2, 10);
  // Grass tops.
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(PLAY.x, GROUND_Y - 6, GAP.x1 - PLAY.x, 8);
  ctx.fillRect(GAP.x2, GROUND_Y - 6, PLAY.x + PLAY.width - GAP.x2, 8);
  // Rock speckles on the cliff faces.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 26; i += 1) {
    const x = PLAY.x + ((i * 97) % (GAP.x1 - PLAY.x - 20)) + 8;
    ctx.fillRect(x, GROUND_Y + 18 + ((i * 53) % 34), 8, 5);
  }
  for (let i = 0; i < 18; i += 1) {
    const x = GAP.x2 + ((i * 89) % (PLAY.x + PLAY.width - GAP.x2 - 20)) + 8;
    ctx.fillRect(x, GROUND_Y + 18 + ((i * 47) % 34), 8, 5);
  }
  // The pit below the gap.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(GAP.x1, GROUND_Y, GAP.x2 - GAP.x1, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#4a3626';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE GAP — bridge it!', (GAP.x1 + GAP.x2) / 2, GROUND_Y + 34);
  // The sky line for the tower challenge.
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PLAY.x, HEIGHT_LINE);
  ctx.lineTo(PLAY.x + PLAY.width, HEIGHT_LINE);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SKY LINE — touch it with a tower', PLAY.x + 12, HEIGHT_LINE - 8);
}

function drawBeam(ctx, beam) {
  const mat = MATERIALS[beam.material];
  const dx = beam.b.x - beam.a.x;
  const dy = beam.b.y - beam.a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ratio = beam.strain / mat.breakStrain;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.save();
  ctx.translate(beam.a.x, beam.a.y);
  ctx.rotate(Math.atan2(dy, dx));
  // Body with a light edge and a dark edge: wood grain, steel shine, rope twist.
  ctx.fillStyle = mat.color;
  ctx.fillRect(0, -mat.width / 2, len, mat.width);
  ctx.fillStyle = mat.light;
  ctx.fillRect(0, -mat.width / 2, len, 1.6);
  ctx.fillStyle = mat.dark;
  ctx.fillRect(0, mat.width / 2 - 1.6, len, 1.6);
  if (beam.material === 'wood') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(len * 0.3, -mat.width / 2 + 1, 1.5, mat.width - 2);
    ctx.fillRect(len * 0.65, -mat.width / 2 + 1, 1.5, mat.width - 2);
  } else if (beam.material === 'steel') {
    ctx.fillStyle = mat.dark;
    ctx.beginPath();
    ctx.arc(len * 0.25, 0, 2, 0, Math.PI * 2);
    ctx.arc(len * 0.75, 0, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Strain glow: the hotter the beam, the stronger the outline.
  if (ratio > 0.45) {
    ctx.strokeStyle = stressColor(ratio);
    ctx.globalAlpha = Math.min(0.9, (ratio - 0.45) * 1.6);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, -mat.width / 2 - 2, len, mat.width + 4);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  void nx;
  void ny;
}

function drawJoint(ctx, p) {
  ctx.fillStyle = p.fixed ? '#5b4636' : '#3d2f22';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.fixed ? 7 : 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c98a';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall(ctx, p, kind) {
  ctx.fillStyle = kind === 'ball' ? '#2f333a' : '#3a3f47';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(p.x - p.radius * 0.35, p.y - p.radius * 0.4, p.radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1d2025';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.stroke();
  if (kind === 'weight') {
    ctx.fillStyle = '#c9ccd2';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('26t', p.x, p.y + 4);
  }
}

function drawToolbar(ctx, toolbar, challenges, score, paused) {
  ctx.fillStyle = 'rgba(24, 30, 40, 0.92)';
  ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.width, TOOLBAR.height);
  ctx.fillStyle = '#f2ede2';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BUILD', TOOLBAR.x + 12, TOOLBAR.y + 26);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#9fb2c8';
  ctx.fillText('Click a tool, then build', TOOLBAR.x + 12, TOOLBAR.y + 44);
  for (const button of TOOL_BUTTONS) {
    const active = toolbar.activeTool === button.id;
    ctx.fillStyle = active ? '#e8a13a' : '#2c3646';
    ctx.fillRect(button.x, button.y, button.width, button.height);
    ctx.strokeStyle = active ? '#ffd27a' : '#4a5768';
    ctx.lineWidth = active ? 2.5 : 1;
    ctx.strokeRect(button.x, button.y, button.width, button.height);
    // A tiny pictogram per tool.
    ctx.strokeStyle = active ? '#1d2025' : '#dfe6ee';
    ctx.fillStyle = active ? '#1d2025' : '#dfe6ee';
    ctx.lineWidth = 3;
    const cx = button.x + 24;
    const cy = button.y + 27;
    if (button.id === 'wood' || button.id === 'steel' || button.id === 'rope') {
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 8);
      ctx.lineTo(cx + 12, cy - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 12, cy + 8, 3, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (button.id === 'weight') {
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (button.id === 'ball') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx, cy + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (button.id === 'wind') {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 6);
      ctx.quadraticCurveTo(cx, cy - 12, cx + 12, cy - 6);
      ctx.moveTo(cx - 14, cy + 4);
      ctx.quadraticCurveTo(cx, cy - 2, cx + 12, cy + 4);
      ctx.stroke();
    } else {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 9, cy + 9);
      ctx.moveTo(cx + 9, cy - 9);
      ctx.lineTo(cx - 9, cy + 9);
      ctx.stroke();
    }
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? '#1d2025' : '#eef2f7';
    ctx.fillText(button.name, button.x + 46, button.y + 23);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#4a3a12' : '#9fb2c8';
    ctx.fillText(`[${button.key}]`, button.x + 46, button.y + 40);
  }
  // Challenge panel.
  const panelY = TOOLBAR.y + 52 + TOOL_BUTTONS.length * 62 + 8;
  ctx.fillStyle = '#f2ede2';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('CHALLENGES', TOOLBAR.x + 12, panelY + 14);
  challenges.forEach((c, i) => {
    const y = panelY + 26 + i * 46;
    ctx.fillStyle = c.done ? '#4caf6d' : '#2c3646';
    ctx.fillRect(TOOLBAR.x + 12, y, TOOLBAR.width - 24, 40);
    ctx.fillStyle = c.done ? '#0f2a18' : '#eef2f7';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(c.done ? `✓ ${c.name}` : c.name, TOOLBAR.x + 20, y + 16);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = c.done ? '#0f2a18' : '#9fb2c8';
    const progress = c.done ? 'PASSED!' : `${Math.min(c.target, c.progress).toFixed(1)} / ${c.target}s`;
    ctx.fillText(progress, TOOLBAR.x + 20, y + 32);
  });
  ctx.fillStyle = '#9fb2c8';
  ctx.font = '11px sans-serif';
  ctx.fillText(paused ? 'PAUSED — Space to resume' : 'Space: pause · C: clear', TOOLBAR.x + 12, TOOLBAR.y + TOOLBAR.height - 12);
  void score;
}

function drawTopbar(ctx, score, best, paused, state) {
  ctx.fillStyle = '#1d2632';
  ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.width, TOPBAR.height);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TRUSS & TOWER', 16, 34);
  ctx.fillStyle = '#9fb2c8';
  ctx.font = '13px sans-serif';
  ctx.fillText('a physics sandbox — build it, break it, build it better', 250, 34);
  ctx.fillStyle = '#f2ede2';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${score}`, 860, 35);
  ctx.fillStyle = '#9fb2c8';
  ctx.font = '13px sans-serif';
  ctx.fillText(`best ${best}`, 860, 53);
  ctx.textAlign = 'left';
  for (const button of TOP_BUTTONS) {
    const active = button.id === 'pause' && paused;
    ctx.fillStyle = active ? '#e8a13a' : '#2c3646';
    ctx.fillRect(button.x, button.y, button.width, button.height);
    ctx.strokeStyle = '#4a5768';
    ctx.lineWidth = 1;
    ctx.strokeRect(button.x, button.y, button.width, button.height);
    ctx.fillStyle = active ? '#1d2025' : '#eef2f7';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.id === 'pause' ? (paused ? 'Resume' : 'Pause') : button.label, button.x + button.width / 2, button.y + 26);
  }
  ctx.textAlign = 'left';
  // Wind indicator.
  if (state.windTime > 0) {
    ctx.fillStyle = '#bfe3ff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(state.windDir > 0 ? 'WIND →→→' : '←←← WIND', 700, 35);
  }
}

function drawDragPreview(ctx, toolbar) {
  const drag = toolbar.dragBeam;
  if (!drag) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 161, 58, 0.9)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(drag.ax, drag.ay);
  ctx.lineTo(drag.bx, drag.by);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(drag.ax, drag.ay, 6, 0, Math.PI * 2);
  ctx.arc(drag.bx, drag.by, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWindStreaks(ctx, state) {
  if (state.windTime <= 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i += 1) {
    const y = PLAY.y + 30 + ((i * 53) % (PLAY.height - 60));
    const x = PLAY.x + ((i * 173 + state.time * 900 * state.windDir) % PLAY.width);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 46 * state.windDir, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = canvas.width / VIEW.width;
  return {
    draw(world, toolbar, challenges, score, best, paused) {
      const { state } = world;
      ctx.save();
      ctx.scale(scale, scale);
      drawSky(ctx, state.time);
      drawGround(ctx);
      // Beams under joints under balls.
      for (const beam of state.beams) drawBeam(ctx, beam);
      for (const p of state.particles) {
        if (p.kind === 'joint') drawJoint(ctx, p);
      }
      for (const p of state.weights) drawBall(ctx, p, 'weight');
      if (state.chain) drawBall(ctx, state.chain.ball, 'ball');
      // Debris sparks.
      for (const d of state.debris) {
        ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x - d.size / 2, d.y - d.size / 2, d.size, d.size);
      }
      ctx.globalAlpha = 1;
      drawWindStreaks(ctx, state);
      drawDragPreview(ctx, toolbar);
      drawToolbar(ctx, toolbar, challenges, score, paused);
      drawTopbar(ctx, score, best, paused, state);
      // A passing challenge flashes across the scene.
      if (world.celebrate > 0) {
        ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
        ctx.fillRect(PLAY.x, PLAY.y, PLAY.width, 90);
        ctx.fillStyle = '#ffd27a';
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(world.celebrateText, PLAY.x + PLAY.width / 2, PLAY.y + 58);
        ctx.textAlign = 'left';
      }
      // Hint line at the bottom of the play area.
      if (toolbar.messageTime > 0) {
        ctx.fillStyle = 'rgba(20, 26, 34, 0.8)';
        ctx.fillRect(PLAY.x + 10, VIEW.height - 34, ctx.measureText(toolbar.message).width + 200, 24);
        ctx.fillStyle = '#f2ede2';
        ctx.font = '13px sans-serif';
        ctx.fillText(toolbar.message, PLAY.x + 22, VIEW.height - 17);
      } else if (world.hint) {
        ctx.fillStyle = 'rgba(20, 26, 34, 0.65)';
        ctx.fillRect(PLAY.x + 10, VIEW.height - 34, 560, 24);
        ctx.fillStyle = '#dfe6ee';
        ctx.font = '13px sans-serif';
        ctx.fillText(world.hint, PLAY.x + 22, VIEW.height - 17);
      }
      ctx.restore();
    },
  };
}
