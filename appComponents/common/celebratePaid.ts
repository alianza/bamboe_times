const colors = ['#14b8a6', '#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#4ade80'];

export function celebratePaid() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.dataset.paidConfetti = '';
  layer.className = 'pointer-events-none fixed inset-0 z-[100] overflow-hidden motion-reduce:hidden';
  document.body.append(layer);

  for (let i = 0; i < 36; i++) {
    const piece = document.createElement('span');
    piece.className = 'absolute top-2/5 left-1/2 h-2.5 w-1.5 rounded-[1px]';
    piece.style.backgroundColor = colors[i % colors.length];
    layer.append(piece);

    const spread = (Math.random() - 0.5) * 90;
    const lift = 8 + Math.random() * 27;
    const spin = (Math.random() - 0.5) * 1080;
    const animation = piece.animate(
      [
        { transform: 'translate(0, 0) rotate(0deg)', easing: 'cubic-bezier(0.12, 0.65, 0.3, 1)' },
        { transform: `translate(${spread * 0.55}vw, -${lift}vh) rotate(${spin * 0.4}deg)`, offset: 0.35 },
        { transform: `translate(${spread}vw, 65vh) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: 950 + Math.random() * 550 },
    );
    animation.onfinish = animation.oncancel = () => {
      piece.remove();
      if (!layer.childElementCount) layer.remove();
    };
  }
}
