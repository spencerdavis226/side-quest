import sharp from "sharp";

// Approved ornate teal front & back (768x1152, 2:3). Typography remains live HTML.
await sharp("assets/source/card-front-symmetric.png")
  .resize(768, 1152)
  .webp({ quality: 78, effort: 6 })
  .toFile("src/presentation/art/ornate-teal-frame.webp");
await sharp("assets/source/card-back-symmetric.png")
  .resize(768, 1152)
  .webp({ quality: 78, effort: 6 })
  .toFile("public/art/card-back.webp");
