# Rubrika za ručni pregled (slepo ocenjivanje)

Ocenjivači dobijaju snimke ekrana pod oznakama **X** i **Y** (`node qa/screenshots.mjs <A> <B>`) i linkove za pregled na telefonu.
Ključ (`key.json`) otvara se **tek posle** unosa svih ocena.
Svaku ocenu unosi ocenjivač:

```bash
npm run metrics -- visual --label X --reviewer mile --scores '{"design":4,"mobile":5,"originality":3,"copy":4,"function":5,"code":4}'
```

| Kriterijum | 1 | 3 | 5 |
|---|---|---|---|
| `design` – vizuelni kvalitet | izgleda kao nedovršen šablon | uredno, ali generički | mogao bih ga pokazati klijentu bez izvinjenja |
| `mobile` – mobilni prikaz | delovi se lome ili su nečitljivi | upotrebljivo, sitni problemi | prirodno na telefonu, CTA uvek pri ruci |
| `originality` – originalnost | prepoznatljiv gotov šablon | poneki sopstveni detalj | dosledan, prepoznatljiv karakter |
| `copy` – tekst i tipografija | haotična hijerarhija | čitljivo | jasna hijerarhija, prijatno za čitanje |
| `function` – funkcionalnost (stvarni telefon) | nešto ne radi | radi uz manje smetnje | sve radi glatko (meni, forma, linkovi, `tel:`) |
| `code` – kvalitet koda (ocenjuje Claude, ne naslepo) | hardkodovani podaci, dupliranje | uglavnom komponente | čiste komponente sa props-ima, spremne za drugu industriju |

Pravilo prihvatanja: nijedna ocena ispod 3.
Za poređenje A i B koristi se prosek ocena svih ocenjivača po kriterijumu.

**Vreme ljudske kontrole** (pregled, testiranje na telefonu, davanje komentara) beleži se odmah posle svake sesije:

```bash
npm run metrics -- human --version B --minutes 15 --note "pregled hero sekcije na telefonu"
```
