# Education Module - Quick Start & Customization Guide

## 🚀 Quick Start

### 1. Running the App
```bash
# Start the Expo dev server
npm run dev

# Navigate to the Education tab in the app
# You'll see: Content | Quiz tabs
```

### 2. Testing Content Section
```
1. Open "Content" tab (default)
2. Watch YouTube video with player controls
3. Scroll to Flashcards section
4. Tap any flashcard to flip and see answer
5. Navigate with Previous/Next buttons
6. Scroll to Audio Capsules
7. Play audio with various controls
8. Navigate between capsules with dots
```

### 3. Testing Quiz Section
```
1. Tap "Quiz" tab or "Start Quiz Now" button
2. Read quiz introduction
3. Tap "Start Quiz"
4. Select one answer per question
5. Tap "Next Question" to proceed
6. After last question, tap "Submit Quiz"
7. View results with performance badge
8. Review all questions with feedback
```

---

## 🎨 Customization Guide

### 1. Change Video Content

**File**: `app/(tabs)/education.tsx`

**Current**:
```tsx
<YouTubeMiniplayer
  videoId="dQw4w9WgXcQ"
  title="Bio-security Compliance Training"
/>
```

**Customize**:
```tsx
// Replace with your YouTube video ID
<YouTubeMiniplayer
  videoId="YOUR_VIDEO_ID_HERE"
  title="Your Custom Title"
/>
```

**Find YouTube Video ID**:
- Open video on YouTube
- Video URL: `https://www.youtube.com/watch?v=olBJ5F9nqR0`
- ID is after `v=` → `olBJ5F9nqR0`

---

### 2. Add/Edit Flashcards

**File**: `data/mockData.ts`

**Current**:
```typescript
export const mockBiosecurityFlashCards: BiosecurityFlashCard[] = [
  {
    id: '1',
    question: 'What are the three pillars of farm biosecurity?',
    answer: 'Isolation (separating farms), Sanitation (cleaning & disinfection), and Documentation (record keeping)',
  },
  // ... more cards
];
```

**To Add New Card**:
```typescript
{
  id: '9',
  question: 'Your new question here?',
  answer: 'Your detailed answer here.',
},
```

**To Edit Existing Card**:
```typescript
// Find the card by id and modify question/answer
{
  id: '1',
  question: 'Updated question?',  // ← Change this
  answer: 'Updated answer.',       // ← Or this
},
```

---

### 3. Add/Edit Audio Capsules

**File**: `data/mockData.ts`

**Current**:
```typescript
export const mockAudioCapsules: AudioCapsule[] = [
  {
    id: '1',
    title: 'Basic Biosecurity Overview',
    description: 'Learn the fundamentals of biosecurity and why it\'s crucial for farm health.',
    duration: 480,  // 8 minutes
    language: 'hindi',
    audioUrl: 'https://example.com/audio/biosecurity-basics-hindi.mp3',
  },
];
```

**To Add New Capsule**:
```typescript
{
  id: '5',
  title: 'Your Topic',
  description: 'Your description',
  duration: 300,  // in seconds (300 = 5 min)
  language: 'english',  // or 'hindi'
  audioUrl: 'https://your-server.com/audio/file.mp3',
},
```

**Duration Reference**:
- 60 seconds = 1 minute
- 300 seconds = 5 minutes
- 480 seconds = 8 minutes
- 540 seconds = 9 minutes

---

### 4. Modify Quiz Questions

**File**: `data/mockData.ts`

**Current**:
```typescript
{
  id: '1',
  question: 'What is the primary purpose of biosecurity in livestock farming?',
  options: [
    'To increase profits',
    'To prevent disease introduction and spread',
    'To reduce feed costs',
    'To improve animal appearance',
  ],
  correctAnswer: 1,  // Index of correct option (0-based)
},
```

**To Edit Question**:
```typescript
// Change the question text
question: 'Your new question?',

// Edit options (must have 4)
options: [
  'Option A',
  'Option B',
  'Option C',
  'Option D',
],

// Set correct answer (0 = first, 1 = second, etc.)
correctAnswer: 2,
```

