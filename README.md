# Coastal Road Kamote

A 3D motorcycle chase in the browser, on the Davao City Coastal Road. Weave through taxis and jeepneys, do stunts, bank your points, and stay ahead of Coastal Patrol and the boss.

Runs in the browser on a computer (keyboard) and on phones (touch, best held sideways). Needs WebGL 2. No install, no build step.

## Play it on your computer

```
node start.mjs
```

Then open http://localhost:5220.

## What is in here

- `site/`: the whole game, plain files (three.js, no bundler)
- `blender/`: scripts that paint the textures and build the models (Blender 5.3; the people need the MPFB add-on)
- `tests/ride.mjs`: plays the ride without a picture: `node tests/ride.mjs`

Sources and licences of everything that was not made for this game: [`site/assets/credits.txt`](site/assets/credits.txt).

This is a parody. It is not connected with or approved by any person, office or brand shown in it. Please wear a helmet.
