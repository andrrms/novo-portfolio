---
title: Stalkr
description: Your month on Last.fm, what others are listening to and how well you match.
host: stalkr.asilveira.com.br
tags: [Nuxt, Redis, Last.fm]
order: 2
---

A Last.fm aggregator. All it takes is any profile's username, no login.

## What it does

- What someone is listening to right now, with the page tinted by the cover's color.
- Any profile's month, with a story ready to share.
- How well two profiles match.
- The weekly collage: the week's most played albums.

## How it's built

- Nuxt, with Last.fm responses cached in Redis.
- Last.fm doesn't tell you when the song changes. A light query runs every few seconds, and the heavy analysis is only redone when the track changes.
