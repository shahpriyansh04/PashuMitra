# 📱 Education Module - Visual Guide & Screen Layouts

## 🖼️ Screen Layouts

### Main Layout Structure

```
┌─────────────────────────────────────┐
│  📚 Content  |  ✅ Quiz            │  ← Tab Navigation
├─────────────────────────────────────┤
│                                     │
│    Scrollable Content Area          │
│                                     │
│  [Section 1: Video Player]         │
│  [Section 2: Flashcards]           │
│  [Section 3: Audio Capsules]       │
│  [CTA: Start Quiz]                 │
│                                     │
├─────────────────────────────────────┤
```

---

## 📹 Content Tab - Detailed Layout

### Section 1: Content of the Day

```
┌──────────────────────────────┐
│ 📹 Content of the Day        │
│ Biosecurity Compliance       │
├──────────────────────────────┤
│                              │
│  ┌────────────────────────┐  │
│  │                        │  │
│  │   [YouTube Video]      │  │
│  │                        │  │
│  │  ◄  ║ Play ▶  ◄──────► │  │
│  │                        │  │
│  └────────────────────────┘  │
│                              │
│  Duration  │  Quality  │  Speed │
│   12:34    │  1080p    │  1x    │
│                              │
│  📹 Bio-security compliance  │
│  training video. Learn best  │
│  practices...                │
└──────────────────────────────┘
```

### Section 2: Flashcards

```
┌──────────────────────────────┐
│ 🎴 Flashcards         1/8    │
│ Biosecurity Knowledge Check  │
├──────────────────────────────┤
│                              │
│  ┌────────────────────────┐  │
│  │  ← Tap to flip ─ ↑ →   │  │
│  │                        │  │
│  │  Question             │  │
│  │                        │  │
│  │  What are the three   │  │
│  │  pillars of farm      │  │
│  │  biosecurity?         │  │
│  │                        │  │
│  │  🔄 Tap to flip       │  │
│  └────────────────────────┘  │
│                              │
│  [◄ Previous]  [Next ►]     │
└──────────────────────────────┘
```

### Section 3: Audio Capsules

```
┌──────────────────────────────┐
│ 🎙️ Audio Capsules     1/4    │
│ Learn in Hindi & English     │
├──────────────────────────────┤
│                              │
│  🎧 Basic Biosecurity...    │
│  Learn fundamentals of...   │
│                              │
│  🌊 ~~ ~~ ~~ ~~  ~~         │
│  (Waveform visualization)   │
│                              │
│  0:45 ── ━━━━━  ──── 8:00  │
│                              │
│  [─10s]  [▶ Play]  [+10s]   │
│  [🔊 Sound] [🌊 Visual]     │
│                              │
│  [◄ Previous] ● ○ ○ ○ [Next ►] │
└──────────────────────────────┘
```

### Bottom CTA

```
┌──────────────────────────────┐
│  Ready for the Quiz?         │
│  Test your knowledge on      │
│  biosecurity practices and   │
│  earn completion points!     │
│                              │
│  [→ Start Quiz Now ←]        │
└──────────────────────────────┘
```

---

## ✅ Quiz Tab - Detailed Layouts

### Initial Quiz Screen

```
┌──────────────────────────────┐
│      🏆 Quiz Ready!          │
├──────────────────────────────┤
│                              │
│  Biosecurity Practices Quiz  │
│                              │
│  Test your knowledge on      │
│  biosecurity practices for   │
│  livestock farming           │
│                              │
│    5                 ~10 min │
│  Questions           Duration│
│                              │
│  ✓ Validate knowledge        │
│  ✓ Identify improvements     │
│  ✓ Get recommendations       │
│  ✓ Earn certificate          │
│                              │
│  [→ Start Quiz ←]            │
└──────────────────────────────┘
```

### During Quiz

```
┌──────────────────────────────┐
│  Question 3 of 5             │
│  ███████░░░░░░░░░░░░░░ 60%   │
├──────────────────────────────┤
│                              │
│  What is the recommended     │
│  quarantine period for new   │
│  animals?                    │
│                              │
│  ○ 3-5 days                  │
│  ○ 7-10 days                 │
│  ● 14-21 days       ✓ Selected│
│  ○ 30 days                   │
│                              │
│  [→ Next Question ←]         │
│                              │
└──────────────────────────────┘
```

