# ImmersiveMart ("Verdant Market") — Visual Reference Board

## Aesthetic Direction
Modern European flagship organic & artisan supermarket combining warm natural architectural materials with crisp retail lighting and tactile product packaging.

## Color & Material Palette
| Surface | Base Color | Roughness | Metalness | Texture / Lighting Note |
| :--- | :--- | :--- | :--- | :--- |
| Floor Terrazzo | `#EBE6DC` + mineral chips | `0.24 – 0.36` | `0.02` | 60×60cm grid, grout normal map, subtle planar reflections on High/Ultra |
| Perimeter Walls | `#F2EDE4` plaster + `#C8A06E` birch slats | `0.78 / 0.58` | `0.00` | Warm architectural acoustic wood slats above 2.3m datum |
| Ceiling & Baffles | `#23262B` acoustic ceiling | `0.85` | `0.10` | Exposed ductwork + continuous 3800K suspended linear LED fixtures |
| Gondola Shelving | `#252930` matte powder-coat steel | `0.38` | `0.72` | 4 shelf tiers, anodized price rails, warm shelf edge legibility |
| Dairy Open Coolers | `#E8EDF2` + brushed stainless steel | `0.24` | `0.85` | Cool 5200K internal LED shelf-lip strips for chilled freshness contrast |
| Beverage & Frozen Glass | `#1D2229` frame + low-iron glass | `0.08` | `0.15` | Crisp specular reflections, internal LED vertical light bars, chrome handles |
| Produce Islands | `#9D6B3B` oiled European oak | `0.55` | `0.00` | Slatted crates under warm 3000K suspended copper-interior pendants |
| Checkout Stations | `#2A2F37` + `#1B1C20` conveyor rubber | `0.35 / 0.84` | `0.45 / 0.0` | Stainless bagging deck, illuminated emerald lane beacons (1, 2, 3), glowing POS |
| Shopping Trolley | `#D8DEE6` galvanized chrome steel | `0.22` | `0.88` | Wire basket, emerald `#14532D` push handle, dark rubber caster wheels |

## Lighting & Post-Processing Discipline
- **Tone Mapping**: `ACESFilmicToneMapping`, exposure `1.06`.
- **Environment Reflections**: Procedural interior supermarket equirectangular PMREM HDRI (overhead linear light strips + warm floor bounce + cool rear dairy wall bounce).
- **Bloom**: Selective luminance threshold `>= 0.88`, subtle intensity `0.18 – 0.24` (ceiling tubes, fridge strips, lane beacons only; never wash out packaging text).
- **Mandatory Visual QA Viewpoints**: Entrance, Main Shopping Aisle, Dairy Section, Beverage Section, Fruit & Vegetable Section, Product Close-Up, Filled Shopping Cart, Checkout Area.

![Visual Reference Swatch Board](./visual_reference_board.png)
