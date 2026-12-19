# The Cozy Room

A computer graphics final project built with Three.js and Blender. Up to six people can share a 3D room, talk over WebRTC and react as Bread Bear or Capybara.

<!-- Add the verified Render demo URL here after deployment. -->

## Explore the scene locally

With Node.js 20 or newer installed, open the project folder in VS Code and run these commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd start
```

Open [localhost:3000](http://localhost:3000). Choose a name and character, then select **Join room**. Unmute to allow microphone access. Speak and pause to see the transition between talking and idle. Switch between Room View and Character View to see the facial animation up close.

With LiveKit credentials unset, expand **Two-character test** and choose **Add guest**. Simulate speech or trigger Wave, Surprise, Sad, Happy, Hungry and Laugh. The guest needs no microphone. Local mode measures audio levels on the device.

## Graphics walkthrough

| Source | What to look for |
| --- | --- |
| [Room](public/room.js) | Furniture, decorations and procedural surface textures built in Three.js |
| [Environment](public/environment.js) | Day, sunset and night transitions |
| [Avatars](public/avatars.js) | GLB loading, character placement, speech bubbles and entrance effects |
| [Animation](public/animations.js) and [emotes](public/emotes.js) | Skeletal clips, facial morph targets and timed reactions |
| [Main loop](public/main.js) | Camera placement, frame updates, interface events and LiveKit synchronization |
| [Microphone](public/microphone.js) | Local speech detection using the Web Audio API |
| [HTML](public/index.html) and [CSS](public/style.css) | Room controls and layout |

Compare the same wave on both characters. The bear supplies the motion clips. JavaScript retargets the motion to the capybara while preserving its rest pose. The capybara uses eye changes and animated symbols to express reactions.

## Multiplayer

Create a [LiveKit Cloud project](https://cloud.livekit.io/). For local development, copy .env.example to .env only if you do not already have one. Set LIVEKIT_URL to the project WebSocket URL and fill in LIVEKIT_API_KEY and LIVEKIT_API_SECRET. Restart the server.

Join the same room code from two clients with different names. Use headphones to prevent feedback. Unmute one participant and check the other client's audio, speaking animation and volume control. Leave and rejoin to check seat reuse.

[Express](server.js) issues room tokens. After connection, [the seating service](seating.js) assigns [six positions](public/seats.js) in join order and saves them as LiveKit participant attributes. Leaving frees a position without moving the remaining participants.

## Deploy on Render

Connect the GitHub repository to a [Render Web Service](https://render.com/docs/web-services). Choose Node, branch main, build command `npm ci`, start command `npm start` and health check path `/healthz`. Use one instance because the seat assignment queue runs in memory.

Set the three LiveKit variables in Render's environment settings for voice chat. Keep .env out of Git. Render supplies PORT. Open the deployed HTTPS address and verify microphone access and multiplayer with two clients.

**Public demo limitation** — Anyone who can reach the token endpoint can request a token for a valid room code when multiplayer is enabled. Room codes are shared identifiers. Add access controls and request limits before opening voice access to an unrestricted audience. Leaving the LiveKit variables unset enables the local graphics demo instead.
