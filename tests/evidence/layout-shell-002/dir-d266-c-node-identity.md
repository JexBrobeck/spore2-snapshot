# DIR-D266 item 3 — node identity for both hosted nodes (S12-R02)

Pin under revision: `ebcc58f`. Harness + `ls-authority.js` only.

## What the audit found

`S-12.p8` read the Danger box through a stashed handle (`window.__dn`) and compared **class names** (`parent`, `idx`,
`siblings`); `#tools` was compared separately and only by `id` count. Nothing required either node to be *unique* in the
document at the boundary, nothing required it to be *connected*, and a class name is not an identity: two different
parents of the same class, or a clone in the same class, read as "the same place".

## What it does now — one oracle, `NODE_SAMPLE` / `NODE_COMPARE` (in `ls-authority.js`)

For **each** node, at **each** boundary:

* the element is queried **independently**, from the document, not from a stash:
  * `#tools`: `document.querySelectorAll('#tools')`;
  * Danger box: the `.fr-danger` element that **contains** `[data-danger="Wipe out all life"]` (there are two
    `.fr-danger` boxes in the document — the other holds New planet / New solar system — so the class alone is not a key);
* `found === 1` and `isConnected` are required at every boundary;
* the element, its `parentElement` and **its whole sibling list** are kept as **node references** in the page;
* the verdict is `A.el === B.el && A.parent === B.parent && A.idx === B.idx && A.sibs.every((e,i) => e === B.sibs[i])`,
  for phone → back. Class names never decide it; they are printed for the log only.

The desktop boundary is additional: both nodes must be unique and connected there too, `#tools` in the `tools` panel and
the Danger box in the `life` panel (the wide layout's own homes), each present exactly once.

## Measured (`ONLY=S-12`)

```
PHONE {"tools":{"unique":true,"connected":true,"idx":2,"siblings":3,"parent":"#ls-b-experiment.ls-traybody","tray":"experiment"},
       "danger":{"unique":true,"connected":true,"idx":2,"siblings":3,"parent":"#tab-planet.tabpanel","panel":"planet"}}
DESK  {"tools":{"unique":true,"connected":true,"idx":1,"siblings":6,"parent":"#tab-tools.tabpanel","panel":"tools"},
       "danger":{"unique":true,"connected":true,"idx":1,"siblings":4,"parent":"#tab-life.tabpanel","panel":"life"}}
BACK  identical to PHONE
CMP   {"tools":{"ok":true,"sameNode":true,"bothUnique":true,"bothConnected":true,"sameParent":true,"sameIndex":true,"sameSiblings":true},
       "danger":{"ok":true, …same…},"ok":true}
```

`S-12.p8` **PASS** in `d266-s12-clean.log` (the whole S-12 group is green: `S-12.populated` and `p1…p9`).

The Danger box's wide-layout parent is `#tab-life` although the phone shell hosts it in the Planet panel; that is the
product's own arrangement (its build-time home is the Life panel), and the oracle records it as such rather than
asserting a class.
