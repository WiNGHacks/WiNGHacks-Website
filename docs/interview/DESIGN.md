---
name: WiNGHacks engineering interview V2
description: Scoped topic-and-bullet presentation system; does not govern the website.
colors:
  slide-bg: "#F5F5EF"
  panel: "#E8E9E1"
  ink: "#21211F"
  muted: "#62635D"
  line: "#A4A69C"
  accent: "#A16E55"
  selection: "#E8D9CD"
  chrome-white: "#fff"
typography:
  display:
    fontFamily: "Helvetica Neue"
    fontSize: "96px"
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "Helvetica Neue"
    fontSize: "69px"
    fontWeight: 700
    lineHeight: 1.2
  subtitle:
    fontFamily: "Helvetica Neue"
    fontSize: "57px"
    fontWeight: 400
    lineHeight: 1.2
  panel-title:
    fontFamily: "Georgia"
    fontSize: "42px"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Helvetica Neue"
    fontSize: "42px"
    fontWeight: 400
    lineHeight: 1.2
  diagram-title:
    fontFamily: "Helvetica Neue"
    fontSize: "39px"
    fontWeight: 700
    lineHeight: 1.2
  diagram-label:
    fontFamily: "Helvetica Neue"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: 1.2
  takeaway:
    fontFamily: "Helvetica Neue"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: 1.2
  source:
    fontFamily: "Helvetica Neue"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.2
  control:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  notes:
    fontFamily: "Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  panel: "27px"
  diagram-node: "15px"
  control: "4px"
spacing:
  slide-margin: "96px"
  panel-gap: "72px"
  panel-inset: "36px"
  bullet-after: "28px"
  control-gap: "6px"
  notes-padding: "24px"
components:
  topic-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    width: "528px"
    height: "546px"
  button:
    backgroundColor: "{colors.chrome-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  button-hover:
    backgroundColor: "{colors.panel}"
  button-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.chrome-white}"
---

# Design System: WiNGHacks engineering interview V2

## Overview

**Creative North Star: "Clear topics, concise panels"**

This record governs only the interview presentation. V2 replaces the earlier white/pine, single-family direction with the user's requested topic titles, bullet lists and reference-led panel formatting. The shipped HTML, `.build/revise-deck.mjs` and V2 contact sheet establish the actual system; this document does not change the website's design rules.

Warm offwhite slides and pale gray panels organize a short technical talk. Bold sans-serif topic titles orient the audience; bold serif panel headings divide the supporting points. Editable diagrams and short lists support the speaker rather than reproducing the script. No raster assets ship.

**Key Characteristics:**
- Direct topic titles.
- Three equal rounded panels on content slides other than architecture.
- Georgia panel headings and Helvetica Neue body copy.
- Native bullets and semantic HTML lists.
- Presenter controls outside the slide canvas.

## Colors

Warm neutrals carry the content, with restrained clay emphasis. Exact source values are in frontmatter.

### Primary
- **Clay accent:** bullet markers, pre-launch context, selection-adjacent interaction and keyboard focus.

### Neutral
- **Warm offwhite:** slide background.
- **Pale gray:** panels, diagram nodes, stage surround and hover fill.
- **Charcoal:** headings, bullet copy and pressed controls.
- **Muted gray:** source lines, folios, diagram descriptions and connectors.
- **Soft line:** node outlines and chrome borders.
- **Selection tint:** selected text background.
- **Chrome white:** buttons and presenter notes, distinct from the slide surface.

### Named Rules
**The Quiet Accent Rule.** Use clay for small markers and meaningful context; panels and body copy remain neutral.

## Typography

**Display and Body Font:** Helvetica Neue. Browser body and chrome fall back to Helvetica, Arial and sans-serif; authored slide text names Helvetica Neue directly.
**Panel Heading Font:** Georgia, bold.

The hierarchy is recorded in authored HTML pixels. Display and subtitle serve the cover; headline serves the other five topic titles. Panel-title and body deliberately share a size, distinguished by family and weight. Diagram titles and descriptions use the smaller diagram roles. Takeaways and cover context share the takeaway scale; pre-launch context is bold. Sources and folios use the source scale.

