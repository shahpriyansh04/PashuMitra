# Education Module - Architecture & Component Overview

## 🏗️ Component Architecture

```
EducationScreen (Main Container)
│
├─── Tab Navigation
│    ├─ Content Tab
│    └─ Quiz Tab
│
├─── Content Section (when Content tab active)
│    │
│    ├─ Section 1: Content of the Day
│    │  └─ YouTubeMiniplayer
│    │     ├─ WebView (YouTube embed)
│    │     ├─ Play/Pause Button (animated)
│    │     ├─ Bottom Controls
│    │     │  ├─ Mute Toggle
│    │     │  ├─ Speed Control (1x-2x)
│    │     │  ├─ Rewind Button
│    │     │  └─ Fullscreen Button
│    │     └─ Info Section
│    │        ├─ Duration
│    │        ├─ Quality
│    │        └─ Speed Display
│    │
│    ├─ Section 2: Flashcards
│    │  ├─ Section Header + Counter
│    │  ├─ FlatList (Horizontal Carousel)
│    │  │  └─ FlashCard (multiple)
│    │  │     ├─ Front (Question)
│    │  │     └─ Back (Answer - flipped)
│    │  └─ Navigation Controls
│    │     ├─ Previous Button
│    │     └─ Next Button
│    │
│    ├─ Section 3: Audio Capsules
│    │  ├─ Section Header + Counter
│    │  ├─ AudioCapsule (displayed one at a time)
│    │  │  ├─ Header
│    │  │  │  ├─ Icon
│    │  │  │  ├─ Title
│    │  │  │  └─ Language Badge
│    │  │  ├─ Description
│    │  │  ├─ Waveform Visualizer
│    │  │  ├─ Progress Bar
│    │  │  ├─ Time Display
│    │  │  ├─ Control Buttons
│    │  │  │  ├─ Skip -10s
│    │  │  │  ├─ Play/Pause (centered)
│    │  │  │  └─ Skip +10s
│    │  │  └─ Secondary Controls
│    │  │     ├─ Volume Toggle
│    │  │     └─ Visual Mode Toggle
│    │  └─ Navigation
│    │     ├─ Previous Button
│    │     ├─ Dot Indicators
│    │     └─ Next Button
│    │
│    └─ Call-to-Action
│       └─ "Start Quiz Now" Button
│
└─── Quiz Section (when Quiz tab active)
     │
     ├─ Quiz Intro (if not started)
     │  ├─ Title & Description
     │  ├─ Stats Display
     │  │  ├─ Question Count
     │  │  └─ Estimated Duration
     │  ├─ Benefits List
     │  └─ Start Quiz Button
     │
     ├─ Quiz Questions (if in progress)
     │  ├─ Progress Card
     │  │  ├─ Question Counter
     │  │  └─ Progress Bar
     │  ├─ Question Card
     │  │  ├─ Question Text
     │  │  └─ Option Buttons (Radio buttons)
     │  └─ Next/Submit Button
     │
     └─ Results Screen (if completed)
        ├─ Results Title
        ├─ Score Circle
        │  ├─ Percentage
        │  └─ Correct Count
        ├─ Performance Badge (conditional emoji)
        ├─ Feedback Card
        │  └─ Review Items (each question)
        │     ├─ Status Icon
        │     ├─ Question
        │     └─ Correct Answer (if wrong)
        ├─ Retake Button
        └─ Back to Content Button
```

---

## 🔗 Data Flow Diagram

```
mockData.ts
│
├─ mockBiosecurityFlashCards (8 items)
│  └─ FlashCard Component
│     └─ EducationScreen (flashcard carousel)
│
├─ mockAudioCapsules (4 items)
│  └─ AudioCapsule Component
│     └─ EducationScreen (audio player)
│
├─ mockQuiz (1 quiz, 5 questions)
│  └─ EducationScreen
│     ├─ Quiz state management
│     ├─ Answer selection
│     ├─ Results calculation
│     └─ Feedback rendering
│
└─ mockEducationModules (for reference)
   └─ May be used for future expansions
```

---

## 📦 Component Hierarchy & Props

### YouTubeMiniplayer Props
```typescript
interface YouTubeMinplayerProps {
  videoId: string;        // YouTube video ID
  title?: string;         // Video title for display
}
```

### FlashCard Props
```typescript
interface FlashCardProps {
  card: FlashCardData;           // Question & answer
  isActive: boolean;             // If in viewport
  onFlip?: () => void;          // Callback on flip
}

interface FlashCardData {
  id: string;
  question: string;
  answer: string;
}
```

### AudioCapsule Props
```typescript
interface AudioCapsuleProps {
  capsule: AudioCapsuleData;     // Audio metadata
}

interface AudioCapsuleData {
  id: string;
  title: string;
  description: string;
  duration: number;              // in seconds
  language: 'hindi' | 'english';
  audioUrl: string;
}
```

---

## 🎨 Styling Layers

### Layer 1: Container
- Background: `#f3f4f6` (Light gray)
- Flex layout with tab bar + content

