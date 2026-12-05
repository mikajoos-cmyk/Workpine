# Prompt collection for Claude Code

The prompts from the course, ready to copy. Always start in the `remotion-starter` folder so Claude reads the `CLAUDE.md`.

## Setup (lesson 2.2)
> Get me the course materials from github.com/mikajoos-cmyk/Workpine into my folder course and start the demo app. If something is missing, for example Git or Node.js, help me install it.

## First composition (lesson 3.1)
> Create a new composition Welcome, 1920 by 1080, 5 seconds. The text Welcome to Workpine should fade in from below. Use the design system from src/design/theme.ts.

## Motion (lesson 3.2)
> Let three cards spring in from below one after another, each offset by 6 frames. Use spring with motion.spring, no CSS animations.

## Scenes (lesson 3.3)
> Build a sequence from the title, a scene with three cards and the end card using TransitionSeries and soft crossfades of 15 frames.

## Directing instead of "make a video" (lesson 3.6)
Bad:
> Make a cool video about Workpine.

Better:
> Scene 1, 2 seconds: dark background, only the sentence Too many tasks?, big and centered, short spring effect.
> Scene 2, 4 seconds: logo and subline Workpine keeps your team in sync. Logo pulses slightly to the beat.
> Stick to CLAUDE.md and theme.ts. No gradient, no emojis. Afterwards show me one frame from each scene.

## Storyboard (lesson 4.1)
> Read src/projects/promo/storyboard.json and build the scenes from it. Each scene lasts as many bars as the storyboard says.

## Help video (lesson 6.x)
> Write a shot list for a help video Create a project: script in German and English in the style of the template, steps with keywords and the data-testid values from index.html. Afterwards check the keywords with check_keywords.mjs.

## After an app update (lesson 7.2)
> The interface in the team area has changed. Raise appState.team in help-videos.json and recreate only the affected videos with series.mjs. Show me which ones they are first using --dry-run.
