# WiNGHacks engineering interview presentation

Six slides for a roughly ten-minute technical project presentation, followed by questions. The deck follows the applicant workflow, architecture, draft preservation, asynchronous notifications, and evidence before launch.

## Deliverables

- [Browser slides](output/winghacks-interview.html): one self-contained file. Open directly, or serve this directory locally.
- [Speaking script and Q&A preparation](output/speaking-script.md): 997 spoken words, stage cues, likely follow-up questions, measurement definitions, and sources.
- Editable slides: the saved presentation in this chat's side panel.
- [PowerPoint download](https://chatgpt.com/api/pages/page_7cbe44b1248881919cb2be5ccf7ccbd8/download/pptx): export of the saved six-slide presentation, including speaker notes. Requires access to the presentation in ChatGPT.

## Browser controls

Arrow keys, Space and Page Up/Down navigate. Home/End jump to the first/last slide. Swipe or use the buttons on a touch screen. N shows/hides speaker notes; keep notes closed while sharing the audience view. E enables text editing. Edits back up to this browser's localStorage; Save HTML or Ctrl/Cmd+S downloads an edited copy. Browser edits do not automatically update the PowerPoint or script.

The browser deck deliberately preserves a 16:9 slide stage at every viewport size, including phones. Use landscape or a larger display for presentation and rehearsal. No network resources are needed to show the local HTML.

## Before the interview

Add one truthful sentence about your own contribution to the opening. The script avoids inventing personal ownership, team size, production incidents, or stakeholder interactions. Verify that the examples match work you can discuss in detail.

The evidence slide cites a documented local synthetic test from December 9, 2026. It is historical, was not rerun while making this deck, and does not establish production capacity. The two launch targets are proposals, not achieved results. The deck contains no invented production results. The scheduler frequency is intentionally omitted because its live setting is external to the repository.

Full references appear in the script and each native slide's speaker notes. The six-slide cap takes precedence over adding a separate academic references slide.

## Requested skills applied

- [Frontend Slides](https://github.com/zarazhangrui/frontend-slides): self-contained HTML, fixed 1920 × 1080 stage, keyboard/touch navigation, notes, editing, reduced motion.
- [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill): design-system search and guidance on a restrained grid, contrast, accessible controls and predictable interaction.
- [Impeccable](https://github.com/pbakaus/impeccable): layout and craft review, desktop/mobile captures, finish review and scoped design documentation.
- [Humanizer](https://github.com/blader/humanizer): plain spoken script, concrete failure scenarios, preserved caveats, no inflated outcomes or invented experience.
- [Academic PPTX](https://github.com/gabberflast/academic-pptx-skill): connected argument, clear topic titles, sparse content, editable exhibits, traceable evidence, and a final slide that remains visible for Q&A.

Adaptations: the supplied interview purpose, length, low density and existing content settled the discovery questions. The user's video reference takes priority for the revised visual format: warm off-white slides, three pale rounded panels, serif panel headings and short bullet lists. The architecture remains an editable diagram. Application source and root design files are outside this artifact's scope. The bundled presentation authoring runtime creates the native deck; Claude-specific APIs were not required.
