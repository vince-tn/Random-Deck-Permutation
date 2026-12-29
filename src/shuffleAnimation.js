const duration = 1300;
const maxDelay = 150;
const pad = 12;

const randomBetween = (min, max) => min + Math.random() * (max - min);
const radians = (degrees) => degrees * Math.PI / 180;

const easeInOut = (t) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const easeIn = (t) => t * t;
const easeOut = (t) => 1 - (1 - t) ** 2;
const settle = (t) => 1 - (1 - t) ** 3;

const findPile = (grid) => {
  const { top, bottom, width, height } = grid.getBoundingClientRect();
  const isTall = height > width;
  const visibleTop = Math.max(top, 0);
  const visibleBottom = Math.max(Math.min(bottom, window.innerHeight), visibleTop);
  return {
    x: width / 2,
    y: visibleTop - top + (visibleBottom - visibleTop) * (isTall ? 0.36 : 0.5),
    lift: isTall ? 1.6 : 1.2
  };
};

const drawCard = (image, width, height, ratio, lift) => {
  const margin = 14;
  const scale = ratio * lift;
  const sprite = document.createElement('canvas');
  sprite.width = Math.ceil((width + margin * 2) * scale);
  sprite.height = Math.ceil((height + margin * 2) * scale);
  const ctx = sprite.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(margin, margin);
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(0, 0, width, height, 7);
  else ctx.rect(0, 0, width, height);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 8 * scale;
  ctx.shadowOffsetY = 3 * scale;
  ctx.fill();
  ctx.restore();
  ctx.clip();
  ctx.drawImage(image, 0, 0, width, height);
  return { sprite, width: width + margin * 2, height: height + margin * 2 };
};

const planPath = (slot, index, total, pile) => {
  const { x, y, width } = slot;
  const side = index % 2 ? 1 : -1;
  const split = side * width * pile.lift * randomBetween(1.1, 1.3);
  const lean = side * randomBetween(8, 16);
  const pileY = pile.y + (index - total / 2) * 0.35;

  return {
    delay: randomBetween(0, maxDelay),
    stops: [
      { at: 0, x, y, tiltX: 0, tiltY: 0, turn: 0, scale: 1 },
      {
        at: 0.3,
        ease: easeInOut,
        x: pile.x + randomBetween(-0.5, 0.5) * width,
        y: pile.y + randomBetween(-0.4, 0.4) * width,
        tiltX: randomBetween(-60, 60),
        tiltY: randomBetween(-60, 60),
        turn: randomBetween(-55, 55),
        scale: pile.lift
      },
      { at: 0.42, ease: easeInOut, x: pile.x + split, y: pileY, tiltX: 18, tiltY: lean, turn: lean, scale: pile.lift },
      { at: 0.52, ease: easeIn, x: pile.x, y: pileY, tiltX: 18, tiltY: 0, turn: 0, scale: pile.lift },
      { at: 0.62, ease: easeOut, x: pile.x - split, y: pileY, tiltX: 18, tiltY: -lean, turn: -lean, scale: pile.lift },
      { at: 0.72, ease: easeIn, x: pile.x, y: pileY, tiltX: 18, tiltY: 0, turn: 0, scale: pile.lift },
      { at: 1, ease: settle, x, y, tiltX: 0, tiltY: 0, turn: 0, scale: 1 }
    ]
  };
};

const placeCard = (ctx, card, stops, progress, ratio) => {
  let next = 1;
  while (progress > stops[next].at) next++;
  const from = stops[next - 1];
  const to = stops[next];
  const t = to.ease((progress - from.at) / (to.at - from.at));
  const mix = (key) => from[key] + (to[key] - from[key]) * t;

  const tiltX = radians(mix('tiltX'));
  const tiltY = radians(mix('tiltY'));
  const turn = radians(mix('turn'));
  const scale = mix('scale') * ratio;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const skew = Math.sin(tiltX) * Math.sin(tiltY);

  ctx.setTransform(
    Math.cos(tiltY) * cos * scale,
    (Math.cos(tiltX) * sin + skew * cos) * scale,
    -Math.cos(tiltY) * sin * scale,
    (Math.cos(tiltX) * cos - skew * sin) * scale,
    (mix('x') + pad) * ratio,
    (mix('y') + pad) * ratio
  );
  ctx.drawImage(card.sprite, -card.width / 2, -card.height / 2, card.width, card.height);
};

export const playShuffle = (canvas, grid, image) => new Promise((resolve, reject) => {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const slots = [...grid.children].map((slot) => ({
    x: slot.offsetLeft + slot.offsetWidth / 2,
    y: slot.offsetTop + slot.offsetHeight / 2,
    width: slot.offsetWidth,
    height: slot.offsetHeight
  }));
  const gridWidth = grid.offsetWidth;
  const gridHeight = grid.offsetHeight;
  const pile = findPile(grid);
  const paths = slots.map((slot, i) => planPath(slot, i, slots.length, pile));
  const card = drawCard(image, slots[0].width, slots[0].height, ratio, pile.lift);

  grid.parentElement.style.setProperty('--pile-y', `${pile.y}px`);
  canvas.width = Math.round((gridWidth + pad * 2) * ratio);
  canvas.height = Math.round((gridHeight + pad * 2) * ratio);
  canvas.style.width = `${gridWidth + pad * 2}px`;
  canvas.style.height = `${gridHeight + pad * 2}px`;
  canvas.style.inset = `-${pad}px auto auto -${pad}px`;

  const ctx = canvas.getContext('2d');
  let start = null;

  const drawFrame = (now) => {
    start ??= now;
    const elapsed = now - start;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paths.forEach(({ delay, stops }) => {
      placeCard(ctx, card, stops, Math.min(Math.max((elapsed - delay) / duration, 0), 1), ratio);
    });

    if (elapsed < duration + maxDelay) requestAnimationFrame(nextFrame);
    else resolve();
  };

  function nextFrame(now) {
    try {
      drawFrame(now);
    } catch (error) {
      reject(error);
    }
  }

  requestAnimationFrame(nextFrame);
});
