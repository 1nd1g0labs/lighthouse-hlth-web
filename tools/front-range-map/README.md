# Front Range map data builder

Builds the data for a 3D terrain map of Colorado's Front Range. It needs Node 22 and no packages.

## Sources

1. Elevation: U.S. Geological Survey, 3D Elevation Program
   https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer
2. Interstate 25: U.S. Census Bureau, TIGERweb (Primary Roads layer)
   https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer

## Run

Run these from the repository root. `<rawDir>` is a folder outside the repository.

```
node tools/front-range-map/build-terrain.mjs fetch <rawDir>
node tools/front-range-map/build-terrain.mjs build <rawDir> . [previewPng]
node --test tools/front-range-map/tests/*.test.mjs
```

`fetch` downloads both sources and records URL, time, size and sha256 in `<rawDir>/fetch.json`.
`build` works offline from those files and writes:

* `apps/web/public/front-range/terrain-v1.bin`
* `apps/web/lib/front-range/terrain-meta.json`
* `apps/web/lib/front-range/lines.json`


## Copying the list of organizations

`node tools/front-range-map/copy-data.mjs <path to the export> [repo root]` writes `apps/web/lib/front-range/map-data.json`. It is the only way data reaches the page. It keeps only the fields the page shows and refuses an export that has:

* an organization that is also on the held-back list, or one outside the map
* a relationship to an organization that is not shown, or one without a source page
* a relationship that describes a person by role (officer, director, staff and similar)
* a link that lands on a leadership, staff, board, people or team page
* a card line with a price, an amount, a count or a date
* a long dash or a double hyphen in public text
