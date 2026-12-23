// Web kamerası + MediaPipe Hand Landmarker.
// Kareler yalnızca bellekte işlenir; hiçbir yere kaydedilmez veya gönderilmez.
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const CAMERA_ERRORS = {
  NotAllowedError: 'Camera permission was denied. Allow it from the address bar, then try again.',
  SecurityError: 'The browser blocked camera access.',
  NotFoundError: 'No camera was found on this device.',
  OverconstrainedError: 'No suitable camera was found.',
  NotReadableError: 'The camera is busy. Close other apps that use it and try again.',
  AbortError: 'The camera could not start. Try again.',
};

export function describeCameraError(error) {
  return CAMERA_ERRORS[error?.name] ?? `Could not start hand tracking: ${error?.message ?? error}`;
}

export function createHandTracker({ video, overlay, onHands, onEnded }) {
  let landmarker = null;
  let stream = null;
  let frame = 0;

  async function loadLandmarker() {
    const files = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: '/models/hand_landmarker.task', delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minTrackingConfidence: 0.5,
    });
    try {
      return await HandLandmarker.createFromOptions(files, options('GPU'));
    } catch {
      return HandLandmarker.createFromOptions(files, options('CPU'));
    }
  }

  function draw(hands) {
    const ctx = overlay.getContext('2d');
    const { width, height } = overlay;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = '#9ff5e4';
    ctx.fillStyle = '#ff6fe0';
    ctx.lineWidth = 3;
    for (const hand of hands) {
      ctx.beginPath();
      for (const { start, end } of HandLandmarker.HAND_CONNECTIONS) {
        ctx.moveTo(hand[start].x * width, hand[start].y * height);
        ctx.lineTo(hand[end].x * width, hand[end].y * height);
      }
      ctx.stroke();
      for (const point of hand) {
        ctx.beginPath();
        ctx.arc(point.x * width, point.y * height, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function loop() {
    let lastTime = -1;
    const tick = () => {
      // Aynı video karesini iki kez analiz etme.
      if (video.readyState >= 2 && video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        const { landmarks } = landmarker.detectForVideo(video, performance.now());
        draw(landmarks);
        onHands(landmarks, video.videoWidth / video.videoHeight);
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
  }

  function stop() {
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop()); // kamera ışığı söner
    stream = null;
    video.srcObject = null;
    overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('This browser cannot open a camera here. Use http://localhost or HTTPS.');
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        stop();
        onEnded();
      });
      video.srcObject = stream;
      await video.play();
      overlay.width = video.videoWidth;
      overlay.height = video.videoHeight;
      landmarker ??= await loadLandmarker();
      loop();
    } catch (error) {
      stop();
      throw error;
    }
  }

  return { start, stop };
}
