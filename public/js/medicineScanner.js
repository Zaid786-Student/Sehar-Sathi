/* Opens the device camera, lets the person capture a photo of a medicine
   pack, and runs on-device OCR (Tesseract.js, loaded from CDN in
   dashboard.html) to read the printed name off it. Nothing here uploads the
   photo anywhere — OCR runs entirely in the browser.

   Requires a secure context (https:// or localhost) — browsers block camera
   access on plain http://. */

let activeCameraStream = null;

/**
 * @param {HTMLVideoElement} videoEl
 * @returns {Promise<void>}
 */
async function startCamera(videoEl) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error("Camera access isn't supported in this browser.");
  }
  if (!window.isSecureContext) {
    throw new Error("Camera works only on https:// or localhost (this page is on plain http).");
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false
    });
  } catch (e) {
    if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) throw new Error("Camera permission was blocked. Allow the camera in your browser settings.");
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });   // any camera (e.g. laptop)
  }
  activeCameraStream = stream;
  videoEl.srcObject = stream;
  await videoEl.play();
}

function stopCamera() {
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach(track => track.stop());
    activeCameraStream = null;
  }
}

/**
 * Captures the current video frame and runs OCR on it.
 * @param {HTMLVideoElement} videoEl
 * @param {HTMLCanvasElement} canvasEl
 * @param {(status: string) => void} onProgress
 * @returns {Promise<string>} recognized text
 */
async function captureAndRecognize(videoEl, canvasEl, onProgress) {
  if (typeof Tesseract === "undefined") {
    throw new Error("The OCR library didn't load — check your internet connection and try again.");
  }

  if (!videoEl.videoWidth || !videoEl.videoHeight) {
    throw new Error("The camera isn't ready yet — wait a second for the preview to appear, then try again.");
  }
  canvasEl.width = videoEl.videoWidth;
  canvasEl.height = videoEl.videoHeight;
  const ctx = canvasEl.getContext("2d");
  ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
  const frame = canvasEl.toDataURL("image/png");

  if (onProgress) onProgress("Reading text from the photo…");

  const worker = await Tesseract.createWorker("eng", 1, {
    logger: m => {
      if (onProgress && m.status === "recognizing text") {
        onProgress(`Reading text… ${Math.round((m.progress || 0) * 100)}%`);
      }
    }
  });

  try {
    const { data } = await worker.recognize(frame);
    return data.text || "";
  } finally {
    await worker.terminate();
  }
}
