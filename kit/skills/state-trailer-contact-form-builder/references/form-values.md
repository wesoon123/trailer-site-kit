# Form values (label shown, slug sent)

Only list units the brand rents; the slug list in the route must match.

| Field | Label | Slug |
|---|---|---|
| service | Mobile Kitchen Trailers | mobile-kitchen |
| service | Dishwashing Trailers | dishwashing |
| service | Refrigeration Trailers | refrigeration |
| service | Shower & Restroom Combination | shower-restroom-combination |
| service | Shower Trailers | shower |
| service | Restroom Trailers | restroom |
| service | Laundry Trailers | laundry |
| service | Sleeper Trailers | sleeper |
| service | Remote Man Camp / Workforce housing | remote-man-camp |
| service | Temporary facilities | temporary-facilities |
| service | Several facilities / help deciding | several |
| duration | Less than one month | under-1-month |
| duration | One to three months | 1-3-months |
| duration | Three to six months | 3-6-months |
| duration | Six months or longer | 6-plus-months |
| duration | Not sure yet | not-sure |
| industry | Construction and workforce | construction |
| industry | Government and public services | government |
| industry | Food service and hospitality | food-service |
| industry | Emergency and disaster response | emergency |
| industry | Other | other |

Only `temporary-facilities`, `under-1-month` and `other` appear in the owner's sample payload. The other slugs are this kit's naming. Confirm in Glide that it accepts them (or maps free text) with the first test submission.
