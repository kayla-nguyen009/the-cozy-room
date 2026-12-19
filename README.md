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

## How to Use

1. Enter a username and choose between Bread Bear and Capybara.
2. Enter a room code or share the existing room code with friends.
3. Click Join Room to enter the virtual space.
4. Allow microphone access and unmute to begin communicating.
5. Speak to activate your character's talking animation.
6. Use the emote buttons to express different reactions.
7. Switch between Room View and Character View.
8. Customize the environment by selecting Auto, Day, Sunset or Night.

Each room supports up to six participants. Users joining with
the same room code will automatically be seated together.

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

## Visuals

### Playable Characters

#### Bread Bear

![Bread Bear](screenshots/Screenshot%202026-12-19%20005055.png)

#### Capybara

![Capybara](screenshots/Screenshot%202026-12-19%20005146.png)

### Room View
![Room View](screenshots/Screenshot%202026-12-18%20235455.png)

### Character View
![Character View](screenshots/Screenshot%202026-12-18%20235634.png)

### Dynamic Environment Based on Local Time
![Night Environment](screenshots/Screenshot%202026-12-18%20235006.png)

## Computer Graphics

The Cozy Room was developed using Three.js and Blender,
incorporating several computer graphics techniques:

- 3D modeling and skeletal animation
- Facial animation using shape keys
- Procedural geometry and texture mapping
- Dynamic lighting based on local time
- Quaternion-based animation retargeting
- Camera positioning and transformations
- Real-time rendering and interactive character animations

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

## Tools and Technologies Used

- Blender – 3D modeling, rigging and animation
- Three.js – Real-time 3D graphics and rendering
- JavaScript – Interactivity and application logic
- HTML and CSS – Website structure and styling
- Node.js and Express – Backend server
- LiveKit – Real-time multiplayer voice communication
- Web Audio API – Microphone activity detection
- Visual Studio Code – Development environment
- GitHub – Version control and source code hosting
- Render – Website deployment and hosting
- OpenAI Codex – AI-assisted programming and debugging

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

Future development will focus on further improving Blender
modeling, rigging and animation skills to refine the existing
characters. Planned improvements include cleaner character
models, smoother animations and more expressive facial reactions.

Additional playable characters will also be introduced, each
with unique designs, personalities and animations, giving users
more ways to express themselves and personalize their experience.

## Common Problems and Solutions

### Why is the website taking a while to load?

The website is hosted on Render's free tier. After a period
of inactivity, the server may take up to a minute to restart.

### Why is my microphone not working?

Ensure that microphone permissions are enabled in your browser
and that the correct microphone input device is selected.

### Why can't I see my friends?

Ensure that all participants have entered the same room code
and successfully joined the room.

### Why am I hearing an echo?

Headphones are recommended when multiple participants are
using voice chat in the same physical location.

### Why is multiplayer unavailable when running locally?

Local testing is available without external credentials.
Real-time multiplayer requires LiveKit Cloud credentials
or access through the hosted live demo.

## Author

Kayla Nguyen

Computer Graphics Final Project  
University of Massachusetts Boston  
Fall 2026

[GitHub Profile](https://github.com/kayla-nguyen009)

## Acknowledgments

The Cozy Room was inspired by Discord's voice communication
features and the cozy visual atmosphere of Animal Crossing.

This project was developed as a final project for CS460 –
Computer Graphics at the University of Massachusetts Boston,
applying concepts covered throughout the course, including
scene and camera setup, geometric transformations, quaternions,
animation, texture mapping, materials, lighting and glTF model
integration using Three.js.

The project also provided an opportunity to explore additional
skills beyond the course curriculum, including character modeling
in Blender, skeletal rigging, facial animation and real-time
multiplayer voice communication.