**To Add New Question**:
```typescript
{
  id: '6',
  question: 'New question?',
  options: [
    'Answer 1',
    'Answer 2',
    'Answer 3',
    'Answer 4',
  ],
  correctAnswer: 0,
},
```

---

### 5. Customize Colors & Styling

**File**: `app/(tabs)/education.tsx`

**Primary Color (Blue)**:
```typescript
// Find in styles
color: '#2563eb',  // ← Primary blue

// Change to:
color: '#059669',  // Green
color: '#dc2626',  // Red
color: '#7c3aed',  // Purple
```

**Success Color (Green)**:
```typescript
color: '#10b981',  // ← Success green

// Change to:
color: '#3b82f6',  // Light blue
```

**Background Colors**:
```typescript
backgroundColor: '#f3f4f6',  // Light gray background
backgroundColor: '#ffffff',  // White cards
backgroundColor: '#eff6ff',  // Blue-tinted background
```

**Common Color Palette**:
```
Primary:     #2563eb (Blue)
Success:     #10b981 (Green)
Warning:     #f59e0b (Amber)
Danger:      #ef4444 (Red)
Light:       #f3f4f6 (Gray)
Dark:        #111827 (Dark Gray)
```

---

### 6. Customize Animations

**File**: `components/*.tsx`

**Play Button Animation**:
```typescript
// In YouTubeMiniplayer.tsx or AudioCapsule.tsx
Animated.sequence([
  Animated.timing(scaleAnim, {
    toValue: 0.95,
    duration: 100,  // ← Change this (ms)
    useNativeDriver: true,
  }),
  Animated.timing(scaleAnim, {
    toValue: 1,
    duration: 100,  // ← Change this (ms)
    useNativeDriver: true,
  }),
]).start();
```

**Flashcard Flip Animation**:
```typescript
// In FlashCard.tsx
Animated.timing(flipAnimation, {
  toValue: isFlipped ? 0 : 1,
  duration: 500,  // ← Change this (ms) - increase for slower
  useNativeDriver: true,
}).start();
```

**Tab Switch Animation**:
```typescript
// In education.tsx
Animated.timing(modeChangeAnim, {
  toValue: newMode === 'content' ? 0 : 1,
  duration: 300,  // ← Change this (ms)
  useNativeDriver: true,
}).start();
```

---

### 7. Change Font Sizes

**File**: `app/(tabs)/education.tsx`

**Section Title**:
```typescript
sectionTitle: {
  fontSize: 20,  // ← Change this
  fontWeight: '700',
  color: '#111827',
}
```

**Options**:
- Small: 12-14px
- Medium: 15-16px
- Large: 18-20px
- Extra Large: 24-28px

---

### 8. Add New Sections to Content

**File**: `app/(tabs)/education.tsx`

**Inside `renderContent()` function**:
```tsx
const renderContent = () => {
  return (
    <ScrollView>
      {renderContentOfTheDay()}
      {renderFlashCards()}
      {renderAudioCapsules()}
      
      {/* Add new section here */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📖 New Section</Text>
        {/* Your content */}
      </View>
      
      {renderReadyCard()}
    </ScrollView>
  );
};
```

---

### 9. Connect Real Audio Files

**File**: `data/mockData.ts`

**Current (Mock)**:
```typescript
audioUrl: 'https://example.com/audio/biosecurity-basics-hindi.mp3',
```

**Connect Real URL**:
```typescript
// Option 1: Hosted on CDN
audioUrl: 'https://your-cdn.com/audio/biosecurity-hindi.mp3',

// Option 2: Direct file link
audioUrl: 'https://storage.googleapis.com/audio/biosecurity.mp3',

// Option 3: Your server
audioUrl: 'https://api.yourfarm.com/audio/123',
```

**Test Audio URL**:
1. Open URL in browser
2. Should start downloading audio file
3. If not, URL is invalid

---

### 10. Performance Optimization

