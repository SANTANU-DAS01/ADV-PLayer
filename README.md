# Advanced React Video Player

A feature-rich, modern video player built with React and HLS.js, designed for streaming HLS (.m3u8) videos with professional-grade controls and user experience.

## 🚀 Features

### Core Playback
- **HLS Streaming Support** - Native support for .m3u8 HLS streams
- **Multiple Video Sources** - Playlist support with seamless switching
- **Auto-play Management** - Smart autoplay with fallback handling
- **Video End Detection** - Automatic playlist progression

### Quality Control
- **Adaptive Quality Selection** - Manual quality switching (240p, 480p, 720p, 1080p)
- **Highest Quality Start** - Begins playback at maximum available quality
- **Buffer Management** - Intelligent buffer clearing for immediate quality changes
- **Audio Sync Fix** - Prevents audio loss during quality transitions

### User Interface
- **Modern Controls** - Clean, responsive control interface
- **Auto-hide Controls** - Controls fade out during playback (2s timeout)
- **Loading Indicators** - Smart loading spinners for buffering states
- **Play/Pause Animation** - Smooth visual feedback for user actions

### Navigation & Seeking
- **Progress Bar Interaction** - Click-to-seek and drag-to-scrub
- **Skip Controls** - Forward/backward video navigation
- **Precise Seeking** - Frame-accurate seeking with buffer optimization
- **Safe Seeking** - Prevents accidental video end triggers

### Display Modes
- **Fullscreen Support** - Native fullscreen with proper event handling
- **Theater Mode** - Expanded viewing experience
- **Responsive Design** - Adapts to different screen sizes

### Audio Controls
- **Volume Control** - Slider with hover expansion
- **Mute Toggle** - One-click mute/unmute functionality
- **Volume Persistence** - Remembers volume settings

### Advanced Features
- **Cursor Management** - Auto-hide cursor during playback
- **Keyboard Shortcuts** - Space bar for play/pause
- **Error Handling** - Comprehensive error management and recovery
- **Memory Management** - Proper cleanup and resource management

## 🛠️ Technical Implementation

### Built With
- **React 18** - Modern React with hooks
- **HLS.js** - Industry-standard HLS streaming library
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Beautiful, customizable icons

### Key Technical Features
- **Ref-based State Management** - Optimized performance with useRef
- **Event-driven Architecture** - Comprehensive video event handling
- **Buffer Optimization** - Smart buffer management for quality changes
- **Memory Leak Prevention** - Proper cleanup of timeouts and listeners

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/advanced-react-video-player.git

# Navigate to project directory
cd advanced-react-video-player

# Install dependencies
npm install

# Start development server
npm run dev
```

## 🎯 Usage

```jsx
import Player from './components/Player';

function App() {
  return (
    <div className="App">
      <Player />
    </div>
  );
}
```

## 🔧 Configuration

The player comes pre-configured with sample HLS streams. To use your own videos:

1. Replace the `playList` array in `Player.jsx`
2. Add your HLS (.m3u8) stream URLs
3. Ensure proper CORS configuration for your video server

## 🎨 Customization

- **Styling**: Modify Tailwind classes in the component
- **Controls**: Add/remove control buttons as needed
- **Behavior**: Adjust timeouts and thresholds in the configuration section

## 🐛 Known Issues & Solutions

- **Frame Freeze**: Resolved with smart loading indicators
- **Audio Loss**: Fixed with pause/play cycle during quality changes
- **Buffer Issues**: Handled with proper HLS buffer management

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- HLS.js team for the excellent streaming library
- React team for the amazing framework
- Tailwind CSS for the utility-first approach
- Lucide for the beautiful icons

---

**Built with ❤️ for the modern web**