### Layer 2: Tab Navigation
- Background: `#ffffff` (White)
- Border-bottom: `#e5e7eb` (Gray border)
- Active indicator: `#2563eb` (Blue)

### Layer 3: Content Areas
- Cards: `#ffffff` (White)
- Border radius: 12-16px
- Shadow: elevation 3-8

### Layer 4: Interactive Elements
- Primary color: `#2563eb` (Blue)
- Success color: `#10b981` (Green)
- Text: `#111827` (Dark gray for headings)
- Text: `#6b7280` (Medium gray for secondary)

---

## 🔄 State Management Flow

### EducationScreen State
```typescript
const [mode, setMode] = useState<'content' | 'quiz'>('content');
const [quizStarted, setQuizStarted] = useState(false);
const [currentQuestion, setCurrentQuestion] = useState(0);
const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
const [showResults, setShowResults] = useState(false);
const [currentFlashCardIndex, setCurrentFlashCardIndex] = useState(0);
const [currentAudioCapsuleIndex, setCurrentAudioCapsuleIndex] = useState(0);
```

### Quiz Logic Flow
```
Quiz Intro Screen
       ↓
    [Start]
       ↓
Question 1 → Question 2 → ... → Question 5
       ↓
    [Submit]
       ↓
Results Screen (Score + Review)
       ↓
[Retake] or [Back to Content]
```

### Flashcard Navigation
```
Card 1 → Card 2 → ... → Card 8
  ↓        ↓               ↓
[◄ Previous] [Next ►]
```

### Audio Capsule Navigation
```
Capsule 1 ← → Capsule 2 ← → Capsule 3 ← → Capsule 4
   ↓           ↓           ↓           ↓
Dots: ● ○ ○ ○  (tap to jump)
```

---

## ⏱️ Animation Timings

| Element | Duration | Type |
|---------|----------|------|
| Tab switch | 300ms | Opacity fade |
| Play button | 100ms + 100ms | Scale up/down |
| Flashcard flip | 500ms | Rotate 180° |
| Progress bar | 100ms | Linear width |
| Mode change | 300ms | Opacity |

---

## 🎯 User Interactions

### Content Tab
1. **Video Player**
   - Tap play → Animated button, video plays
   - Tap speed button → Cycle through speeds (1x, 1.25x, 1.5x, 1.75x, 2x)
   - Tap volume → Toggle mute state

2. **Flashcards**
   - Scroll horizontally → Auto-snap to card
   - Tap card → Flip animation shows answer
   - Tap Previous/Next → Navigate between cards
   - Counter updates as user scrolls

3. **Audio Capsules**
   - Tap play → Play audio
   - Tap ±10s → Skip forward/backward
   - Tap dots → Jump to specific capsule
   - Tap Visual toggle → Show/hide waveform

### Quiz Tab
1. **Before Quiz**
   - Read intro text
   - Tap "Start Quiz" → Begin questions

2. **During Quiz**
   - Tap option → Select answer
   - Tap "Next Question" → Move to next
   - Progress bar updates with each question

3. **After Quiz**
   - View score and badge
   - Review each question
   - Tap "Retake Quiz" → Start over
   - Tap "Back to Content" → Return to content tab

---

## 🚀 Performance Considerations

### Optimizations
- ✅ FlatList with `pagingEnabled` for smooth scrolling
- ✅ Animated values for scale/opacity
- ✅ useRef for animation instances
- ✅ Conditional rendering to reduce mount overhead
- ✅ ScrollEventThrottle for efficient scroll handling

### Potential Bottlenecks
- YouTube WebView load time
- Audio file download time
- Large flashcard list rendering
- Quiz review with many questions

---

## 📱 Responsive Design

### Breakpoints
- Mobile: Standard (used throughout)
- Tablet: Same layout, larger components
- Web: Same layout via React Native Web

### Dynamic Sizing
- Flashcard width: `width - 64` (accounting for padding)
- Section padding: 16px standard
- Font scales: Base 14px-20px range

---

## 🔐 Type Safety

All components are fully typed:
- ✅ React functional components with FC<Props>
- ✅ Interface definitions for all data structures
- ✅ StyleSheet.create for static typing
- ✅ Proper import/export statements

---

## 📚 CSS-like Patterns

### Shadow Effects
```typescript
ios: {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
}
android: {
  elevation: 3,
}
```

### Responsive Text
```typescript
sectionTitle: {
  fontSize: 20,
  fontWeight: '700',
  color: '#111827',
}
```

### State-based Styling
```typescript
optionButtonSelected: {
  backgroundColor: '#eff6ff',
  borderColor: '#2563eb',
}
```

---

## 🎓 Educational Value

### Content Sections Alignment
- **Video**: Visual learning for complex concepts
- **Flashcards**: Spaced repetition for memory
- **Audio**: Multi-sensory learning in native languages
- **Quiz**: Knowledge validation and assessment

### Biosecurity Topics
✓ Prevention strategies
✓ Quarantine procedures
✓ Sanitation protocols
✓ Visitor management
✓ Equipment care
✓ Health monitoring

