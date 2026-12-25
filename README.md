# Last Tile

A two-player tile game. Take turns covering two empty squares on the board. **Across** lays tiles sideways, **Down** stands them upright. Tiles never overlap. If you can't fit a tile on your turn, you lose.

Mathematicians know this game as [Domineering](https://en.wikipedia.org/wiki/Domineering).

## Play

- **Same device:** two players take turns.
- **Computer:** easy, medium or hard.
- **Two devices:** one player taps *Create a game* and sends the link or code. No accounts needed.

Boards are 5 × 5, 6 × 6 or 8 × 8. The first turn swaps every round.

The player who creates the game must keep the page open. If either phone sleeps or reloads, the game carries on when it returns.

Moves travel through free public MQTT relays, so players can be on different networks. Messages are scrambled with a key made from the game code and hold no personal details. The relays are shared test services without any promise of uptime, so the game uses several at once.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page and styles |
| `rules.js` | Rules and the computer player |
| `game.js` | Screens, drawing and touch |
| `online.js` | Linking two devices |

There is no build step. To run it locally, serve the folder, for example with `python3 -m http.server`.

## Credits

Device linking uses [MQTT.js](https://github.com/mqttjs/MQTT.js) (MIT), with public relays by Eclipse, shiftr.io, Mosquitto, EMQX and HiveMQ.
