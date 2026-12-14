# HomesNI Christmas Prize Draw

Live draw site for the HomesNI £1,000 Christmas prize draw.

## Site

https://jacobhomesni.github.io/christmas-prize-draw/

## Use

1. Export the competition sheet as CSV.
2. Open the site.
3. Drop the CSV and the entry photos, or choose them with the buttons. If the photos are not ready, dropping the CSV creates sample entry photos for a rehearsal.
4. Check the matches. Photos should be named like `debbie mcquillan facebook entry 1`, `debbie mcquillan insta entry 1`, or `debbie mcquillan tiktok entry 1`.
5. Set the spin duration, then use Practice draw to rehearse. The draw swipes through the entries once, slows toward the end, and stops on the winner.
6. Use Start the draw for the live result.

The CSV and photos stay in the browser. They are not uploaded.

Estate agent logos are stored in `assets/agents/` and appear beside each entry, in the participating-agent row, and during the draw.

## Develop

No build step. Static HTML, CSS, and JavaScript only.

```bash
npx --yes serve .
```
