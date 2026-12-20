import * as React from 'react';
import { navigate } from 'astro:transitions/client';
import {
	ArrowLeft,
	ArrowUp,
	FolderGit2,
	Home,
	Mail,
	Menu,
	Moon,
	NotebookPen,
	Search,
	Sun,
} from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';
import SearchDialog from '@/components/SearchDialog';
import type { SearchEntry } from '@/lib/search';
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { scrollToTop } from '@/scripts/scroll-sections';

/**
 * Slide timing. The label's colour change is derived from the pill's geometry
 * rather than being a fixed delay: it begins the moment the pill first touches
 * the destination label and finishes as the pill fully covers it.
 *
 * A fixed delay can't work here — when the pill first touches the label varies
 * widely with how far the pill travels, so any single number would be badly
 * off for either the shortest or the longest hop. And the
 * label can't recolour on contact alone: --primary-foreground is only legible
 * on the pill (1.08:1 on the bare page), so the fade has to track coverage.
 */
const SLIDE_MS = 550;
/** Must match --ease-slide in global.css. */
const EASE = [0.25, 1, 0.5, 1] as const;
/** Floor so a short hop still reads as a fade rather than a snap. */
const MIN_FADE_MS = 140;

/** Solve a cubic-bezier for y at a given x (Newton, as the browser does). */
function easeAt(x: number) {
	const [p1x, p1y, p2x, p2y] = EASE;
	const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
	const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
	const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
	const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
	const slope = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
	let t = x;
	for (let i = 0; i < 8; i++) {
		const err = sampleX(t) - x;
		const d = slope(t);
		if (Math.abs(err) < 1e-6 || d === 0) break;
		t -= err / d;
	}
	return sampleY(t);
}

type Box = { x: number; w: number };

/** When the pill touches, and then fully covers, the destination label. */
function labelTiming(from: Box, to: Box) {
	let touch = 1;
	let cover = 1;
	for (let i = 0; i <= 200; i++) {
		const p = i / 200;
		const e = easeAt(p);
		const x = from.x + (to.x - from.x) * e;
		const w = from.w + (to.w - from.w) * e;
		if (touch === 1 && x < to.x + to.w && x + w > to.x) touch = p;
		if (cover === 1 && x <= to.x + 1 && x + w >= to.x + to.w - 1) {
			cover = p;
			break;
		}
	}
	return {
		delay: Math.round(touch * SLIDE_MS),
		duration: Math.max(MIN_FADE_MS, Math.round((cover - touch) * SLIDE_MS)),
	};
}

const links = [
	{ href: '/', label: 'Home', icon: Home },
	{ href: '/projects', label: 'Projects', icon: FolderGit2 },
	{ href: '/blog', label: 'Blog', icon: NotebookPen },
	{ href: '/contact', label: 'Contact', icon: Mail },
];

