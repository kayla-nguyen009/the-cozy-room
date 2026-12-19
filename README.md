# The Cozy Room

An interactive 3D multiplayer voice chat application inspired by
Discord and Animal Crossing, developed as a computer graphics
final project using Three.js, Blender, and LiveKit.

## Live Demo

[Enter The Cozy Room](https://the-cozy-room.onrender.com/)

Choose your character, join a shared virtual room, and communicate
through real-time voice chat and expressive character animations.

> The website is hosted on Render's free tier and may take
> up to a minute to load after a period of inactivity.

## Screenshots

### Room View
![Room View](screenshots/Screenshot%202026-12-18%20235455.png)

### Character View
![Character View](screenshots/Screenshot%202026-12-18%20235634.png)

### Dynamic Environment Based on Local Time
![Night Environment](screenshots/Screenshot%202026-12-18%20235006.png)

## Features

- Real-time multiplayer voice chat for up to six participants
- Two custom 3D characters, Bread Bear and Capybara
- Microphone-responsive talking animations
- Six interactive emotes, Wave, Surprise, Sad, Happy, Hungry and Laugh
- Synchronized character seating based on join order
- Dynamic day, sunset and night environments
- Room View and Character View cameras
- Animated speech bubbles and mute indicators
- Character entrance and departure effects
- Individual microphone and participant volume controls

## Computer Graphics Techniques

### 3D Modeling and Animation

Custom characters were modeled, rigged and animated in Blender
before being exported as GLB files. Skeletal animations and
facial shape keys bring the characters to life through expressive
movements and reactions.

### Procedural Geometry and Texture Mapping

The room was initially designed in Blender to establish the
layout, furniture placement and overall aesthetic. Due to
challenges encountered when exporting the environment from
Blender, the room was recreated programmatically using Three.js.

This approach allowed for greater control over individual objects,
materials, lighting and dynamic environmental changes.

Furniture, decorations and architectural elements were constructed
using procedural geometry. Custom textures were generated using
the HTML Canvas API and applied to surfaces through Three.js
CanvasTexture to create details such as wood grain and
checkerboard patterns.

### Dynamic Lighting and Environment

The environment automatically adjusts between daytime,
sunset and nighttime based on the user's local device time.
Users can also manually select their preferred environment.

### Character Animation

JavaScript controls transitions between idle, talking and
emote animations. Microphone activity triggers synchronized
character movement and facial expressions.

### Animation Retargeting

Skeletal animation retargeting allows the Capybara character
to reuse Bread Bear's animations while maintaining its own
proportions and rest pose. Quaternion transformations are
used to adapt bone rotations between the two skeletons
at runtime.

### Camera Transformations

Two fixed camera perspectives allow users to switch between
a full-room view and a close-up character view.

## Technologies Used

| Technology | Purpose |
|---|---|
| Three.js | 3D graphics and WebGL rendering |
| Blender | Character modeling, rigging, animation and initial room design |
| JavaScript | Application logic and interactivity |
| HTML and CSS | Website interface and styling |
| Node.js | Server-side runtime |
| Express | Backend server and API endpoints |
| LiveKit | Real-time multiplayer voice communication |
| WebRTC | Real-time audio transmission |
| Web Audio API | Microphone activity detection |
| Render | Website hosting |

## Local Installation

### Prerequisites

- Node.js 20 or newer
- npm
- Git

### Running the Project

1. Clone the repository.

```bash
git clone https://github.com/kayla-nguyen009/the-cozy-room.git
```

2. Navigate to the project directory.

```bash
cd the-cozy-room
```

3. Install dependencies.

```bash
npm install
```

4. Start the server.

```bash
npm start
```

For Windows PowerShell users, the following commands can be used
instead for steps 3 and 4.

```powershell
npm.cmd install
npm.cmd start
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Local Testing

The application supports local testing without LiveKit credentials.
Users can explore the 3D environment, select characters, test
microphone-responsive animations and interact with a simulated
second character using the Two-character test feature.

### Multiplayer Configuration (Optional)

To enable real-time multiplayer voice communication, create a
[LiveKit Cloud](https://cloud.livekit.io/) project.

Create a `.env` file in the root directory using `.env.example`
as a template and configure the following environment variables:

```env
LIVEKIT_URL=your_livekit_url
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret
```

Restart the server after adding the credentials.

Private credentials are excluded from the public repository.

## Project Structure

| File | Description |
|---|---|
| main.js | Application initialization, rendering loop, camera controls and multiplayer integration |
| room.js | Procedural room geometry, furniture, decorations and textures |
| avatars.js | Character loading, positioning and visual effects |
| animations.js | Skeletal animations, facial expressions and animation retargeting |
| emotes.js | Character reactions and expressive animations |
| environment.js | Dynamic lighting and time-based environments |
| microphone.js | Microphone input and audio activity detection |
| seats.js | Character seating positions and orientations |
| seating.js | Multiplayer seat assignment and synchronization |
| server.js | Express server and LiveKit access token generation |
| index.html | Website interface and controls |
| style.css | User interface styling |

## Future Improvements

Future development will focus on expanding the selection of
playable characters, each with unique designs, animations and
expressions. Additional characters will provide users with more
ways to express their personalities and create a more personalized
and welcoming virtual experience.

## Author

Kayla Nguyen

Computer Graphics Final Project  
University of Massachusetts Boston  
Fall 2026

[GitHub Profile](https://github.com/kayla-nguyen009)
