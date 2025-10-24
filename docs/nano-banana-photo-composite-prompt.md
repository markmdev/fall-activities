# Nano Banana Photo Composite Prompt

## The Prompt

```
Place the person from the reference photos naturally into the background scene.
Preserve their exact face, hairstyle, and physical features. Change only their
clothing to fit the activity and setting. They should have a natural, candid
pose and authentic expression matching the scene's mood. Match the lighting,
shadows, and perspective perfectly. The result should look like an authentic
smartphone photo taken in the moment—photorealistic and Instagram-ready.
```

---

## Input Requirements

**Person Reference Photos (4 images):**
- Multiple angles and expressions to help the model understand facial features
- Clear, well-lit photos showing the person's style and appearance

**Background Image (1 image):**
- The scene/environment where the person will be placed
- Should have clear lighting and spatial context

---

## Why This Prompt Works

Based on [Nano Banana's prompting best practices](./nano-banana-prompting.md):

### 1. Narrative Description
Uses descriptive paragraphs instead of keyword lists, leveraging Gemini 2.5 Flash's deep language understanding.

### 2. Hyper-Specific Details
Explicitly mentions:
- Facial features (skin texture, eye color, nose structure, lip definition)
- Hair characteristics (style, color, texture)
- Clothing style preferences
- Body language and expression

### 3. Photography Language
References technical aspects:
- Lighting conditions (direction, color temperature, intensity)
- Depth of field effects
- Perspective alignment
- Motion blur
- Camera quality (smartphone camera aesthetics)

### 4. Context & Intent
Clarifies the goal: Instagram-worthy, engagement-driving photo that looks authentically captured.

### 5. Preservation Focus
Emphasizes keeping the person's features "completely unchanged" while adapting clothes and context—critical for maintaining identity.

### 6. Natural Integration
Describes how elements should blend:
- Lighting match
- Candid posing
- Authentic expression
- Scale and perspective alignment

### 7. Semantic Positive Framing
Instead of saying "no AI artifacts," describes what it should look like ("indistinguishable from authentic photography").

---

## Usage in Code

```typescript
// Example: Generate image with Nano Banana
const prompt = `Create a professional, photorealistic image by placing the person from the four reference photos naturally into the provided background scene...`

const result = await nanoBanana.generate({
  prompt: prompt,
  images: [
    personPhoto1,
    personPhoto2,
    personPhoto3,
    personPhoto4,
    backgroundScene
  ]
})
```

---

## Expected Output

An ultra-realistic photo showing:
- The person naturally placed in the background scene
- Appropriate clothing for the activity/setting
- Perfect lighting and perspective match
- Authentic facial features and expressions
- Instagram-ready quality
- No visible AI generation artifacts
