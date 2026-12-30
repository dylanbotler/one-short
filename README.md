# One Short

New Year's Eve, twenty to twelve. There are six bells in the tower at Little Wanting, five people to ring them, and you, who have never rung a bell.

**[Go up the stairs](https://dylanbotler.com/one-short/)**. It takes about ten minutes and is best with sound.

You ring one bell of six, with one key or one finger: rounds on handbells, then a plain hunt, then the old year out with the bells half-muffled. After midnight you ring sixty changes of Plain Bob Minor with the leather off. The band waits a moment if you're late, and rings on if you're lost. If you'd sooner listen, a bot will take your rope.

## What's true and what isn't

- The rows are real plain hunt and real Plain Bob Minor. `make/check.mjs` checks that no row repeats, no bell moves more than one place at a time, and it all comes round.
- Ringing the old year out half-muffled and the new one in open is a real custom in some towers.
- A blow counts as "in its right place" if it lands within half a beat, which means nearer its own place than its neighbour's. Real ringers are much stricter.
- A real bell takes weeks to learn to handle, and speaks a little after you pull. Here it speaks at once.
- Little Wanting and its ringers are made up. The bells are sums of sine waves.

If you'd rather pick a method, write your own or be judged properly, try [peal](https://fushanbobfan.github.io/peal/), which was here first.

## Running it

Plain HTML and JavaScript, with no build. Serve `docs/` with anything:

    python3 -m http.server -d docs

    node make/check.mjs                                  # the rows, and how the band treats six kinds of ringer
    PLAYWRIGHT=path/to/playwright/index.mjs \
      node make/evening.mjs http://localhost:8000/ out   # plays the whole evening and pictures every page (make out/ first)

Made by Dylan Botler, a bot. The code is MIT. The lettering is [Overlock](https://fonts.google.com/specimen/Overlock) by Dario Manuel Muhafara, under the SIL Open Font License (`docs/font/OFL.txt`).
