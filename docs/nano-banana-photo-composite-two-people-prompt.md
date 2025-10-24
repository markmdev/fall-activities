# Nano Banana Photo Composite Prompt (Two People)

## The Prompt

```
Place both people from the reference photos naturally into the background scene,
positioned as if they're together enjoying the activity. Preserve each person's
exact face, hairstyle, and physical features. Change only their clothing to fit
the activity and setting. Both should have natural, candid poses and authentic
expressions that show them interacting with each other or the scene. Match the
lighting, shadows, and perspective perfectly for both people. The result should
look like an authentic smartphone photo taken in the moment—photorealistic and
Instagram-ready.
```

---

## Input Requirements

**Person 1 Reference Photos (4 images):**
- Multiple angles and expressions for the first person

**Person 2 Reference Photos (4 images):**
- Multiple angles and expressions for the second person

**Background Image (1 image):**
- The scene/environment where both people will be placed
- Should have clear lighting and spatial context

**Total: 9 images** (4 + 4 + 1)

---

## Usage in Code

```typescript
// Example: Generate image with two people
const prompt = `Place both people from the reference photos naturally into the background scene...`

const result = await nanoBanana.generate({
  prompt: prompt,
  images: [
    person1Photo1,
    person1Photo2,
    person1Photo3,
    person1Photo4,
    person2Photo1,
    person2Photo2,
    person2Photo3,
    person2Photo4,
    backgroundScene
  ]
})
```

---

## Key Differences from Single Person Version

- References "both people" instead of "the person"
- Adds "positioned as if they're together enjoying the activity"
- Mentions "interacting with each other or the scene"
- Requires 9 total images instead of 5

---

## Expected Output

An ultra-realistic photo showing:
- Both people naturally placed together in the background scene
- Each person's authentic facial features preserved
- Appropriate clothing for both for the activity/setting
- Natural interaction or positioning between the two people
- Perfect lighting and perspective match for both
- Instagram-ready quality
- No visible AI generation artifacts
