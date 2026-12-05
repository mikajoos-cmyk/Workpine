# Prompt collection for Claude Code

The prompts from the course, ready to copy, exactly as they are used in the lessons. Always start Claude Code in the `remotion-starter` folder so it reads the `CLAUDE.md`. Exception: lesson 2.2, where you start in your home folder.

## Section 2: Setup

### Get the course materials (lesson 2.2)
> Get the course materials from github.com/mikajoos-cmyk/Workpine into my folder Course and start the demo app. If something is missing, for example Git or Node.js, help me install it.

### Install the skills (lesson 2.3)
Not a prompt, but a command in the `remotion-starter` folder:
```
npm run skills
```

## Section 3: Remotion basics

### First composition (lesson 3.1)
> Create a new composition Welcome, 1920 by 1080, 5 seconds. The text Welcome to Workpine should slide in from below. Use the design system from src/design/theme.ts.

### Motion with spring (lesson 3.2)
> Create a composition Cards in the Basics folder, 1920 by 1080, 4 seconds. Let three cards titled Plan, Assign and Done spring in from below one after another, each offset by 6 frames. Use spring with motion.spring, no CSS animations.

### Connecting scenes (lesson 3.3)
> In the Basics folder, build a composition Flow from the Title scene, the Cards and the End Card. Connect the three with TransitionSeries and soft 15-frame crossfades. The total length should follow from the scenes.

### Enforcing the design system (lesson 3.4)
> Search src/basics for hard-coded colors, font sizes and spacing and replace them with values from src/design/theme.ts. Then temporarily set colors.brand to #2563eb, render a still of Flow at frame 150 to out/blue.png, and set the color back afterwards.

To see the color change on the end card:
> Render a still of Flow at frame 240, the end card, with colors.brand temporarily set to #2563eb. Save it to out/blue.png and set the color back afterwards.

### Images, videos and music (lesson 3.5)
> In the Basics folder, build a composition Media, 1920 by 1080, 8 seconds. On the left the image public/promo/board-en.png, on the right the screen recording public/help/invite-team/en/recording.mp4 without sound. Add the music public/promo/music.wav, fading in during the first second and out during the last. Use staticFile.

Then:
> In the Media composition, use public/promo/team-en.png on the left, and let the recording on the right start at second 38.

### Directing instead of "make a video" (lesson 3.6)
Too vague:
> Make a cool video about Workpine.

With direction:
> In the Basics folder, create a composition Direction with two scenes. Scene 1, 2 seconds: dark background, only the sentence Too many tasks?, large and centered, a short spring effect. Scene 2, 4 seconds: logo and the tagline Workpine brings order to your team. The logo pulses gently to the beat of 120 BPM. Stick to CLAUDE.md and theme.ts. No gradients, no emojis. Show me a frame from each scene afterwards.

## Section 4: The promo

### Writing a storyboard (lesson 4.1)
> Write a storyboard as JSON for a second, shorter promo, in the same format as src/projects/promo/storyboard.json. 16 seconds, topic invite your team, only screenshots from public/promo. Save it as src/projects/promo/storyboard-team.json and check that the bars add up to exactly 16 seconds.

### A new scene type (lesson 4.2)
> In src/projects/promo/Promo.tsx, build a new scene type count: a big number counting up from 0, with a short line underneath. In storyboard.json, add a scene before the call to action: number 3, text Views: board, team, settings, 2 bars, in English and German. Show me a still of the new scene in landscape afterwards.

### Cuts and music on the beat (lesson 4.3)
> Check whether every scene change in the promo lands exactly on a bar. Calculate the start frames of all scenes from the storyboard and compare them with the bar boundaries at 120 BPM. Also tell me whether the music in public/promo is long enough for the whole video.

If the music is too short:
> Neither cutting nor other music: regenerate the music with ../pipeline/make_music.py for 17 bars, then check again whether it lasts until the end.

### Rendering and checking portrait (lesson 4.4)
> Render the promo in both formats with npm run promo and tell me how long it took. Then render a still of each screen scene in portrait and check whether anything important gets cut off.

If a crop doesn't fit:
> If anything is cut off or badly framed, adjust the focusPortrait values and render the stills again so we can compare.

> If the fixed portrait frame size is what's left, make the frame follow the crop and render the stills again.

## Sections 6 and 7: Help videos

### A new help video (section 6)
> Write a shot list for a help video Create a project: script in German and English in the style of the template, steps with keywords and the data-testid values from index.html. Afterwards check the keywords with check_keywords.mjs.

### After an app update (lesson 7.2)
> The interface in the team area has changed. Raise appState.team in help-videos.json and recreate only the affected videos with series.mjs. Show me which ones they are first using --dry-run.
