# Third-party work

These files and libraries are other people's work and keep their own licences. The MIT licence in `LICENSE` does not cover them.

## Shipped in this repository

| What | Where it is here | Source | Licence |
|---|---|---|---|
| three.js 0.180.0 | bundled into the pages in `site/` | https://github.com/mrdoob/three.js | MIT, text below |
| Star positions, brightness and colours, reduced from `stars.6.json` in d3-celestial by Olaf Frohn | `castle/app/src/stars.js`, and the inside page built from it | https://github.com/ofrohn/d3-celestial | BSD 3-Clause, text below |
| Stone Wall 05, by Charlotte Baglioni | `hall/c/src/inputs/stone_wall_05_*.webp` | https://polyhaven.com/a/stone_wall_05 | CC0 1.0 |
| Wood Table Worn, by Dimitrios Savva and Rico Cilliers | `hall/*/src/inputs/wood_table_worn_*.webp` | https://polyhaven.com/a/wood_table_worn | CC0 1.0 |
| Dark Wooden Planks, by Amal Kumar | `hall/c/src/inputs/dark_wooden_planks_*.webp` | https://polyhaven.com/a/dark_wooden_planks | CC0 1.0 |
| Rogland Clear Night, by Greg Zaal | `hall/c/src/inputs/sky.webp`, `castle/app/inputs/sky-phone.webp` | https://polyhaven.com/a/rogland_clear_night | CC0 1.0 |
| Rock Face 03, by Dario Barresi and Rico Cilliers | `hall/requirement/src/inputs/rock_*.webp` | https://polyhaven.com/a/rock_face_03 | CC0 1.0 |
| Rosewood Veneer 1, by Jenelle van Heerden | `hall/requirement/src/inputs/rose_*.webp` | https://polyhaven.com/a/rosewood_veneer1 | CC0 1.0 |
| Old Wood Floor, by Guillaume Monsergent | `hall/requirement/src/inputs/board_*.webp` | https://polyhaven.com/a/old_wood_floor | CC0 1.0 |
| Brown Leather, by Rob Tuytel | `hall/requirement/src/inputs/leather_*.webp` | https://polyhaven.com/a/brown_leather | CC0 1.0 |
| Floral Jacquard, by colormass and Rico Cilliers | `hall/requirement/src/inputs/floral_*.webp` | https://polyhaven.com/a/floral_jacquard | CC0 1.0 |
| Knitted Fleece, by colormass and Rico Cilliers | `hall/requirement/src/inputs/knit_n.webp` | https://polyhaven.com/a/knitted_fleece | CC0 1.0 |
| Stag, by Quaternius | `hall/requirement/src/inputs/stag.json`, reduced to points of light and movement | https://poly.pizza/m/tQdzbZ1Cmw | CC0 1.0 |

The files above are also packed inside the pages in `site/`.

d3-celestial names [XHIP: An Extended Hipparcos Compilation](http://cdsarc.u-strasbg.fr/viz-bin/Cat?V/137D) (E. Anderson, C. Francis, 2012) as the source of its star data.

## Installed by npm, not shipped here

| What | Used for | Licence |
|---|---|---|
| esbuild 0.28.2 | bundling | MIT |
| three-mesh-bvh 0.9.1 | baking light outside | MIT |
| playwright-core 1.66.0 | baking and painting in a browser | Apache-2.0 |

## No fonts and no recorded sound

The pages use fonts already on the device. All sound is made in code while the page runs.

## three.js

```
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## d3-celestial

```
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
