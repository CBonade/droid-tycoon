// Two-pane layout (side rail, Plan beside the selected tab): 760px wide and up, in any orientation.
// That's the unfolded iPhone Duo held sideways (about 870–950px) and tablets. Phones, the Duo's
// cover screen either way up (up to about 680px sideways) and the unfolded Duo held upright
// (about 670px) get the single-column layout, where two panes would be too narrow.
// Tailwind's `wide:` screen uses this same query.
export const WIDE_QUERY = '(min-width: 760px)'
