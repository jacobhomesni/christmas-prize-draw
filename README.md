# HomesNI Christmas Prize Draw

Live draw site for the HomesNI £1,000 Christmas prize draw.

## Site

https://jacobhomesni.github.io/christmas-prize-draw/

Entries and photos are committed under `data/` so GitHub Pages always has them. Any laptop opening the live site loads the same pack automatically.

## Use

1. Open the site.
2. Check the matches. Photos should be named like `debbie mcquillan facebook entry 1`, `debbie mcquillan insta entry 1`, or `debbie mcquillan tiktok entry 1`.
3. Use Randomise as many times as you like so the audience can see the pack get mixed.
4. Set the spin duration, then use Practice draw to rehearse. The draw swipes through the entries once, slows toward the end, and stops on the winner.
5. Use Start the draw for the live result.

If the bundled files are missing, the load screen still lets you choose a CSV and photo folder.

Estate agent logos are stored in `assets/agents/` and appear beside each entry, in the participating-agent row, and during the draw.

## Develop

No build step. Static HTML, CSS, and JavaScript only.

```bash
npx --yes serve .
```

## Updating the photos

Photos are bundled as small JPGs. After changing the entries folder, run this once from the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File tools\convert-photos.ps1 -Source "C:\path\to\Entries from Stephen"
```

It writes `data/photos` (max 1000px, used for the draw), `data/thumbs` (max 320px, used for the background fades and Randomise) and `data/photos.json`. File names are kept exactly, so matching to the CSV does not change. Then commit and push.