### Reduce Quiz Questions (for testing)
```typescript
// In mockData.ts - remove questions from array
export const mockQuiz: Quiz = {
  id: '1',
  moduleId: '4',
  title: 'Biosecurity Practices Quiz',
  questions: [
    // Keep only first 3 for quick testing
    question1,
    question2,
    question3,
  ],
};
```

### Optimize Images
- Use compressed images for faster loading
- Ideal size: <500KB for full-screen images
- Format: JPG for photos, PNG for graphics

### Lazy Load Audio
```typescript
// Audio loads when user taps play, not on mount
// This is already implemented in AudioCapsule
```

---

## 🔍 Testing Checklist

- [ ] Video player loads and plays
- [ ] Flashcards flip with animation
- [ ] Audio player shows progress correctly
- [ ] Quiz calculates score accurately
- [ ] Results display correctly
- [ ] All buttons have proper touch feedback
- [ ] Navigation works smoothly
- [ ] Text is readable on different devices
- [ ] Colors display correctly
- [ ] Animations are smooth

---

## 🐛 Common Issues & Solutions

### Issue: YouTube Video Won't Load
```
Solution:
1. Check video ID is correct
2. Ensure video is not age-restricted
3. Check internet connection
4. Try in WebView debugger
```

### Issue: Flashcard Won't Flip
```
Solution:
1. Ensure `useNativeDriver: true` is set
2. Check animation duration is reasonable (500ms)
3. Verify touchable opacity is enabled
```

### Issue: Audio Won't Play
```
Solution:
1. Verify audio URL is accessible
2. Check file format is .mp3
3. Ensure audio file size < 50MB
4. Test URL in browser first
```

### Issue: Quiz Progress Bar Not Updating
```
Solution:
1. Check currentQuestion state updates
2. Verify questions array has items
3. Ensure progress calculation: (current+1)/total
```

---

## 📊 Analytics Integration (Future)

```typescript
// Example: Track quiz completion
const trackQuizCompletion = (score: number, total: number) => {
  analytics.logEvent('quiz_completed', {
    score,
    total,
    percentage: (score / total) * 100,
    module: 'biosecurity',
  });
};

// Example: Track video engagement
const trackVideoEngagement = (videoId: string, duration: number) => {
  analytics.logEvent('video_watched', {
    videoId,
    duration,
    timestamp: new Date(),
  });
};
```

---

## 🌍 i18n Integration (Future)

Currently supports:
- English
- Hindi

To add more languages in audio capsules:
```typescript
language: 'hindi' | 'english' | 'marathi' | 'tamil' | 'telugu';
```

---

## 📱 Export/Share Quiz Results

**Future Enhancement**:
```typescript
const shareResults = (score: number, total: number) => {
  const message = `I scored ${score}/${total} on the Biosecurity Quiz! 🎓`;
  Share.share({
    message,
    title: 'Biosecurity Quiz Results',
  });
};
```

---

## 🔗 Resources

- [React Native Documentation](https://reactnative.dev/)
- [Expo Documentation](https://docs.expo.dev/)
- [Lucide Icons](https://lucide.dev/)
- [YouTube Data API](https://developers.google.com/youtube/v3)

---

## 💡 Tips & Tricks

**Tip 1**: Use emojis for visual clarity
```tsx
<Text>📚 Learning Module</Text>
<Text>🎓 Quiz Time</Text>
```

**Tip 2**: Add loading states for async content
```tsx
{isLoading ? <ActivityIndicator /> : <Content />}
```

**Tip 3**: Test on both iOS and Android
```bash
npm run dev  # Opens menu to select platform
```

**Tip 4**: Use console.log for debugging
```tsx
console.log('Current question:', currentQuestion);
console.log('Selected answers:', selectedAnswers);
```

---

## 📞 Support & Contribution

For issues or suggestions:
1. Check this guide first
2. Review EDUCATION_MODULE_GUIDE.md
3. Check EDUCATION_ARCHITECTURE.md
4. Create detailed bug report with steps to reproduce