Slide text line height is (1.2). Text boxes are vertically centered except bullet boxes, which start at the top. Native deck dimensions and font sizes are HTML values divided by (1.5). Notes headings use (21px); source/cue text uses (14px).

## Layout

The native deck is (1280×720); HTML is (1920×1080). The browser centers a fixed canvas scaled by `min(viewportWidth/1920, viewportHeight/1080)`. There is no slide reflow breakpoint: small screens show a smaller complete slide.

Native panels start at x=(64, 464, 864), each (352px) wide with (48px) gaps. Standard panels begin at y=(205px) and are (364px) high. Cover panels begin at y=(280px) and are (290px) high. Native panel insets are (24px); headings begin (25px) below the top, and lists (102px) below. Multiply these native coordinates by (1.5) for HTML. Source notes begin at native y=(670px).

Slide 3 is the architecture exception: editable labeled nodes, a database cylinder and directed connectors replace the three-panel layout. Source lines and folios remain subordinate to the content. Slide 6 separately labels local test results, proposed launch targets and planned feedback.

Browser controls wrap at top (8px), right (12px). Notes begin at top (65px), right (12px), with width capped at (600px) and height at viewport minus (90px). Print produces one fixed slide per (16in × 9in) page and hides chrome.

## Elevation & Depth

Slides and panels are flat, with no shadows. Nodes use thin outlines; tonal fill separates panels from the background. Only the notes overlay uses a shadow (`0 8px 24px #21211F18`). Slide visibility fades over (.22s ease-out); the reduced-motion override sets transition duration to (.2s) and animation duration to (.01ms).

## Shapes

Topic panels have rounded corners using the panel radius; diagram boxes use the smaller node radius and a native (1.5px) border. The database uses a cylinder silhouette. Connectors are native (1.6px) strokes with arrowheads. Browser controls use the control radius and (1px) borders. These diagram and control treatments are functional rather than decorative.

## Components

### Topic panels

Equal pale-gray containers pair one bold Georgia heading with two or three concise bullets. The standard panel size is in frontmatter; the cover uses a shorter container. No panel shadow or ornamental border occurs.

### Bullet lists

Native PowerPoint bullet paragraphs remain editable. Browser lists use semantic `ul`/`li` with editable text spans, list padding (34px), item spacing (28px) and clay markers. The last item has no bottom margin. Native bullets use margin-left (17pt), hanging (11pt), space-after (14pt) and bullet size (110%). These are content bullets, not glyph icons.

### Architecture diagram

Sans-serif node titles, muted descriptions and labels explain who initiates requests. Clerk sits above the API; client/API/database form the main row; scheduler/worker/Gmail form the lower row. The database cylinder and direct worker-to-database path remain editable. This arrangement is specific to the architecture slide.

### Presenter controls

Previous, Next, counter, Notes, Full screen and Save HTML sit outside the scaled stage. Hover uses panel fill; pressed buttons invert charcoal and white; disabled navigation uses opacity (.45). Focus uses a clay outline (3px), offset (4px). Arrow keys, Page Up/Down, Space, Home/End, wheel and horizontal swipe navigate. Wheel gating is (600ms); swipe threshold is (60px). Hash state and accessible announcements track the active slide; inactive slides are inert.

### Notes and local editing

N opens the script, cues, duration and Sources; Escape closes notes and editing. Notes distinguish historical synthetic tests from proposed launch targets. E enables local text editing, including individual bullet spans, with a dashed clay outline (1px), offset (5px). Browser storage keeps local changes where available; Save HTML or Ctrl/Cmd+S downloads an edited copy. Browser edits do not update the native deck or script.

## Do's and Don'ts

### Do:
- **Do** use clear topic titles and concise supporting bullets.
- **Do** preserve Georgia headings within the equal-panel pattern.
- **Do** preserve semantic lists, native bullets and editable diagrams.
- **Do** keep historical local evidence and proposed launch targets explicitly labeled.
- **Do** scale the fixed slide as a whole and keep controls outside it.

### Don't:
- **Don't** transfer this scoped presentation system into the website.
- **Don't** present synthetic local results as production outcomes.
- **Don't** replace the short bullet hierarchy with the full speaking script.
