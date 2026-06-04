import remarkMath from 'remark-math';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeKatexSvelte from 'rehype-katex-svelte';
import rehypeSlug from 'rehype-slug';
import rehypeDocCalloutsImpl from '../remark/rehypeDocCallouts.js';
import rehypeDocsBaseImpl from '../remark/rehypeDocsBase.js';
import createWikiLinks from '../remark/wikiLinks.js';
import escapeWikilinkPipesFactory from '../remark/escapeWikilinkPipes.js';
import remarkDocImagesImpl from '../remark/remarkDocImages.js';
import 'katex/contrib/mhchem';

export const escapeWikilinkPipes = escapeWikilinkPipesFactory;
export { createWikiLinks };
export const rehypeDocCallouts = rehypeDocCalloutsImpl;
export const rehypeDocsBase = rehypeDocsBaseImpl;
export const remarkDocImages = remarkDocImagesImpl;

export type BuildMdsvexOptions = {
	/** Absolute path to a Svelte file used as mdsvex layout (wraps every doc). */
	layout: string;
	/** Docs source root — passed to wikiLinks for path resolution. */
	docsDir: string;
	/** First-level dirs to ignore — passed to wikiLinks. */
	ignore: string[];
	/** URL prefix for resolved wiki links. Default '/docs'. */
	baseUrl?: string;
	/** If set, wikiLinks persists link-graph.json here on each transform (build-time only). */
	linkGraphOutput?: string;
	extraRemarkPlugins?: unknown[];
	extraRehypePlugins?: unknown[];
};

export const buildMdsvexConfig = (opts: BuildMdsvexOptions) => ({
	extensions: ['.svx', '.md'],
	remarkPlugins: [
		remarkMath,
		remarkDocImagesImpl,
		() =>
			createWikiLinks({
				docsDir: opts.docsDir,
				ignore: opts.ignore,
				baseUrl: opts.baseUrl ?? '/docs',
				linkGraphOutput: opts.linkGraphOutput
			}),
		...(opts.extraRemarkPlugins ?? [])
	],
	rehypePlugins: [
		rehypeKatexSvelte,
		rehypeSlug,
		[
			rehypeAutolinkHeadings,
			{ behavior: 'wrap', properties: { className: ['heading-anchor'] } }
		],
		rehypeDocsBaseImpl,
		rehypeDocCalloutsImpl,
		...(opts.extraRehypePlugins ?? [])
	],
	layout: { _: opts.layout },
	smartypants: { dashes: 'oldschool', quotes: false },
	// Emit highlighted code as plain HTML rather than mdsvex's default
	// `{@html `...`}` wrapper. That wrapper is a JS template literal, and
	// mdsvex does not escape bare backslashes inside it — so code fences
	// containing backslashes (e.g. `sed 's/\(x\)/\1/'`, escaped shell quotes,
	// Windows paths) either fail to compile ("Bad escape sequence in untagged
	// template literal") or silently lose their backslashes. Disabling
	// `optimise` keeps the default Prism highlighter while routing through the
	// non-template-literal output path, where backslashes are literal text.
	highlight: { optimise: false }
});
