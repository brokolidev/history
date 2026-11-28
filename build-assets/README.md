# Social preview assets

`fonts/NotoSansKR.ttf` is the weight-500 static instance of Google Fonts’ Noto Sans KR variable font. The accompanying SIL Open Font License is in `fonts/OFL.txt`.

Source: https://github.com/google/fonts/tree/main/ofl/notosanskr

The font is used only during the build to render Korean and Latin titles into PNGs. It is not copied into the public site. `scripts/social-preview.js` generates content-addressed 1200 × 630 cards for entries without a usable content image. Generated cards are written to `dist/social/` and mirrored to the ignored `social/` directory for local root previews. Change the renderer version when changing its appearance.
