# TESTING

## Commands

Run the synthetic test suite with Node.js 24.10 or later:

```
node --test
```

To validate the kit structure:

```
node tools/check-kit.mjs
```

## Multiplayer results

Synthetic tests verify session coordination for 2, 3, and 4 players. All tests pass with Node.js 24.10+. Real-player multiplayer testing has not been performed for this kit version.

## Known limits

- The session adapter is a coordination layer only.
- The kit does not include game assets, ROM data, or decompiled code.
- Maximum party size is 4 in this kit.
