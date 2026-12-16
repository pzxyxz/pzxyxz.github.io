# preisha mishra — portfolio v2

A deliberately simple site: three pages, one stylesheet, no build step.

## Editing from the site itself

Open any page with `?edit=` plus your secret setup word on the end. The first time on a device it asks for a GitHub key and shows you how to make one. After that, a small ✎ button sits in the bottom-right corner on that device only. Click it, click any outlined text, type, and hit **Save**. Each save is a normal commit to `main`, and the live site updates about a minute later. On the iLearn page there's also a **+ New iLearn entry** button. All of this lives in `edit.js`; visitors without a key never see it, and a wrong or missing word shows nothing.

Things without an outline (dates, photos, the animated name, text that appears in more than one place) still get edited here in the files.

- `index.html` — about, news, selected work, publications, toolkit, contact. **Edit the text right in this file.**
- `art.html` — artwork gallery, also from `data.js` (add one-sentence descriptions in `artAlt`).
- `learn.html` — the iWannaLearn list; each entry opens `entry.html?e=<slug>`. Add a week in `learn.js` (template at the top of that file).
- `projects.html` — the project list; each project opens `project.html?p=<slug>`. Edit projects in `data.js`.
- `assets/img/profile.jpg` — your round profile photo.
- `accessibility.html` — what the site does for accessibility and how to report problems.
- `data.js` — project write-ups and art images. Add a project by copying one block.
- `style.css` — colors and fonts at the top.

Deploy: drag this folder onto Netlify Drop, or push to GitHub and turn on Pages (Settings → Pages → main / root).

Images still load from the Framer CDN. To self-host them: `python3 scripts/download_images.py`, then set `IMG_BASE = "assets/img/"` in `data.js` and point the `<img>` tags in `index.html` at `assets/img/<filename>`.
