# Generate images using Imagen  |  Gemini API  |  Google AI for Developers

Imagen is Google's high-fidelity image generation model, capable of generating realistic and high quality images from text prompts. All generated images include a SynthID watermark. To learn more about the available Imagen model variants, see the Model versions section.

Generate images using the Imagen models
---------------------------------------

This example demonstrates generating images with an Imagen model:


### JavaScript

```
import { GoogleGenAI } from "@google/genai";
import * as fs from "node:fs";

async function main() {

  const ai = new GoogleGenAI({});

  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: 'Robot holding a red skateboard',
    config: {
      numberOfImages: 4,
    },
  });

  let idx = 1;
  for (const generatedImage of response.generatedImages) {
    let imgBytes = generatedImage.image.imageBytes;
    const buffer = Buffer.from(imgBytes, "base64");
    fs.writeFileSync(`imagen-${idx}.png`, buffer);
    idx++;
  }
}

main();

```

!AI-generated image of a robot holding a red skateboard

AI-generated image of a robot holding a red skateboard

### Imagen configuration

Imagen supports English only prompts at this time and the following parameters:

*   `numberOfImages`: The number of images to generate, from 1 to 4 (inclusive). The default is 4.
*   `imageSize`: The size of the generated image. This is only supported for the Standard and Ultra models. The supported values are `1K` and `2K`. Default is `1K`.
*   `aspectRatio`: Changes the aspect ratio of the generated image. Supported values are `"1:1"`, `"3:4"`, `"4:3"`, `"9:16"`, and `"16:9"`. The default is `"1:1"`.
*   `personGeneration`: Allow the model to generate images of people. The following values are supported:
    
    *   `"dont_allow"`: Block generation of images of people.
    *   `"allow_adult"`: Generate images of adults, but not children. This is the default.
    *   `"allow_all"`: Generate images that include adults and children.

Imagen prompt guide
-------------------

This section of the Imagen guide shows you how modifying a text-to-image prompt can produce different results, along with examples of images you can create.

### Prompt writing basics

A good prompt is descriptive and clear, and makes use of meaningful keywords and modifiers. Start by thinking of your **subject**, **context**, and **style**.

!Prompt with subject, context, and style emphasized

Image text: A _sketch_ (**style**) of a _modern apartment building_ (**subject**) surrounded by _skyscrapers_ (**context and background**).

1.  **Subject**: The first thing to think about with any prompt is the _subject_: the object, person, animal, or scenery you want an image of.
    
2.  **Context and background:** Just as important is the _background or context_ in which the subject will be placed. Try placing your subject in a variety of backgrounds. For example, a studio with a white background, outdoors, or indoor environments.
    
3.  **Style:** Finally, add the style of image you want. _Styles_ can be general (painting, photograph, sketches) or very specific (pastel painting, charcoal drawing, isometric 3D). You can also combine styles.
    

After you write a first version of your prompt, refine your prompt by adding more details until you get to the image that you want. Iteration is important. Start by establishing your core idea, and then refine and expand upon that core idea until the generated image is close to your vision.

Imagen models can transform your ideas into detailed images, whether your prompts are short or long and detailed. Refine your vision through iterative prompting, adding details until you achieve the perfect result.



Additional advice for Imagen prompt writing:

*   **Use descriptive language**: Employ detailed adjectives and adverbs to paint a clear picture for Imagen.
*   **Provide context**: If necessary, include background information to aid the AI's understanding.
*   **Reference specific artists or styles**: If you have a particular aesthetic in mind, referencing specific artists or art movements can be helpful.
*   **Use prompt engineering tools**: Consider exploring prompt engineering tools or resources to help you refine your prompts and achieve optimal results.
*   **Enhancing the facial details in your personal and group images**: Specify facial details as a focus of the photo (for example, use the word "portrait" in the prompt).

### Generate text in images

Imagen models can add text into images, opening up more creative image generation possibilities. Use the following guidance to get the most out of this feature:

*   **Iterate with confidence**: You might have to regenerate images until you achieve the look you want. Imagen's text integration is still evolving, and sometimes multiple attempts yield the best results.
*   **Keep it short**: Limit text to 25 characters or less for optimal generation.
*   **Multiple phrases**: Experiment with two or three distinct phrases to provide additional information. Avoid exceeding three phrases for cleaner compositions.
    
    !Imagen 3 generate text example
    
    Prompt: A poster with the text "Summerland" in bold font as a title, underneath this text is the slogan "Summer never felt so good"
    
