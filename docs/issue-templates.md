# Issue templates

Every issue in this repo starts from one of six Markdown templates in [`.github/ISSUE_TEMPLATE/`](../.github/ISSUE_TEMPLATE/). Blank issues are turned off, so the template you pick sets the issue's title prefix and label.

The prefixes are the same [conventional commit](https://www.conventionalcommits.org/) types the commit messages use, so an issue title and the commits that close it read the same way.

## Picking a template

| Template | Use it when | Title prefix | Label |
|---|---|---|---|
| **New feature** | Adding something new: a page, section, component or capability | `feat: ` | `enhancement` |
| **Bug** | Something is broken or doesn't behave as intended | `fix: ` | `bug` |
| **Visual change** | Changing how something looks (colour, spacing, type, motion) but not what it does | `style: ` | `design` |
| **Code restructure** | Reorganising code with no change to how the site looks or behaves | `refactor: ` | `maintenance` |
| **Documentation** | Adding or fixing the README, the design-system page or code comments | `docs: ` | `documentation` |
| **Maintenance** | Tooling, dependencies, config, builds or repo housekeeping | `chore: ` | `maintenance` |

If a piece of work fits more than one, pick the one that describes what someone would notice afterwards. For example, a new component that also tidies old code is still `feat`.

## Writing the title

The template fills in the prefix. Finish it with a short summary in the imperative, as if completing "This issue will…":

- `feat: add contact form`
- `fix: nav pill drifts after resize`
- `style: soften button focus ring`

Keep it lower case after the prefix, with no full stop.

## Filling in the sections

Each section has a comment under its heading saying what goes there and whether it's needed:

- **Required:** fill it in.
- **Optional:** write `_None_` if it doesn't apply. Keep the heading either way, so every issue of a type has the same shape.

Delete the comments as you go if you like. GitHub hides HTML comments in the posted issue whether you delete them or not.

Some sections are worth knowing about:

- **Application / feature of interest:** the area of the site, in your own words (e.g. `nav`, `hero globe`, `design tokens`). There's no fixed list.
- **Acceptance criteria:** a checklist that defines "done". Write it before starting the work.
- **Tests:** split into **Manual** and **Automated**. Put `_None_` under whichever doesn't apply.
- **Environment** and **Branch and commit:** only local exists today. For something seen locally, note the branch and short commit hash, e.g. `main @ 8405a55`.

## Writing an issue with an LLM

The templates are plain Markdown, so an LLM can fill one in from a rough description:

1. Open the template file for the type you need, e.g. [`2-fix.md`](../.github/ISSUE_TEMPLATE/2-fix.md).
2. Copy everything **below** the front matter (the block between the `---` lines). GitHub uses the front matter itself; the issue body starts after it.
3. Give the LLM the template and your notes, for example:

   > Fill in this issue template for my portfolio site. Keep every heading in order, follow the comment under each heading, write `_None_` for optional sections that don't apply, and remove the comments. Also suggest a title starting with `fix: `.
   >
   > Notes: the nav pill ends up offset from the active link after resizing the window from mobile to desktop width. Seen on main in Firefox, dark mode.
   >
   > *(paste the template here)*

4. On GitHub, choose the same template under **New issue**, set the title, and replace the body with the LLM's output.

Read the result before posting. Check that the acceptance criteria are things you actually mean to do.

## Labels

Each template applies one label automatically. Add any others by hand:

| Label | Use for |
|---|---|
| `enhancement` | New features and improvements |
| `bug` | Something is broken |
| `design` | Visual and UI polish |
| `maintenance` | Refactors, tooling and housekeeping |
| `documentation` | Docs and comments |
| `accessibility` | Contrast, focus, keyboard and screen-reader work |
| `infrastructure` | Hosting, environments, deployment and CI |
| `duplicate` | Already tracked in another issue |
| `wontfix` | Decided against |

For a duplicate or abandoned issue, GitHub's **Close as not planned** option does the same job as the last two labels.

## From issue to merged work

1. **Create a branch from the issue.** The branch then shows in the issue's *Development* panel:

   ```sh
   gh issue develop <number> --base main --name <type>/<short-name> --checkout
   ```

   Name the branch after the type, e.g. `chore/markdown-issue-templates` or `feat/contact-form`.

2. **Reference the issue in commit titles.** Add the number at the end: `feat: add contact form (#14)`. GitHub then lists the commit on the issue.

3. **Open a pull request that closes it.** Put `Closes #<number>` in the PR description, and the issue closes when the PR is merged. Open the PR as a draft early if you want the work tracked while it's in progress.

## Changing the templates

- Templates are only picked up from the `main` branch, so changes show on GitHub after they're merged.
- A template's front matter (`name`, `about`, `title`, `labels`) is YAML. Put values containing `: ` in quotes, or GitHub will reject the template.
- Any `.md` file in `.github/ISSUE_TEMPLATE/` becomes a template, which is why this guide lives in `docs/`.
- If you add or rename a section, update this guide and keep the section's comment saying whether it's required.
