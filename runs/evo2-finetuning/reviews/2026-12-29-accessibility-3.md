# Evo2 accessibility recheck of the Next links

**Result.** Both targeted checks passed on `eb1220163d2d046a95dcec6924431626965239ff`. The pinned page fingerprint is `page-d782ad69db47faba` and the steps fingerprint is `steps-9b1aad15fa975697`. This resolves the warning-placement finding in the [prior review](2026-12-29-accessibility-2.md).

I used the existing `evo2-anchor-final-preview.vAmz56` static preview in Chromium 161.0.8219.4 with Playwright 1.66.1 at 390 × 844 CSS pixels. In separate browser contexts, I marked the earlier steps complete in progress storage, then reached the appropriate **Next** link by keyboard and pressed Enter. The browser's reduced-motion setting kept the scroll measurements stable.

| Next link | Fragment | Tip y range | Action y range | First Tab after the jump |
| --- | --- | --- | --- | --- |
| Next: step 1.3 | `#s1.3` | 145–270 px | 290–341 px | Step 1.3 checkbox, focus visible |
| Next: step 2.7 | `#s2.7` | 145–270 px | 290–495 px | Step 2.7 checkbox, focus visible |

Each tip was inside the target step, preceded the action in the document and on screen, and stayed fully visible after Enter and the next Tab. The sticky progress bar occupied y = 0–37 px in both checks.

I closed Chromium and the temporary loopback server and reported the result to t4c. This pass covered only the two Next jumps. It made no build, Galaxy, or external requests.
