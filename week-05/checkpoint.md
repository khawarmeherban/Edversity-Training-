# Week 5 checkpoint — self-check

1. **Which language should I inspect first?** A color issue points to CSS; a
   dead click points to JavaScript and the browser console; a wrong price could
   be the API value or the JavaScript field mapping, so inspect the actual
   response before changing code.
2. **Where is CORS fixed?** On the API server by adding the exact trusted
   frontend origin to `CORS_ORIGINS`; browser JavaScript cannot grant itself
   cross-origin access.
3. **Why does a search form reload the page?** The submit handler needs
   `event.preventDefault()` before it reads the form.
4. **Does browser `max` replace API validation?** No. Browser constraints are
   convenience; the API must enforce the same rule for every caller.
5. **How do I debug a CSS rule that seems ignored?** Inspect the element and
   check whether the rule loaded, matches the class, and loses the cascade to a
   later or more-specific rule.
6. **How should cards adapt to mobile?** Use a column-first layout and switch
   to rows at a wider breakpoint; verify both phone and desktop widths.
7. **What should I check when a Tailwind class has no effect?** Verify the
   class spelling and inspect the generated styles to distinguish an unknown
   class from a CSS cascade conflict.

## Readiness evidence

- The Noor Foods page uses semantic HTML, responsive CSS, forms, and API-backed
  search/details.
- The personal site uses Tailwind CSS and daisyUI; its layout was checked at
  mobile, tablet, and desktop viewport widths.
- Browser verification confirmed the course API's CORS and live-data behavior.
- An authorized staff account is still needed to perform a browser-submitted
  order; API transaction tests cover the server-side behavior.
