ZIBURA DESIGN SYSTEM

Source of truth: styles.css, top of file (the :root block). Use these tokens. Add a new token when something new is needed. Do not write one off values.

COLOUR
Zibura Blue #111C44 (--navy). Primary brand colour. Text, buttons, navy bands, footer.
Light Blue #D2EAFF (--sky). Used sparingly. Small accents and text on navy.
Mist #EEF6FF (--mist). The logo colour on navy (the files named sky are in Mist).

LOGO
The Z with ZIBURA under it is the main logo. The site uses the ZIBURA wordmark in the header and footer, navy on light and Mist on navy. The logo is always one colour and sits on a calm background. Full guide: Zibura brand guide (Dec 20, 2026).
White #FFFFFF (--white). Default page and surface colour.
Champagne Gold #E8C988. Foil gold for the passport cover (lettering, crest, chip) and printed foil, matching the approved packaging (Dec 20, 2026). Never for buttons or the logo on the site.
Surfaces: white or very pale grey (#F6F7FA, #F1F3F8) with a hairline border (--line #E4E8F2). Light blue fills and borders appear only where they do a job.
Secondary text: --ink-soft #5A6481.
Product and campaign colours (--yellow, --red, --green, --orange, --purple) appear in product swatches, Style Compass profiles and the Zi Card. They are not part of the permanent brand palette.

TYPE
Bricolage Grotesque: headlines and display (--serif).
Public Sans: body and functional text (--sans).
The Zi Card artwork uses Lexend, Lexend Zetta, Yellowtail and Mrs Saint Delafield. These fonts stay inside the card.
Scale: --t-xs 13px, --t-sm 15px, --t-md 17px, --t-lg 20 to 24px, --t-h3 26 to 40px, --t-h2 32 to 56px, --t-h1 40 to 88px, --t-d 46 to 128px. Page headings use clamp(34px, 4.2vw, 56px).

SPACE
--s-1 8px, --s-2 16px, --s-3 24px, --s-4 40px, --s-5 56 to 96px, --s-6 72 to 150px. Page gutter --gutter 20 to 56px.

SHAPE
Controls (buttons, fields, selects): corner radius 10px (--r-ctl), 1px border.
Cards and panels: 12px to 22px radius.
Borders: 1px, --line colour, navy on hover and focus.
Shadows: none by default.

BUTTONS
Primary: navy fill, white text, navy border. Hover: white fill, navy text.
Line: transparent fill, navy text, navy border.
Light: white fill on navy backgrounds.
Minimum tap size 44px on screens up to 1024px wide and on touch devices.
States: default, hover, focus (visible outline), active, disabled.

FIELDS
White fill, 1px --line border, 10px radius, Public Sans. Labels sit above the field. Errors appear below the field in plain words.

MOTION
Scroll reveals: 22px rise and fade, 0.8 seconds.
Pinned and scroll driven sections stay under about three screens of scrolling.
Full screen sections use 100svh.
Capsule rows open at once and fade in over 0.35 seconds.
Reduced motion shows a plain version with all content visible.
Every hover effect has a touch version.

DO
Use white surfaces with hairline borders.
Use navy for text and buttons.
Use the type and space tokens.
Keep one radius for controls.

DO NOT USE
Bright blue (#2FA8FF) or any colour outside the palette for interface elements.
Light blue fills on many surfaces at once.
Solid dark panels for secondary content.
New font families outside the Zi Card.

Accent colours (honey layer)
- Core brand colour: Zibura Blue #111c44 (navy).
- Honey #f0b04a for buttons and tags. Honey deep #d9952c for hover. Honey tint #fcefd3 inside boxes and the footer. Paper #fffbf2.
- Button text on honey is always navy.
- Shapes: pill for buttons, 24px for photos, Z icon shape (6px 56px 56px 56px) for product pictures only.

## Colour and states (current)
Navy #111c44 core. Honey #f0b04a accent (buttons, notice link). Tint #fff8e9 with line #f3e6c9. White and navy for all text.
Primary button: honey, hover navy with white text. Secondary: outline, hover filled. Focus: 3px ring. Text links underlined at rest; nav and footer links underlined on hover.
Shapes: pills for buttons and inputs, 24px for photos, Z shape (6px 56px 56px 56px) for product pictures only.

## Colour roles
Navy (#111c44): text, outlines, and every interactive state (hover border, focus ring, selected fill, filled hover on buttons).
Honey (#f0b04a): marks something to notice or act on. Primary buttons, the top notice link, event days and event icons in the calendar.
White: surfaces and text on navy.
Faint tint (#fff8e9): footer only. Neutral grey (#e7e9f0, #dfe2ea): tracks and hairlines.
Each colour has one meaning. A second shade of the same colour is not used for a second state.

## Shape rule
Every card, tag and panel uses the Z corner: sharp top left, all other corners round. Buttons and inputs are full pills. Circles are used for icons and avatars.

## The ZIris
The ZIris (said "Z iris") is the spiral eye emblem: four woven rings. In official Zi Republic use it is "the ZIris seal".
The drawing lives in one place, iris.js. Anything that draws it reads the rings from there, or uses /assets/zi-iris.svg (flat, takes the text colour), zi-iris-light.svg or zi-iris-navy.svg (holographic). Only the finish changes from place to place: colour, foil, glow and motion. The lines and the spiral never change.
