[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Hong47-cyber/hong47-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Hong47-cyber/hong47-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# EMBER REACH — Pelayaran SS Arunika

Game eksplorasi luar angkasa orisinal untuk bounty make.fun
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Kapal survei **SS Arunika** menjelajahi sektor **Ember Reach**: survei 10 situs
bernama sebelum waktu misi habis. Bahan bakar adalah peta — tiap burn
menghabiskan cahaya, tiap penemuan mengembalikannya.

## Cara main

- **W / ↑** thrust (pakai bahan bakar) — **A / D** putar — **S / ↓** rem
- **Spasi** scan sektor (mengungkap situs dalam jangkauan)
- **F** (tahan) survei situs saat dekat & pelan — +400 skor, +20 dtk, +12 fuel
- **Klik** kunci situs sebagai target / tandai waypoint — **Tab** ganti target
- **P** jeda — **M** mute — **Enter** mulai / main lagi

Merapat pelan ke Stasiun Meridian atau Depot Cakra untuk isi bahan bakar.
Hati-hati: asteroid merusak hull, Badai Lembayung menarik kapal.
Makin jauh situsnya dari rumah, makin besar bonus skornya.

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

Tanpa build step, tanpa network request, tanpa library eksternal — canvas 2D murni.
