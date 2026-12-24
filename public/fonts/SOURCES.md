# Locally served fonts

Inter normal weights 400, 500, 600 and 700 are byte-for-byte copies of the licensed files already bundled by StayBoost. The source files had `.woff2` names, but their actual format is TrueType; these copies use `.ttf` names and `format('truetype')`.

Original StayBoost request: https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,600&family=Inter:wght@400;500;600;700&display=swap

JetBrains Mono normal weights 400 and 500 are byte-for-byte WOFF2 copies from Cykelhjalpen's existing local font bundle. The six supplied subsets and their original unicode ranges are preserved: latin, latin-ext, cyrillic, cyrillic-ext, greek and vietnamese. These variable font subset files support the two declared weights.

Original upstream family: https://fonts.google.com/specimen/JetBrains+Mono

Both families use the SIL Open Font License; complete license texts are bundled as `inter-OFL.txt` and `jetbrainsmono-OFL.txt`.

Plus Jakarta Sans was replaced in Tailwind's sans family by Inter to use an existing licensed local asset. Requests for weight 800 use browser weight matching or synthesis. The Juice refresh also applies Inter to the public site and main workspaces. No visitor font request uses Google's domains.

For the Juice interface refresh, the existing licensed Inter TrueType files were losslessly compressed to WOFF2 with fontTools. The original source files and license remain in this folder; site-fonts.css serves the smaller WOFF2 files. No external font request is added.

Figtree and Doto are variable fonts from https://github.com/erikdkennedy/figtree and https://github.com/oliverlalan/Doto, as packaged by Fontsource 5.3.1. Both use the SIL Open Font License; see `figtree-OFL.txt` and `doto-OFL.txt`. Figtree is the text face for the whole site and workspace, Doto is used for large figures only. Inter stays as fallback for signs that Figtree lacks, such as the right arrow, and the browser loads it only when a page needs one.
