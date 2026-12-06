# Muna Kandel, portfolio

**Visit the live site: [munakandel.com.np](https://munakandel.com.np)**

My portfolio. Plain HTML, CSS and JavaScript, served by GitHub Pages.

## How it stays up to date

- **Editing the site:** change a file and push to `main`. GitHub Pages republishes in a minute or two.
- **Project results:** `scripts/build_data.py` reads results straight from my project repositories
  (sign language accuracy per letter, the hurricane model scores, the chronic disease predictions,
  the hospital list) and writes them to `data/`. The **Refresh project data** GitHub Action runs it
  every Monday, so a retrained model or new result shows up here on its own. To update right away,
  open the Actions tab, choose *Refresh project data*, and click *Run workflow*.
- **Dates and new projects:** the page asks GitHub's API when each project was last updated.
  Any new public repository with a description appears under "More on my GitHub" automatically
  (practice repos are hidden by the `HIDE` list at the top of `js/site.js`).

## CV requests

The CV is not in this repository. The form at the bottom of the page sends requests to my email
through FormSubmit. The very first request triggers an activation email from FormSubmit; click
the link in it once and all later requests arrive normally.

## Where things are

| What | File |
| --- | --- |
| Home page (intro, project cards, about, papers, CV form) | `index.html` |
| One page per project | `projects/*.html` |
| Card pictures | `assets/cards/*.jpg` |
| Styles | `css/site.css` |
| Charts, map, live GitHub info, CV form | `js/site.js` |
| Pizza sales dashboard | `lab/pizza/` |
| Data refresh script | `scripts/build_data.py` |
