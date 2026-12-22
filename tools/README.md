# TPT listing filler

One click fills a TPT listing page from `<product folder>/listing.json` and the images in that folder.

## Install (once)
1. In Chrome, show the bookmarks bar (Cmd+Shift+B).
2. Right-click the bar, then pick "Add page...".
3. Name: `Fill TPT listing`
4. URL: paste the whole line below.

```
javascript:(()=>{fetch('https://raw.githubusercontent.com/tqwilliamsoniV/tpt-images/main/tools/fill.js?t='+Date.now()).then(r=>r.text()).then(t=>(0,eval)(t)).catch(e=>alert('TPT filler did not load: '+e))})()
```

## Use
1. Open TPT > Dashboard > Add new product > Digital Download (or a listing's edit page).
2. Click `Fill TPT listing` and type the product folder name, for example `matthew-gospel-unit-cycle-1`.
3. Keep the tab in front for 30 to 60 seconds while the images upload.
4. A box lists every field. CHECK lines need a look.
5. Drag in the product file, look it over, then Submit. It leaves Make Listing Active unchecked, so the listing saves as a draft.

The script lives in `tools/fill.js`, so fixes reach the bookmark without reinstalling.
Each listing.json also holds `teachingDuration` and `answerKey` (exact TPT dropdown wording, e.g. "4 Days", "Included", "Rubric Only", "Does Not Apply"), `status` (ready, draft or live) and `tptUrl`. This repo plus the to-do list is the record now (the Back Office is retired).

Never put product files or access PDFs in this repo. It's public.

For a listing that's already live, `"textOnly": true` in listing.json fills only the title, description and price (leave price out to keep the live one). Images, tags and Make Listing Active stay as they are.
