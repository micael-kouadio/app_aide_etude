import confetti from 'canvas-confetti';

export function fireConfetti() {
  try {
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.7 },
      colors: ['#4F46E5', '#10B981', '#F59E0B', '#3B82F6', '#8B5CF6'],
      disableForReducedMotion: true,
    });
  } catch (e) {
    // Graceful fallback si non supporté
  }
}

export function fireSuccessBurst() {
  try {
    const end = Date.now() + 800;
    const interval: any = setInterval(() => {
      if (Date.now() > end) {
        return clearInterval(interval);
      }
      confetti({
        startVelocity: 30,
        spread: 360,
        ticks: 50,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
        colors: ['#4F46E5', '#10B981', '#F59E0B'],
      });
    }, 200);
  } catch (e) {}
}
