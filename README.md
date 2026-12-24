# Shift Studio — Live facial transformation
A local macOS-friendly prototype. It applies adjustable geometric effects to your own face using MediaPipe landmarks and WebGL, and optional pitch/tone effects to a live microphone. It is not a photorealistic identity replacement or voice clone.

## Start
1. Install Node.js (18+), if not already installed.
2. Open Terminal in this folder and run `node server.mjs`.
3. Open http://127.0.0.1:8765 in Google Chrome.
4. Click Start camera and allow permission. Internet access is needed the first time to load the model and its WebAssembly runtime from the public MediaPipe CDN. No webcam frames are uploaded by this application.
5. Select a preset or adjust sliders after face tracking becomes active.

## Telegram test
- Install OBS Studio and confirm OBS Virtual Camera is supported on your macOS version.
- Click Open output and allow the popup. Keep the studio and output window open. Add the output window to OBS using window capture and start the virtual camera. The output has a permanent AI-altered label.
- Select that camera in Telegram Desktop, if offered. Start with a consenting test call; compatibility varies.
- For audio, enable microphone, choose a voice style and route the output to a compatible virtual audio device (e.g. BlackHole) if your browser allows selection. Then select that device as Telegram's microphone. Use headphones to prevent feedback. Never route the monitoring back into the physical microphone.
- The audio controls do not clone a person's voice. The mic is silent until you enable processed output.

## Limitations
- Requires a compatible browser, graphics acceleration, access to the public model assets and appropriate camera/mic permissions.
- The face warp is a creative visual effect; lighting and pose affect tracking. No target-face upload or impersonation mode.
- No companion app, device driver, Telegram login, hosting, recording, or cloud inference is included. Virtual devices must be installed separately.
- Actual webcam, microphone, OBS and Telegram interoperability must be tested on your Mac.

Only use the studio with informed consent; let call participants know when their conversation is AI-altered.

## Development branch: reference images
The reference-image milestone adds an explicit permission checkbox, a local portrait preview, format/size/dimension checks, and an optional MediaPipe single-face check. It does not animate the selected image or substitute it into the video feed. The photo is not sent to the server or stored between sessions.

Use a synthetic portrait, your own likeness, or a portrait with explicit permission. Open the studio and tick the permission checkbox, select a JPG/PNG/WebP image, then click Check face. Remove clears the image. The face-check model must load successfully before this step can report a detectable face.

To run the validation unit tests: `node --test tests/reference-validation.test.mjs`.

The image check identifies facial geometry; it does not verify identity or whether a person has consented.

## Development branch: synthetic avatar animation
Select the **Avatar** preview or click **Use live avatar**, choose Nova or Sol, and start your camera. These built-in fictional characters are drawn with Canvas 2D. MediaPipe's live facial landmarks and expression scores drive head motion, blinking, mouth opening, and smiling. The selected reference image is not used as the character's texture or identity.

The character's video frames include a baked-in synthetic-avatar disclosure, and the clean output window follows the selected processed video mode. This is a stylized, local proof of motion—not a photorealistic animation or identity replacement model.

For improved nodding, look straight toward the camera and click **Center head pose** after tracking starts. The browser estimates relative vertical head rotation from the depth of the tracked forehead and chin, then applies a stylized 2D tilt to the avatar. Recenter if the resting pose is offset. It updates automatically for either character and retains the disclosure. Extreme angles and different lighting may still affect accuracy.

Run all tests with `node --test tests/*.test.mjs`. Browser webcam and actual virtual-camera compatibility must still be tested.
