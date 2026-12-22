---
title: Orla
description: Personal finance for Brazilian contractors. Shows how much you can spend until the end of the month.
host: apporla.com.br
tags: [Nuxt, NestJS, PostgreSQL]
order: 1
---

Your bank balance shows where your money is right now. Orla shows the whole month: what's still coming in, the bills and card statements due, and how much is left by the end of the month.

## What it does

- How much is left at the end of the month, updated with every entry.
- Entries in seconds: the amount and the first few letters of the description are enough, and Orla fills in the category and the account.
- Credit card statements up to the last installment.
- Moving money from your company to yourself without counting it as an expense.
- Goals with the date each one should be reached.

## How it's built

- Data can stay on the device only, with no account. With an account, entries made offline sync to your other devices when the connection comes back.
- Web app in Nuxt and API in NestJS with PostgreSQL.
- Its own design system, Cédula ("banknote"), decorated with the engraved pattern found on banknotes (guilloché).
