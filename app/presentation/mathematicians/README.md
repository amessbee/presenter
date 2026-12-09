# Mathematician spotlights

These optional four-slide bundles run in parallel with lecture content. The shared
player inserts the selected bundle immediately after the title slide. Instructors can
switch people or omit the bundle from the title slide without editing the lecture. Drag
the selector by its heading to move it within the title slide. Its position is
remembered per lecture and adapts to the slide size. The focused heading also accepts
arrow keys (Shift for larger steps); Home or a double-click restores its default
position. The selector is hidden in exported PDFs.

| Lecture | Default spotlight              | Place and period                          |
| ------- | ------------------------------ | ----------------------------------------- |
| 05      | George Boole                   | England / Ireland, 1815-1864              |
| 06      | Hypatia                        | Alexandria, c. 355-415                    |
| 07      | Euclid                         | Alexandria, c. 300 BCE                    |
| 08      | Blaise Pascal                  | France, 1623-1662                         |
| 09      | Maryam Mirzakhani              | Iran / United States, 1977-2017           |
| 11      | Ada Lovelace                   | United Kingdom, 1815-1852                 |
| 13      | Georg Cantor                   | Germany, 1845-1918                        |
| 14      | René Descartes                 | France, 1596-1650                         |
| 15      | Emmy Noether                   | Germany / United States, 1882-1935        |
| 16      | Karen Uhlenbeck                | United States, born 1942                  |
| 17      | Peter Dirichlet                | Germany, 1805-1859                        |
| 18      | Richard Dedekind               | Germany, 1831-1916                        |
| 19      | Katherine Johnson              | United States, 1918-2020                  |
| 20      | Muhammad ibn Musa al-Khwarizmi | Khwarazm / Baghdad, c. 780-850            |
| 21      | Srinivasa Ramanujan            | India, 1887-1920                          |
| 22      | Daina Taimina                  | Latvia / United States, born 1954         |
| 23      | Paul Erdős                     | Hungary / worldwide, 1913-1996            |
| 24      | Yang Hui                       | China, c. 1238-1298                       |
| 25      | Leonhard Euler                 | Switzerland / Russia, 1707-1783           |
| 26      | Edsger W. Dijkstra             | Netherlands / United States, 1930-2002    |
| 27      | Fan Chung                      | Taiwan / United States, born 1949         |
| 28      | Claude Shannon                 | United States, 1916-2001                  |
| 29      | Manjul Bhargava                | Canada / India / United States, born 1974 |
| 30      | Carl Friedrich Gauss           | Germany, 1777-1855                        |

Lecture 10 continues the induction material without an additional default spotlight.
Meeting 12 was Long Quiz 1, so there is no Lecture 12.

The catalog deliberately includes eight women and four living mathematicians. It spans
several mathematical cultures and includes people known for teaching, abstraction,
algorithms, computation, geometry, counting, and networks.

Every bundle must keep exactly four slides so swapping people preserves the lecture's
composed slide positions. Add audience wording and sources to `profiles/<id>.json`, add
two unique diptychs under `public/mathematicians/<id>/`, and set a unique ID. The first
diptych supplies the portrait and human story. `concept-legacy.png` supplies separate
artwork for the mathematical idea and its later influence. Use the established abstract
digital palette: midnight navy, translucent geometry, fine networks, turquoise, cobalt,
gold, and coral. Each diptych must have a clean centre boundary because its two scenes
are cropped independently at runtime.

Mirzakhani's idea slide uses the `surface-loops` animation in
`profiles/maryam-mirzakhani.json` in place of its static artwork. It traces three simple
sample loops within a length bound, then stops a longer path at that bound. The torus is
explicitly an illustration, not a model of hyperbolic geodesics. Labels, colours,
winding numbers, and the length limit are editable in the catalog. The animation repeats
only in the visible stage; hidden tabs, print, reduced motion, and animation levels 0-1
show its completed state.

With a local server running, verify the loop animation and PDF rendering with
`node --test tests/maryam-loops.browser.test.mjs`. Set `SPOTLIGHT_BASE_URL` to use a
server other than `http://localhost:3000`.

Generated portraits are illustrations. Base them on the historical likeness when one
exists. For ancient figures without a reliable portrait, write “AI imagined” in the alt
text and speaker note. Do not put generated words or formulas inside the artwork; keep
all instructional text editable in the catalog.

`catalog.mjs` imports each profile and defines the catalog order for the player and
command-line checks. Register new profiles there after adding their JSON file.
