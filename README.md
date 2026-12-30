# Loose Bricks

A brick space game for the browser. Build a machine, lose bits of it, and fly what is left to another planet.

Play it at https://cmdr-duckworthy.github.io/loose-bricks/

## How it goes

You start on Tansy, a small round planet made of bricks. To leave, you need two things: the Space Seal, a real tube of glue lying about somewhere, and the rocket on the back of a walking boss called Stompwell. Break half its legs, shoot the rocket off, and it bolts onto your machine.

After that you can fly to Cinder, find an AA battery, take a hyperdrive and jump to other stars. Those are made up as you go.

A day lasts twelve minutes, from noon through evening and a starry night back to morning. The seas are loose bricks too. Machines float and leave a wake, heavy ones sit lower, and wheels are slower in water than on land.

You can only build with bricks you have knocked out of something, and they keep their colour. A red house gives red bricks, trees give green ones. Each part takes its bricks from one colour, and taking a part off puts them back.

Press Play a round for short jobs against the clock: smash three trees, get ten green bricks, knock down the tower, break a leg off the boss. Each one done pays bricks in the colour you are shortest of, adds time and brings the next. The jobs get bigger and the time gets shorter. When the clock runs out, Go again starts the next round, and everything you smashed stands up again. Your best is kept for every planet.

Parts that get shot off are gone. Rebuild with loose bricks in a fight, or open the builder when it is quiet. If you are short of a colour, the part comes back in the one you have most of.

Every planet has a runway. Press Fly and your machine comes apart and turns into a jet or a propeller plane: on the runway you take off from it, anywhere else you change on the way up. Press Drive to change back, on the ground or in the air.

The Look button on the title and in Help switches between Pixel and Studs, where every dot of the picture is a stud.

## Controls

| | Touch | Keyboard |
| --- | --- | --- |
| Drive, or steer in space | Left side of the screen | W A S D |
| Look | Drag | Drag the mouse |
| Fire | Fire button | Click or F |
| Jump jets, or boost in space | Jets button | Space |
| Launch, land | Orange button | E |
| Build | Build button | B |
| Play a round, end it | Play a round button | G |
| Star map | Star map button | M |
| Get in a plane, or out | Fly button | V |
| Fly | Point with the left thumb | W S pitch, A D roll, arrows left and right turn the nose |
| Throttle | Slide the bar | E Q |
| Guns, missile | Fire, Missile | Space or click, F |
| Barrel roll | Double tap the stick | Double tap A or D |
| Other plane, cockpit, back to the runway | Plane button | N, C, R |
| Look | Look button | L |

## Running it yourself

There is no build step. Serve the folder and open it:

    python3 -m http.server

- `game.js`: driving, fighting, flying, building and the screen
- `planet.js`: planets, seas, scenery and clouds
- `bricks.js`: every part and the rare items
- `sky.js`: the hours of the day, the flat banded sky, and the big pixels brought over from Pixel Jet
- `sound.js`: sound effects
- `flight.js`: Pixel Jet's flight model and thumb steering
- `planes.js`: the two planes, brick by brick
- `flair.js`: smoke, fire and blasts made of bricks, wingtip ribbons and the round map

If pictures come late, the game steps its detail down by itself (`LEVELS` in `game.js`), the way Pixel Jet does. To try a step, type `LB.setDetail(3)` in the browser's console. 0 is the finest.

The game is saved in your browser. It uses [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.

Not made or endorsed by any toy company.