*   **Guide Placement**: While Imagen can attempt to position text as directed, expect occasional variations. This feature is continually improving.
    
*   **Inspire font style**: Specify a general font style to subtly influence Imagen's choices. Don't rely on precise font replication, but expect creative interpretations.
    
*   **Font size**: Specify a font size or a general indication of size (for example, _small_, _medium_, _large_) to influence the font size generation.
    

### Prompt parameterization

To better control output results, you might find it helpful to parameterize the inputs into Imagen. For example, suppose you want your customers to be able to generate logos for their business, and you want to make sure logos are always generated on a solid color background. You also want to limit the options that the client can select from a menu.

In this example, you can create a parameterized prompt similar to the following:

```
A {logo_style} logo for a {company_area} company on a solid color background. Include the text {company_name}.
```


In your custom user interface, the customer can input the parameters using a menu, and their chosen value populates the prompt Imagen receives.

For example:

1.  Prompt: `A minimalist logo for a health care company on a solid color background. Include the text Journey.`
    
    !Imagen 3 prompt parameterization example 1
    
2.  Prompt: `A modern logo for a software company on a solid color background. Include the text Silo.`
    
    !Imagen 3 prompt parameterization example 2
    
3.  Prompt: `A traditional logo for a baking company on a solid color background. Include the text Seed.`
    
    !Imagen 3 prompt parameterization example 3
    

### Advanced prompt writing techniques

Use the following examples to create more specific prompts based on attributes like photography descriptors, shapes and materials, historical art movements, and image quality modifiers.

#### Photography

*   Prompt includes: _"A photo of..."_

To use this style, start with using keywords that clearly tell Imagen that you're looking for a photograph. Start your prompts with _"A photo of. . ."_. For example:

Image source: Each image was generated using its corresponding text prompt with the Imagen 3 model.

##### Photography modifiers

In the following examples, you can see several photography-specific modifiers and parameters. You can combine multiple modifiers for more precise control.

1.  **Camera Proximity** - _Close up, taken from far away_
    
2.  **Camera Position** - _aerial, from below_
    
3.  **Lighting** - _natural, dramatic, warm, cold_
    
4.  **Camera Settings** _\- motion blur, soft focus, bokeh, portrait_
    
5.  **Lens types** - _35mm, 50mm, fisheye, wide angle, macro_
    
6.  **Film types** - _black and white, polaroid_
    

Image source: Each image was generated using its corresponding text prompt with the Imagen 3 model.

### Illustration and art

*   Prompt includes: _"A painting of..."_, _"A sketch of..."_

Art styles vary from monochrome styles like pencil sketches, to hyper-realistic digital art. For example, the following images use the same prompt with different styles:

_"An \[art style or creation technique\] of an angular sporty electric sedan with skyscrapers in the background"_

Image source: Each image was generated using its corresponding text prompt with the Imagen 2 model.

##### Shapes and materials

*   Prompt includes: _"...made of..."_, _"...in the shape of..."_

One of the strengths of this technology is that you can create imagery that is otherwise difficult or impossible. For example, you can recreate your company logo in different materials and textures.

Image source: Each image was generated using its corresponding text prompt with the Imagen 3 model.

#### Historical art references

*   Prompt includes: _"...in the style of..."_

Certain styles have become iconic over the years. The following are some ideas of historical painting or art styles that you can try.

_"generate an image in the style of \[art period or movement\] : a wind farm"_

Image source: Each image was generated using its corresponding text prompt with the Imagen 3 model.

#### Image quality modifiers

Certain keywords can let the model know that you're looking for a high-quality asset. Examples of quality modifiers include the following:

*   **General Modifiers** - _high-quality, beautiful, stylized_
*   **Photos** - _4K, HDR, Studio Photo_
*   **Art, Illustration** - _by a professional, detailed_

The following are a few examples of prompts without quality modifiers and the same prompt with quality modifiers.

Image source: Each image was generated using its corresponding text prompt with the Imagen 3 model.

#### Aspect ratios

Imagen image generation lets you set five distinct image aspect ratios.

1.  **Square** (1:1, default) - A standard square photo. Common uses for this aspect ratio include social media posts.
2.  **Fullscreen** (4:3) - This aspect ratio is commonly used in media or film. It is also the dimensions of most old (non-widescreen) TVs and medium format cameras. It captures more of the scene horizontally (compared to 1:1), making it a preferred aspect ratio for photography.
    
