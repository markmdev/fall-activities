# Pre-Generated Scene Images

This folder contains pre-generated scene images used for the two-stage AI generation workflow.

## How It Works

Instead of calling Imagen 4 API (which is expensive), the app randomly selects a scene image from this folder and uses it as the base for compositing users with Nano Banana.

## Instructions

1. **Add your pre-generated scene images here** (PNG, JPG, or JPEG format)
2. **Any filenames work** - The system will randomly select one
3. **Recommended**: Use fall-themed scenes with negative space where people could naturally be positioned

## Example Filenames

- `scene-1.png`
- `fall-scene-tokyo.jpg`
- `autumn-park.png`
- `pumpkin-patch.jpg`

## Tips for Best Results

- Images should be **1024x1024 pixels** (1:1 aspect ratio)
- Scenes should have **depth** (foreground, middle ground, background)
- Include **negative space** where users can be composited
- **Mid-2000s disposable camera aesthetic** works best
- **Fall/autumn themes** match the app's concept

## Testing

After adding images:
1. Restart the dev server (`npm run dev`)
2. Generate an image using the "Photorealistic" method
3. The system will randomly pick one of your scenes
