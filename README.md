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
- The face warp is a creative visual effect; lighting and pose affect tracking. Portrait mode uses a separate renderer.
- No companion app, device driver, Telegram login, hosting, recording, or cloud inference is included. Virtual devices must be installed separately.
- Actual webcam, microphone, OBS and Telegram interoperability must be tested on your Mac.

Only use the studio with informed consent; let call participants know when their conversation is AI-altered.

## Development branch: reference images
The reference-image milestone adds an explicit permission checkbox, a local portrait preview, format/size/dimension checks, and an optional MediaPipe single-face check. After validation, **Animate portrait** can use that image in Avatar mode. The photo is not sent to the server or stored between sessions.

Use a synthetic portrait, your own likeness, or a portrait with explicit permission. Open the studio and tick the permission checkbox, select a JPG/PNG/WebP image, then click Check face. Remove clears the image. The face-check model must load successfully before this step can report a detectable face.

To run the validation unit tests: `node --test tests/reference-validation.test.mjs`.

The image check identifies facial geometry; it does not verify identity or whether a person has consented.

## Development branch: synthetic avatar animation
Select the **Avatar** preview or click **Use live avatar**, choose Nova or Sol, and start your camera. These built-in fictional characters are drawn with Canvas 2D. MediaPipe's live facial landmarks and expression scores drive head motion, blinking, mouth opening, and smiling. Select **Animate portrait** for a separate photo-based mode.

The character's video frames include a baked-in synthetic-avatar disclosure, and the clean output window follows the selected processed video mode. This is a stylized, local proof of motion—not a photorealistic animation or identity replacement model.

For improved nodding, look straight toward the camera and click **Center head pose** after tracking starts. The browser estimates relative vertical head rotation from the depth of the tracked forehead and chin, then applies a stylized 2D tilt to the avatar. Recenter if the resting pose is offset. It updates automatically for either character and retains the disclosure. Extreme angles and different lighting may still affect accuracy.

Run all tests with `node --test tests/*.test.mjs`. Browser webcam and actual virtual-camera compatibility must still be tested.

## Avatar expression, upper-body and appearance milestone

- Face animation now separates jaw opening, lip closure, rounding, stretching, upper/lower lip movement, jaw shift and individual smile/frown corners. The synthetic face renderer moves the lower jaw and draws different lip shapes during speech; it does not reproduce a reference person's appearance.
- In Avatar mode, enable **Upper-body tracking** to load an additional local MediaPipe pose model. Position the camera so both shoulders are visible, then click **Center shoulders** while sitting straight. Shoulder lean, tilt and relative spread drive the torso independently of the face. Nova and Sol also support arm and hand gestures.
- In **Avatar appearance**, choose a hoodie, T-shirt or jacket. An optional fabric swatch is cropped onto the clothing; this is not AI garment transfer or virtual try-on.
- Choose a background preset or upload a room/landscape photo. Fabric and background images are decoded locally, limited to JPG/PNG/WebP under 8 MB and 4096 pixels per side, and never retained across browser sessions.
- The extra model may reduce frame rate; turn upper-body tracking off if the camera lags. Models require internet access to load; the camera processing and image compositing run in the browser. The live avatar's permanent synthetic label is retained.

These are stylized two-dimensional effects driven by facial and shoulder geometry; the webcam test is necessary to judge responsiveness on actual hardware. No photorealistic face replacement, voice clone or real-person impersonation is supported.

## Animated portrait
With permission to animate and share the likeness, select one front-facing portrait, check the face and click **Animate portrait**. Start the camera and center your pose. Tell participants before sharing the labeled output. Removing the image or withdrawing permission returns the portrait selection to Nova.

The browser maps live expressions onto the source photo through WebGL. Hair, clothing and scenery come from the image. Gentle nods and small turns work best. This 2D effect approximates blinking and the inside of the mouth. Large movements can distort the background. It cannot reconstruct unseen angles or guarantee exact likeness. The studio does not save the photo to the repository.

## Gesture test
Select Nova or Sol, enable upper-body tracking and keep both shoulders in view. Raise your wrists, then enable **Track individual fingers** to load a separate hand model. Test an open palm, pointing, crossing wrists and lowering both hands. Missing finger detections fall back to rounded hands. When an elbow is hidden the renderer estimates its position. Turning off upper-body tracking stops gesture inference. Three simultaneous models may reduce frame rate.

Animated portrait supports a limited forward/back lean effect based on visible face width. Click **Center head pose** while looking straight ahead at a comfortable distance. Turning sideways can also change measured width. The photo renderer cannot reconstruct hands or held objects.

## Private multi-angle reference capture
Open **My digital twin · Capture views** and start the camera. Sit alone in even light. Follow the mirrored preview for front, left and right views. Once the angle is in range for 350 ms, click to save the displayed frame. Select a thumbnail to retake it. The app uses nose position relative to the cheeks as an approximate direction cue. It does not verify identity or consent. The frames include the visible room and stay in this tab until cleared, camera stop or page exit. They are for review only. No reconstruction or training runs in this step.

## Script to video
Open /video.html. Paste your English script, select the matching voice slot and import a Sound recording made in ChatGPT. The four slots organize American or Ukrainian-accented English takes by male or female voice. Changing slots selects a different recording. The site does not synthesize or convert voices. Reloading clears the imported takes.

Choose Nova, Sol or a portrait you have permission to animate. Preview or record a labeled video in real time with the tab visible. Captions use relative text lengths and mouth movement uses audio volume, so the timing is approximate. Export uses the browser's supported MediaRecorder format, usually WebM. Test a short take first. The entire recording is held in memory.