3.  **Portrait full screen** (3:4) - This is the fullscreen aspect ratio rotated 90 degrees. This lets to capture more of the scene vertically compared to the 1:1 aspect ratio.
    
4.  **Widescreen** (16:9) - This ratio has replaced 4:3 and is now the most common aspect ratio for TVs, monitors, and mobile phone screens (landscape). Use this aspect ratio when you want to capture more of the background (for example, scenic landscapes).
    
    !aspect ratio example
    
    Prompt: a man wearing all white clothing sitting on the beach, close up, golden hour lighting (16:9 aspect ratio)
    
5.  **Portrait** (9:16) - This ratio is widescreen but rotated. This a relatively new aspect ratio that has been popularized by short form video apps (for example, YouTube shorts). Use this for tall objects with strong vertical orientations such as buildings, trees, waterfalls, or other similar objects.
    
    !aspect ratio example
    
    Prompt: a digital render of a massive skyscraper, modern, grand, epic with a beautiful sunset in the background (9:16 aspect ratio)
    

#### Photorealistic images

Different versions of the image generation model might offer a mix of artistic and photorealistic output. Use the following wording in prompts to generate more photorealistic output, based on the subject you want to generate.



* Use case: People (portraits)
  * Lens type: Prime, zoom
  * Focal lengths: 24-35mm
  * Additional details: black and white film, Film noir, Depth of field, duotone (mention two colors)
* Use case: Food, insects, plants (objects, still life)
  * Lens type: Macro
  * Focal lengths: 60-105mm
  * Additional details: High detail, precise focusing, controlled lighting
* Use case: Sports, wildlife (motion)
  * Lens type: Telephoto zoom
  * Focal lengths: 100-400mm
  * Additional details: Fast shutter speed, Action or movement tracking
* Use case: Astronomical, landscape (wide-angle)
  * Lens type: Wide-angle
  * Focal lengths: 10-24mm
  * Additional details: Long exposure times, sharp focus, long exposure, smooth water or clouds


##### Portraits



* Use case: People (portraits)
  * Lens type: Prime, zoom
  * Focal lengths: 24-35mm
  * Additional details: black and white film, Film noir, Depth of field, duotone (mention two colors)


Using several keywords from the table, Imagen can generate the following portraits:

Prompt: _A woman, 35mm portrait, blue and grey duotones_  
Model: `imagen-3.0-generate-002`

Prompt: _A woman, 35mm portrait, film noir_  
Model: `imagen-3.0-generate-002`

##### Objects



* Use case: Food, insects, plants (objects, still life)
  * Lens type: Macro
  * Focal lengths: 60-105mm
  * Additional details: High detail, precise focusing, controlled lighting


Using several keywords from the table, Imagen can generate the following object images:

Prompt: _leaf of a prayer plant, macro lens, 60mm_  
Model: `imagen-3.0-generate-002`

Prompt: _a plate of pasta, 100mm Macro lens_  
Model: `imagen-3.0-generate-002`

##### Motion



* Use case: Sports, wildlife (motion)
  * Lens type: Telephoto zoom
  * Focal lengths: 100-400mm
  * Additional details: Fast shutter speed, Action or movement tracking


Using several keywords from the table, Imagen can generate the following motion images:

Prompt: _a winning touchdown, fast shutter speed, movement tracking_  
Model: `imagen-3.0-generate-002`

Prompt: _A deer running in the forest, fast shutter speed, movement tracking_  
Model: `imagen-3.0-generate-002`

##### Wide-angle



* Use case: Astronomical, landscape (wide-angle)
  * Lens type: Wide-angle
  * Focal lengths: 10-24mm
  * Additional details: Long exposure times, sharp focus, long exposure, smooth water or clouds


Using several keywords from the table, Imagen can generate the following wide-angle images:

Prompt: _an expansive mountain range, landscape wide angle 10mm_  
Model: `imagen-3.0-generate-002`

Prompt: _a photo of the moon, astro photography, wide angle 10mm_  
Model: `imagen-3.0-generate-002`

Model versions
--------------

### Imagen 4



* Property: Model code
  * Description:                   Gemini API          imagen-4.0-generate-001          imagen-4.0-ultra-generate-001          imagen-4.0-fast-generate-001              
* Property: Supported data types
  * Description:                   Input          Text                          Output          Images              
* Property: Token limits[*]
  * Description:                   Input token limit          480 tokens (text)                          Output images          1 to 4 (Ultra/Standard/Fast)              
* Property: Latest update
  * Description: June 2025
