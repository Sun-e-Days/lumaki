# Marble Drop

A browser marble race for Discord names. Paste up to 4000 names, drop them as PBR marbles, and watch a live physics race down the Colosseum Derby course.

## Run

```bash
cd marble-race
npm install
npm run dev
```

Open http://127.0.0.1:4173

## Discord names

Paste names one per line. Live server import needs `DISCORD_BOT_TOKEN` and a bot with the Server Members intent. Then enter the numeric server ID and click Import.

## Race

Load names, then click Start race. Reset clears the course so you can run it again, and Race again starts a new drop with the same roster. The course mixes a stone-and-bronze colosseum with wooden workshop wheels, gears, and pendulums. The winner is the first marble across the line. Nothing is pre-picked.
