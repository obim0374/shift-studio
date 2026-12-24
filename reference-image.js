import {
  validateReferenceFile,
  validateReferenceDimensions,
  validateFaceCount
} from './reference-validation.mjs';

const $ = id => document.getElementById(id);
const consent = $('referenceConsent');
const fileInput = $('referenceFile');
const preview = $('referencePreview');
const image = $('referenceImage');
const check = $('referenceCheck');
const badge = $('referenceBadge');
const status = $('referenceStatus');

// The reference is deliberately kept in memory, never sent to the server.
let objectURL = null;
let selected = null;
let revision = 0;
let checkedFace = null;
export function getPortrait(){
 return consent.checked && checkedFace ? {image,marks:checkedFace} : null;
}
function releasePortrait(){
 checkedFace=null;
 if(typeof window.dispatchEvent==='function')window.dispatchEvent(new Event('portraitclear'));
}
let detectorPromise = null;

function report(label, message, kind = '') {
  badge.textContent = label;
  badge.className = 'pill' + (kind ? ' ' + kind : '');
  status.textContent = message;
}

function clearReference() {
  revision++;
  releasePortrait();
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = null;
  selected = null;
  image.removeAttribute('src');
  preview.hidden = true;
  fileInput.value = '';
  check.disabled = true;
  check.textContent = 'Check face';
  report('NOT SELECTED', consent.checked
    ? 'Choose an authorized image. It remains in this browser session.'
    : 'Confirm permission to get started. The image stays in this browser session.');
}

consent.addEventListener('change', () => {
  fileInput.disabled = !consent.checked;
  clearReference();
});

$('referenceRemove').addEventListener('click', clearReference);

fileInput.addEventListener('change', async () => {
  if (!consent.checked) return;
  const file = fileInput.files?.[0];
  clearReference();
  if (!file) return;
  const error = validateReferenceFile(file);
  if (error) {
    report('INVALID FILE', error, 'error');
    return;
  }

  const ticket = revision;
  const url = URL.createObjectURL(file);
  objectURL = url;
  image.src = url;
  report('CHECKING IMAGE', 'Decoding the image locally…');
  try {
    await image.decode();
    if (ticket !== revision || !consent.checked) return;
    const dimensionError = validateReferenceDimensions(image.naturalWidth, image.naturalHeight);
    if (dimensionError) {
      clearReference();
      report('INVALID IMAGE', dimensionError, 'error');
      return;
    }
    selected = { name: file.name, width: image.naturalWidth, height: image.naturalHeight };
    $('referenceName').textContent = selected.name;
    $('referenceDimensions').textContent = selected.width + ' × ' + selected.height + ' px';
    preview.hidden = false;
    check.disabled = false;
    report('IMAGE SELECTED', 'Image decoded successfully. Check that one face is visible.');
  } catch {
    if (ticket !== revision) return;
    clearReference();
    report('INVALID IMAGE', 'The browser could not decode this image.', 'error');
  }
});

async function loadImageDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const root = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
      const { FaceLandmarker, FilesetResolver } = await import(root + '/vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(root + '/wasm');
      return FaceLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'CPU'
        },
        runningMode: 'IMAGE',
        numFaces: 2,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5
      });
    })().catch(error => {
      detectorPromise = null;
      throw error;
    });
  }
  return detectorPromise;
}

check.addEventListener('click', async () => {
  if (!selected || !consent.checked) return;
  const ticket = revision;
  check.disabled = true;
  releasePortrait();
  check.textContent = 'Checking…';
  report('LOADING MODEL', 'Loading the face-detection model. Internet is required for model assets.');

  try {
    const detector = await loadImageDetector();
    if (ticket !== revision || !consent.checked) return;
    const result = detector.detect(image);
    const faces = result.faceLandmarks ?? [];
    const error = validateFaceCount(faces.length);
    if (error) {
      report('FACE CHECK FAILED', error, 'error');
      return;
    }
    // This checkpoint confirms detectable facial geometry, not identity or consent.
    checkedFace=faces[0];
    window.dispatchEvent(new Event('portraitready'));
    report('FACE DETECTED', 'One face detected (' + faces[0].length
      + ' landmarks). Choose Animate portrait to use it in the Avatar preview.', 'ready');
  } catch (error) {
    if (ticket !== revision) return;
    console.warn('Reference model could not run:', error);
    report('MODEL UNAVAILABLE', 'Preview is available, but face validation could not run. Check internet access and retry.', 'error');
  } finally {
    if (ticket === revision && selected && consent.checked) {
      check.disabled = false;
      check.textContent = 'Check face again';
    }
  }
});

consent.checked = false;
fileInput.disabled = true;

window.addEventListener('pagehide', () => {
  clearReference();
  consent.checked = false;
  fileInput.disabled = true;
  const oldDetector = detectorPromise;
  detectorPromise = null;
  if (oldDetector) oldDetector.then(d => d.close()).catch(() => {});
});
