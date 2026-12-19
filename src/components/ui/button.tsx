import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // Focus ring is declared here and nowhere else — see --ring in global.css.
  // Unlike the border colour below, one shared value is the point: a ring that
  // changed hue per variant made tabbing read as several different indicators.
  //
  // 40% is a deliberate choice for weight over conformance. Measured against
  // the page: dark 3.05:1 (passes WCAG 1.4.11's 3:1 for a focus indicator),
  // light 1.92:1 (does not). Any ring on a near-white page has to be dark to
  // reach 3:1 — that's a luminance constraint, not a style one — so the light
  // ring cannot be both faint and conformant. Raise this to 85% to restore it.
  "group/button font-heading inline-flex shrink-0 items-center justify-center rounded-lg border bg-clip-padding text-body font-bold whitespace-nowrap capitalize transition-all outline-none select-none focus:ring-[4px] focus:ring-ring/40 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Every variant sets its own border colour. The base deliberately does
        // not, because buttonVariants() is sometimes used without cn() — with
        // two border-colour classes present and no tailwind-merge to resolve
        // them, CSS source order silently picks the winner.
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active",
        // No ring override: focus is one system-wide colour, declared once on
        // the base. This variant is the reason the light ring is opaque — it's
        // the only one whose ring lands against a visible border of its own,
        // and at 50% it measured just 1.75:1 against that border, muddying into
        // it. The global 85% takes that to 3.74:1.
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        // Reads the --secondary-* tokens rather than hardcoding a colour, so a
        // slate section can retarget them (a slate button on slate vanishes).
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active aria-expanded:bg-secondary-active aria-expanded:text-secondary-foreground",
        // Hover and open/pressed states use the secondary pair rather than
        // muted — muted is a passive surface, and a control responding to the
        // pointer should read as the same family as a secondary button. No
        // dark: override needed: --secondary is already per-theme.
        ghost:
          "border-transparent hover:bg-secondary hover:text-secondary-foreground active:bg-secondary-active active:text-secondary-foreground aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive/10 text-destructive hover:bg-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
        link: "border-transparent text-primary underline-offset-4 hover:underline",
      },
      // One padding for every button: 12px horizontal, 8px vertical, on 16px
      // text. Horizontal exceeds vertical, which is what makes a control read
      // as a button rather than a tall chip. Height falls out of the padding
      // plus the line box rather than a fixed `h-*`, so a button grows with its
      // own label instead of clipping it.
      size: {
        default:
          "gap-2 px-3 py-2 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        // The same proportions, one step down each way. For dense chrome.
        mini: "gap-1 rounded-[min(var(--radius-md),12px)] px-2 py-1 in-data-[slot=button-group]:rounded-lg",
        // Icon-only buttons stay fixed squares: there's no text to size to, and
        // a square is what keeps them optically aligned in a row of controls.
        icon: "size-10",
        "icon-mini":
          "size-8 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
