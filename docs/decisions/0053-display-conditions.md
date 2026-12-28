# 0053: Display Conditions

## Status

Owner-directed, 27 December 2026, after the Owner's page editor reference; built in the Studio. The website part waits for QSD. It settles what
[ADR 0049](0049-wex-reusable-compositions.md), [ADR 0051](0051-wex-website-delivery.md) and [ADR 0052](0052-wex-template-kits.md) left open: where a
Header and a Footer are shown.

## Decision

1. **Header and Footer.** They are shown on the entire site or on chosen places. Other kinds have no conditions.
2. **A condition** is Include or Exclude, then where (Entire site, Archives, Singular), then what (such as Pages, In Category, Any child of), then which one: all, or
   one found by its name. A template has up to 50, and each place once.
3. **Asked at the first Publish.** Publish opens Display Conditions, starting with Include, Entire site, or with what WEX sent. Save & Close publishes the
   template and then stores the conditions, as a host cannot keep those of a template it does not have. Later a Publish asks nothing.
4. **Changed later** from the menu beside Publish, and from outside: the template's card has Display Conditions in its menu and Edit Conditions
   under its picture. All of them open the same place.
5. **In the Editor's sidebar,** in the place of an element's settings, not in a window (Owner-directed): four small dropdowns, one under the other.
6. **A record of its own,** `wex-template-conditions@1`, beside the template. Choosing pages is then no change to the template, so newer versions from WEX
   still arrive (ADR 0052, rule 6). It is in effect at once, without another Publish.
7. **The host has the places.** WEX knows no page or post type: the host lists them and finds pages by name. WEX keeps the host's id of a page and the
   name it had, only to show it.
8. **Which one is shown.** An exclusion always counts. Of the templates left, the most exact place wins: one page, then one category, tag, author or parent,
   then a whole type, then all singular or all archives, then the entire site. Of two alike, the one whose conditions were saved last.
   Clarified 28 December 2026: among those with one chosen, a direct one comes before `-child` and `-any-child`, and those two are alike; with none chosen,
   direct and child are alike. The Studio says when another template has the same place.
9. **Without it nothing changes.** For a host without `conditions` the Studio offers none of this and Publish works as before.
10. **The list of one kind.** Under Header and Footer each template is a row: whether it is published, its name, who changed it and when, Edit, its picture,
    and Instances with Edit Conditions. All Templates stays a grid. New ones are started in Add New (ADR 0049).
11. **The kit** keeps its conditions in `kits/scuba/conditions` and a Studio release sends them as what a business starts from. The WEX Studio has no website, so it
    offers the places of one with posts, pages and media, and which one is always All: one page is chosen in the business's own Studio.

## Not decided

- When the website's present header and footer give way to these. That is the Owner's word to QSD.
- Conditions for page templates, or by visitor and time of day.
- Single Post and Loop Item, which the reference has and WEX does not: they need the data fields of ADR 0052.

What QSD builds: [the contract](../integration/qsd-display-conditions.md).