### Quiz Results

```
┌──────────────────────────────┐
│  Quiz Completed!             │
├──────────────────────────────┤
│                              │
│        80%                   │
│      ╭─────╮                 │
│      │  80 │%                │
│      ╰─────╯                 │
│      4 / 5 Correct           │
│                              │
│  🏆                          │
│  Excellent Performance!      │
│                              │
│  Q1: ✓ Correct               │
│  Q2: ✓ Correct               │
│  Q3: ✗ Incorrect             │
│       Correct: 14-21 days    │
│  Q4: ✓ Correct               │
│  Q5: ✓ Correct               │
│                              │
│  [Retake]  [Back to Content] │
└──────────────────────────────┘
```

---

## 🎨 Component Visual Hierarchy

### YouTubeMiniplayer

```
┌─ Player Container ────────────────────┐
│  ┌─ Title Bar ──────────────────────┐ │
│  │ 📹 Bio-security Compliance       │ │
│  └──────────────────────────────────┘ │
│  ┌─ Video Area ─────────────────────┐ │
│  │                                  │ │
│  │    [Embedded YouTube Player]     │ │
│  │                                  │ │
│  └──────────────────────────────────┘ │
│  ┌─ Overlay Controls ───────────────┐ │
│  │              [▶]                 │ │
│  │  [🔊] [1x] [⟳] [⛶]             │ │
│  └──────────────────────────────────┘ │
├─────────────────────────────────────────┤
│ Info: Duration | Quality | Speed       │
└─ Player Container ────────────────────┘
```

### FlashCard

```
┌─ Front (Question) ──────────────────┐
│                                    │
│           QUESTION                │
│                                    │
│  What are the three              │
│  pillars of biosecurity?         │
│                                    │
│          🔄 Tap to flip           │
│                                    │
└─ Front (Blue border) ──────────────┘

        [Flip Animation]

┌─ Back (Answer) ─────────────────────┐
│                                    │
│            ANSWER                 │
│                                    │
│  Isolation (separating            │
│  farms), Sanitation               │
│  (cleaning & disinfection),       │
│  and Documentation                │
│                                    │
│       🔄 Tap to flip back         │
│                                    │
└─ Back (Green border) ──────────────┘
```

### AudioCapsule

```
┌─ Header ───────────────────────────┐
│ 🎧  Basic Biosecurity Overview     │
│     🎙️ Hindi                       │
│ Learn fundamentals of biosecurity  │
└────────────────────────────────────┘
┌─ Visualizer ───────────────────────┐
│ ▁ ▂ ▃ ▄ ▅ ▆ ▇ █ ▇ ▆ ▅ ▄            │
│ ▂ ▃ ▄ ▅ ▆ ▇ █ ▇ ▆ ▅ ▄ ▃            │
│ ▃ ▄ ▅ ▆ ▇ █ ▇ ▆ ▅ ▄ ▃ ▂            │
└────────────────────────────────────┘
┌─ Progress ─────────────────────────┐
│ 0:45 ━━━━━━━ ◯ ────────── 8:00    │
└────────────────────────────────────┘
┌─ Controls ─────────────────────────┐
│    [-10s]  [◯◯▶]  [+10s]          │
│ [🔊 Sound]  [🌊 Visual]            │
└────────────────────────────────────┘
```

---

## 🎨 Color Swatches

### Primary Color Set
```
Text/Headings:    #111827 (Dark Gray)
Primary Action:   #2563eb (Blue)
Secondary Text:   #6b7280 (Medium Gray)
Success/Correct:  #10b981 (Green)
Warning/Alert:    #f59e0b (Amber)
Error/Incorrect:  #ef4444 (Red)

Light Backgrounds:
Card Background:  #ffffff (White)
Section BG:       #f3f4f6 (Light Gray)
Input Background: #f9fafb (Very Light)
Blue Tinted:      #eff6ff (Light Blue)
Green Tinted:     #f0fdf4 (Light Green)
Amber Tinted:     #fef3c7 (Light Amber)
```