export default function Nav({ searchIndex }: { searchIndex: SearchEntry[] }) {
	// Empty until hydration so the server-rendered markup matches; the active
	// link only lights up once we know the real pathname.
	const [path, setPath] = React.useState('');
	const [searchOpen, setSearchOpen] = React.useState(false);
	const [mobileOpen, setMobileOpen] = React.useState(false);
	const [isDark, setIsDark] = React.useState(true);
	// The bar starts roomy and tightens once you leave the top of the page.
	const [compact, setCompact] = React.useState(false);

	// A single pill slides between the desktop links rather than each link
	// carrying its own background — that's what makes the nav read as one track
	// with a moving selection instead of four independent buttons.
	const listRef = React.useRef<HTMLUListElement>(null);
	const [pill, setPill] = React.useState({ x: 0, w: 0, shown: false });
	const prevPill = React.useRef<{ x: number; w: number } | null>(null);
	const [labelFade, setLabelFade] = React.useState({
		delay: 0,
		duration: MIN_FADE_MS,
	});
	// Which link is *coloured* as active. Deliberately separate from `path`: the
	// colour has to change in the same commit as its timing, and the timing
	// isn't known until the new target has been measured. Driving the colour
	// straight off `path` recolours it a render early, with the previous hop's
	// delay still applied — which recoloured the label before the pill reached
	// it. Both land in the layout effect, so this is still pre-paint.
	const [colouredHref, setColouredHref] = React.useState('');
	// The first measurement positions the pill without animating, so it doesn't
	// fly in from the left edge on load.
	const [slide, setSlide] = React.useState(false);

	React.useEffect(() => {
		const sync = () => {
			setPath(window.location.pathname);
			setMobileOpen(false);
		};
		sync();
		setIsDark(document.documentElement.classList.contains('dark'));
		// Fires after every client-side navigation, including back/forward.
		document.addEventListener('astro:page-load', sync);
		return () => document.removeEventListener('astro:page-load', sync);
	}, []);

	React.useEffect(() => {
		// One step down the size scale rather than arbitrary values, so the
		// compact bar is still built from the same button sizes as everything
		// else. 24px of travel is enough to feel deliberate without flickering
		// when a scroll animation overshoots slightly.
		const sync = () => setCompact(window.scrollY > 24);
		sync();
		window.addEventListener('scroll', sync, { passive: true });

		// Re-sync on `astro:after-swap`, not `astro:page-load`. The router resets
		// scroll during the swap, but page-load fires several frames later — long
		// enough that the previous page's compact bar is visibly wrong on the new
		// one before it corrects itself.
		// The size change animates here exactly as it does while scrolling — the
		// bar is persisted across navigations, so letting it ease between states
		// keeps it reading as one continuous shell rather than a new page's
		// header appearing at a different size.
		// The path updates in the same commit, because the logo button depends on
		// both: otherwise opening a post from a scrolled list flashes BR between
		// the up arrow and the back arrow.
		const onSwap = () => {
			sync();
			setPath(window.location.pathname);
		};
		document.addEventListener('astro:after-swap', onSwap);
		return () => {
			window.removeEventListener('scroll', sync);
			document.removeEventListener('astro:after-swap', onSwap);
		};
	}, []);

	// offsetLeft is relative to the nearest positioned ancestor, which is the
	// <ul> — so the pill and the measurement share a coordinate space.
	//
	// `restage` controls whether this measurement re-derives the label's fade
	// timing. Only a navigation should: a geometry change (the bar compacting,
	// a resize, fonts landing) moves the pill without any label changing hands,
	// and recomputing there would hand the incoming label a fade derived from a
	// few pixels of drift.
	const measure = React.useCallback((restage = false) => {
		const active = listRef.current?.querySelector<HTMLElement>(
			'[data-active="true"]'
		);
		if (!active) {
			setPill((p) => ({ ...p, shown: false }));
			setColouredHref('');
			return;
		}
		const next = { x: active.offsetLeft, w: active.offsetWidth };
		const prev = prevPill.current;
		if (restage && prev && (prev.x !== next.x || prev.w !== next.w)) {
			setLabelFade(labelTiming(prev, next));
		}
		prevPill.current = next;
		setPill({ ...next, shown: true });
		setColouredHref(active.getAttribute('href') ?? '');
	}, []);

	React.useLayoutEffect(() => {
		measure(true);
		// Enable the transition only after the pill has been placed once.
		const id = requestAnimationFrame(() => setSlide(true));
		return () => cancelAnimationFrame(id);
	}, [measure, path]);

	React.useEffect(() => {
		window.addEventListener('resize', () => measure());
		// Web fonts land after first paint and change label widths.
		document.fonts?.ready.then(() => measure()).catch(() => {});
		return () => window.removeEventListener('resize', () => measure());
	}, [measure]);

	// The links' padding is transitioned, so their width is still the *old*
	// value when a class change lands — measuring synchronously reads a stale
	// box and the pill never catches up. Watching the list for resizes instead
	// means the pill tracks the geometry as it animates, whatever caused it:
	// the bar compacting, a font swap, a viewport change.
	React.useEffect(() => {
		const list = listRef.current;
		if (!list || typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(() => measure());
		ro.observe(list);
		for (const child of Array.from(list.children)) ro.observe(child);
		return () => ro.disconnect();
	}, [measure]);

	React.useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setSearchOpen((open) => !open);
			}
		};
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, []);

	const toggleTheme = () => {
		const next = !isDark;
		setIsDark(next);
		document.documentElement.classList.toggle('dark', next);
		localStorage.setItem('theme', next ? 'dark' : 'light');
	};

	const go = (href: string) => {
		setSearchOpen(false);
		setMobileOpen(false);
		navigate(href);
	};

	// Only the scrolled state is intercepted; at the top the logo is a plain
	// link. Modified clicks keep their browser meaning (new tab, new window).
	const onLogoClick = (e: React.MouseEvent) => {
		if (!compact || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		scrollToTop();
	};

	const isActive = (href: string) =>
		href === '/' ? path === '/' : path.startsWith(href);

	// The list page a blog post or project belongs to; undefined everywhere else.
	const parent = links.find(
		({ href }) =>
			(href === '/blog' || href === '/projects') &&
			path.startsWith(`${href}/`) &&
			path.length > href.length + 1
	);

	// What the logo button currently is. Scrolling wins over everything: back to
	// top first, then back to the list (on a post or project) or home.
	const logo = compact
		? { mode: 'top', href: '#top', label: 'Back to top' }
		: parent
			? { mode: 'back', href: parent.href, label: `Back to ${parent.label}` }
			: { mode: 'home', href: '/', label: 'Home' };

	return (
		<>
			<header className="gutter-x fixed inset-x-0 top-4 z-50 flex justify-center">
				<nav
					aria-label="Main"
					// rounded-xl matches Card — the nav is a surface, so it takes the
					// same radius step as other surfaces rather than a pill shape.
					className={cn(
						'bg-surface-nav/70 border-border/60 max-w-page flex w-full items-center gap-2 rounded-xl border shadow-lg backdrop-blur-md',
						'transition-[padding] duration-300 motion-reduce:transition-none',
						compact ? 'p-2' : 'p-3'
					)}
				>
					{/* The logo doubles as a home button, so it's styled as one. It
					    takes the secondary variant (primary belongs to the link pill
					    beside it) for its text colour, focus ring and 1px press, with a
					    secondary gradient painted over the flat fill so it reads as
					    dimensional next to the flat nav controls — see
					    gradient-secondary in global.css. A plain anchor via
					    buttonVariants, as in the hero — it's navigation, not an action.

					    States, since the gradient itself can't transition:
					      rest    soft drop shadow + 1px white inner highlight on top
					      hover   brightens 10%
					      press   darkens 5%, drop shadow removed — it sinks

					    A square exactly as tall as the nav links, so the logo and the
					    link pill share one height. A link is its text-body-sm line box
					    (0.875rem x 1.6 = 1.4rem) plus py-3 / py-2 (1rem / 0.5rem each
					    side): 3.4rem at rest, 2.4rem compact. Change the links' type or
					    padding and these follow by hand. The button's transition-all
					    animates the size change in step with the bar compacting.

					    It has three modes (see `logo` above): BR links home, a left
					    arrow links from a post or project to its list, and once the page
					    is scrolled an up arrow returns to the top. The list is a real
					    link rather than history.back(), so it works for someone who
					    landed on the post directly. Glyphs slide the way they point. It
					    stays one element so keyboard focus survives the swap. */}
					<a
						href={logo.href}
						aria-label={logo.label}
						onClick={onLogoClick}
						className={cn(
							buttonVariants({ variant: 'secondary', size: 'icon' }),
							'gradient-secondary inset-shadow-2xs inset-shadow-white/20 shadow-sm hover:brightness-110 active:shadow-none active:brightness-95',
							'relative overflow-hidden tracking-tight duration-300 motion-reduce:transition-none',
							compact ? 'size-[2.4rem]' : 'size-[3.4rem]'
						)}
					>
						<span
							aria-hidden="true"
							className={cn(
								'transition-[translate,opacity] duration-300 motion-reduce:transition-none',
								logo.mode === 'top' && '-translate-y-full opacity-0',
								logo.mode === 'back' && '-translate-x-full opacity-0'
							)}
						>
							BR
						</span>
						<ArrowLeft
							aria-hidden="true"
							className={cn(
								'absolute size-5 transition-[translate,opacity] duration-300 motion-reduce:transition-none',
								logo.mode === 'top' && '-translate-y-full opacity-0',
								logo.mode === 'home' && 'translate-x-full opacity-0'
							)}
						/>
						<ArrowUp
							aria-hidden="true"
							className={cn(
								'absolute size-5 transition-[translate,opacity] duration-300 motion-reduce:transition-none',
								logo.mode !== 'top' && 'translate-y-full opacity-0'
							)}
						/>
					</a>

					{/* Desktop links — a track with one sliding selection. `relative`
					    makes this the offsetParent the pill is measured against. */}
					<ul ref={listRef} className="relative hidden items-center gap-1 md:flex">
						<span
							aria-hidden="true"
							className={cn(
								'bg-primary pointer-events-none absolute inset-y-0 rounded-lg',
								slide &&
									'ease-slide transition-[transform,width,opacity] motion-reduce:transition-none',
								pill.shown ? 'opacity-100' : 'opacity-0'
							)}
							style={{
								transform: `translateX(${pill.x}px)`,
								width: `${pill.w}px`,
								// Before the first measurement the pill is 0-wide. Setting a
								// duration without a transition-property lets CSS fall back to
								// `all`, which animates that 0 -> full width on load. Disable
								// transitions outright until the first size is committed.
								...(slide
									? { transitionDuration: `${SLIDE_MS}ms` }
									: { transitionProperty: 'none' }),
							}}
						/>
						{links.map(({ href, label }) => (
							<li key={href}>
								<a
									href={href}
									data-active={isActive(href) ? 'true' : undefined}
									aria-current={isActive(href) ? 'page' : undefined}
									// Values are [colour, padding]. The incoming label waits
									// for the pill to reach it and fades as it's covered;
									// leaving is immediate, since that direction fades toward
									// a colour that's legible anywhere.
									style={
										// Before the first measurement the active link has no
										// colour yet, so transitioning here would fade it in on
										// arrival. Same guard the pill uses for its position.
										!slide
											? { transitionDuration: '0ms' }
											: colouredHref === href
												? {
														transitionDelay: `${labelFade.delay}ms, 0ms`,
														transitionDuration: `${labelFade.duration}ms, 300ms`,
													}
												: {
														transitionDelay: '0ms, 0ms',
														transitionDuration: '160ms, 300ms',
													}
									}
									className={cn(
										// Nav links are controls, not prose — they take the
										// prominent face like the buttons beside them.
										'font-heading text-body-sm focus-visible:ring-ring/85 dark:focus-visible:ring-ring/50 relative z-10 block rounded-lg px-3 outline-none focus-visible:ring-[4px]',
										// Colour timing is derived from the pill's slide (see
										// labelTiming), so the label recolours as the pill covers it. Padding
										// keeps the bar's own 300ms so it stays in step when the nav
										// compacts.
										'[transition-property:color,padding] [transition-timing-function:ease-out,var(--ease-slide)] motion-reduce:transition-none',
										// 16px all round at rest — step 3 on our ladder, see the
										// --pad-* scale in global.css. Only the vertical padding
										// shrinks: if the links narrowed too, every label would shift
										// left and the pill would have to chase a moving width
										// mid-scroll, which read as a wobble. Holding the horizontal
										// fixed means the track's geometry is stable and only the
										// bar's height changes.
										compact ? 'py-2' : 'py-3',
										// The pill supplies the active background, so the link
										// only owns its text colour. Inactive links get no
										// background of their own — a hover fill would cover
										// the pill as it slides past.
										colouredHref === href
											? 'text-primary-foreground'
											: 'text-muted-foreground hover:text-foreground'
									)}
								>
									{label}
								</a>
							</li>
						))}
					</ul>

					<div className="ml-auto flex items-center gap-1">
						<Button
							variant="ghost"
							size={compact ? 'icon-mini' : 'icon'}
							aria-label="Search"
							onClick={() => setSearchOpen(true)}
						>
							<Search />
						</Button>

						<Button
							variant="ghost"
							size={compact ? 'icon-mini' : 'icon'}
							aria-label="Toggle theme"
							onClick={toggleTheme}
						>
							{isDark ? <Sun /> : <Moon />}
						</Button>

						{/* Fixed size: `mini` and `default` share their vertical padding,
						    so swapping between them would change the width without changing
						    the height — a sideways twitch rather than a shrink. The bar
						    still compacts via its own padding, the links and the icons. */}
						<Button variant={'outline'} onClick={() => go('/contact')}>
							Hire me
						</Button>

						{/* Mobile menu */}
						<Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
							<SheetTrigger asChild>
								<Button
									variant="ghost"
									size={compact ? 'icon-mini' : 'icon'}
									aria-label="Open menu"
									className="md:hidden"
								>
									<Menu />
								</Button>
							</SheetTrigger>
							<SheetContent side="right" className="w-64">
								<SheetHeader>
									<SheetTitle>Menu</SheetTitle>
								</SheetHeader>
								<ul className="flex flex-col gap-1 px-4">
									{links.map(({ href, label, icon: Icon }) => (
										<li key={href}>
											<a
												href={href}
												className={cn(
													'font-heading text-body-sm focus-visible:ring-ring/85 dark:focus-visible:ring-ring/50 rounded-lg outline-none focus-visible:ring-[4px] flex items-center gap-3 px-3 py-2 transition-colors',
													isActive(href)
														? 'text-label bg-primary text-primary-foreground hover:bg-primary/80'
														: 'text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
												)}
											>
												<Icon className="size-4" />
												{label}
											</a>
										</li>
									))}
								</ul>
							</SheetContent>
						</Sheet>
					</div>
				</nav>
			</header>

			<SearchDialog
				open={searchOpen}
				onOpenChange={setSearchOpen}
				onNavigate={go}
				index={searchIndex}
			/>
		</>
	);
}
