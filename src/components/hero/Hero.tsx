import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import HeroGlobe from './HeroGlobe';
import HeroGradient from './HeroGradient';
import Section from '@/components/Section';

import './hero.css';

export function Hero() {
	return (
		<Section
			id="hero"
			className="overflow-hidden"
			background={
				/*
				 * Order matters. The globe paints first and carries its own background
				 * scrim, so it gets veiled without touching anything else. The gradient
				 * paints last, over the veil — otherwise the scrim would wash out the
				 * colour wash too, which is not what it's for.
				 */
				<>
					<HeroGlobe />
					<HeroGradient />
				</>
			}
		>
			{/*
			 * Two columns: copy on the left, the globe on the right. The globe is a
			 * full-bleed background layer rather than a child, so the second column
			 * is empty — it exists to reserve the space the wireframe sits in.
			 *
			 * The copy is constrained by the column, not by its own max-width. That
			 * means line length is set by the layout rather than by each block
			 * carrying a measure of its own, so the paragraph fills whatever the
			 * column gives it.
			 *
			 * 40/60 on desktop; tablet opens the copy side to 50/50 because 40% of a
			 * 768px viewport leaves too little room for the headline; mobile stacks
			 * to a single full-width column with the globe behind the text.
			 */}
			<div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[2fr_3fr]">
				<div>
					<Badge variant="secondary" className="w-fit">
						Available for work
					</Badge>

					<h1 className="text-display title-rule-lg mt-6 text-balance">
						Brian Ressler
					</h1>

					<p className="text-body-lg text-muted-foreground mt-4 text-pretty">
						Software engineer building fast, accessible web applications.
						Placeholder copy — swap this for a real positioning statement.
					</p>

					{/*
					 * Links styled with `buttonVariants` rather than <Button asChild>.
					 * Radix's Slot needs a single React element child to merge props
					 * onto; going through buttonVariants keeps these as plain anchors,
					 * which is what a navigation link should be.
					 */}
					<div className="mt-8 flex flex-wrap gap-3">
						<a href="/projects" className={buttonVariants()}>
							View projects
						</a>
						<a href="#skills" className={buttonVariants({ variant: 'secondary' })}>
							Skills
						</a>
					</div>
				</div>
			</div>
		</Section>
	);
}

export default Hero;
