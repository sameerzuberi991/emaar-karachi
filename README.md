# Emaar Karachi experience

Concept website: fall through the clouds to Emaar Oceanfront, watch the tower rise, choose a floor, fly inside, look around in 360 degrees, slide through the evening, then see plans and book a visit.

    cd web
    npm install
    npm run dev      # local site
    npm test         # logic checks
    node scripts/e2e.mjs   # clicks through the site in Chrome (needs `npm run dev -- --port 5199`)
    npm run build    # static files in web/dist, host anywhere

## Making it the client's building

| What | Where |
| --- | --- |
| Name, copy, home types, areas, contact details, form endpoint | `web/src/project.config.ts` |
| Availability | `web/src/lib/inventory.ts` (sample data; replace `statusOf` with a CRM feed) |
| Room layouts | `web/src/lib/plans.ts` |
| Scroll sequence captions | `story` in `web/src/project.config.ts` |
| Colours and type | top of `web/src/styles/site.css` |
| Footage | `blender/renders`, then `npm run media` |

Footage can come from anywhere, not only Blender. Use the same names:

- `film/0000.png` ... one continuous shot from the sky to the finished tower
- `fly/low|mid|high/0000.png` ... approach to a window
- `panos/<room>_<0-3>.png` 360 degree rooms, transparent where the glass is, at four times of the evening
- `views/<low|mid|high>_<0-3>.png` 360 degree view outside, by height
- `stills/aerial|pool|dusk.png` ... images for the location, amenities and closing sections
- `tour/0000.png` ... cutaway model on a transparent background

If the film's last frame changes, `web/src/floormap.json` must be regenerated (`film.py -- map`) or redrawn, because it holds the clickable outline of each floor.

The camera moves are repeated in `web/src/lib/shots.ts`, which lets the site build smooth views between frames. If you change a camera move in Blender, change it there too.

## Rendering

`blender/render_draft.sh` makes a quick low-resolution set. `blender/render_all.sh` makes final quality and takes hours; it can be stopped and restarted. On a new machine, first run `python3 blender/scripts/fetch_assets.py`, then `blender -b -P blender/scripts/haze_strips.py`. Models, materials and skies are from Poly Haven (CC0).

## Before going live

The site names a real development and is marked as an unofficial concept. Get the developer's approval before publishing, and replace the sample availability. Room sizes and areas come from Emaar's published Pearl & Reef Towers brochure; the floor count is read off its elevation drawing.