---

## 🧩 Component Sizes

### Typical Dimensions

```
YouTube Player:
  Width: screen - 32px (16px padding each side)
  Height: 220px
  Border radius: 12px

Flashcard:
  Width: screen - 64px (48px padding each side)
  Height: 280px
  Border radius: 16px

Audio Player:
  Width: screen - 32px
  Height: auto (expands with content)
  Border radius: 16px

Tab Bar:
  Height: 52px (with padding)

Buttons:
  Height: 44px (large), 36px (medium), 32px (small)
  Border radius: 8px

Progress Bar:
  Height: 8px
  Border radius: 4px

Card:
  Padding: 16px
  Border radius: 12px
  Shadow: 0 2px 4px rgba(0,0,0,0.1)
```

---

## 🎬 Animation Examples

### Play Button Animation
```
[Scale 1.0]
   ↓ (50ms)
[Scale 0.95]
   ↓ (50ms)
[Scale 1.0]
```

### Flashcard Flip
```
Front: 0°   → 90°   → 180° ← Back: 180°
       ↓     ↓      ↓
      fade  hidden  visible
```

### Tab Switch
```
Opacity 1.0 → 0.9 → 0.8 ... → 0.5
Duration: 300ms
```

---

## 📊 Layout Breakpoints

### Mobile (< 600px)
- Full width with padding
- Standard font sizes
- Single column layout

### Tablet (600-1000px)
- Slightly larger padding
- Increased font sizes
- More spacing

### Web (> 1000px)
- Max width constraint
- Centered layout
- Same as mobile responsively

---

## ✨ Visual Effects

### Shadows (Card Depth)
```
Small:   elevation: 1-2, opacity: 0.1
Medium:  elevation: 3-5, opacity: 0.15
Large:   elevation: 8-12, opacity: 0.2
```

### Borders
```
Input border:    2px #d1d5db
Active border:   2px #2563eb
Error border:    2px #ef4444
Success border:  2px #10b981
```

### Corner Radius
```
Small:   4px (small elements)
Medium:  8px (buttons, inputs)
Large:   12px (cards)
Extra:   16px (large cards)
```

---

## 🎯 Focus States

### When User Interacts
```
Button:
  Normal:  bg-blue-600
  Press:   bg-blue-700 (opacity 0.7)
  Disabled: bg-gray-300

Option:
  Unselected: border #e5e7eb
  Selected:   border #2563eb bg #eff6ff

Touchable:
  Active opacity: 0.7
  Feedback: Spring animation
```

---

## 📱 Responsive Behavior

### Content Reflow
```
Mobile (360px):
- Player: 328px
- Flashcard: 296px
- Padding: 16px

Tablet (768px):
- Player: 736px
- Flashcard: 704px
- Padding: 16px

Web (1200px):
- Player: 1168px
- Flashcard: 1136px
- Padding: 16px
- Max-width: 1200px
```

---

## 🎓 Icon Usage

```
📹 Videos/Content
🎴 Flashcards
🎙️ Audio/Sound
✅ Quiz/Check
🏆 Achievement/Badge
👍 Good/Positive
📚 Learning/Study
💡 Tips/Ideas
🔊 Sound/Volume
🌊 Waves/Visual
⟳ Rotate/Refresh
► Play
⏸ Pause
```

---

## 🌈 Theme Customization Examples

### Dark Mode (Future)
```typescript
const darkTheme = {
  background: '#1a1a1a',
  card: '#2d2d2d',
  text: '#ffffff',
  primary: '#3b82f6',
};
```

### High Contrast
```typescript
const highContrast = {
  primary: '#000000',
  secondary: '#ffffff',
  text: '#000000',
};
```

### Warm Theme
```typescript
const warmTheme = {
  primary: '#d97706',
  secondary: '#f59e0b',
  accent: '#fbbf24',
};
```

---

## 📐 Spacing Scale

```
2px   - Minimal gap
4px   - Tight spacing
8px   - Small gap
12px  - Medium-small
16px  - Standard (used most)
20px  - Medium-large
24px  - Large gap
32px  - Extra large
```

---

This visual guide helps understand the layout, design, and user interface of the complete education module!

