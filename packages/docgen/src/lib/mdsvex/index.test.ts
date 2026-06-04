import test from 'node:test';
import assert from 'node:assert/strict';
import { compile as mdsvexCompile } from 'mdsvex';
import { compile as svelteCompile } from 'svelte/compiler';

import { buildMdsvexConfig } from './index';

const config = buildMdsvexConfig({
	layout: '/tmp/docgen-test-layout.svelte',
	docsDir: '/tmp/docgen-test-docs',
	ignore: []
});

/**
 * Compile a markdown string with the docgen highlight settings only.
 *
 * We deliberately bypass the layout/wikilinks plugins here so the test stays
 * focused on how fenced code is emitted — the part that interacts with the
 * Svelte compiler.
 */
async function compileMarkdown(markdown: string): Promise<string> {
	const result = await mdsvexCompile(markdown, {
		extensions: config.extensions,
		highlight: config.highlight
	} as Parameters<typeof mdsvexCompile>[1]);
	return result?.code ?? '';
}

// Real-world bash snippets that contain backslashes. The octal-looking `\1`
// back-reference is the one that hard-fails ("Bad escape sequence in untagged
// template literal"); the escaped quotes / Windows path silently lose their
// backslashes when wrapped in a `{@html `...`}` template literal.
const BACKSLASH_SNIPPETS: Record<string, string> = {
	'escaped quotes': 'echo "hello \\"world\\""',
	'sed octal backref': "sed 's/\\(foo\\)/\\1/g'",
	'grep regex classes': 'grep -E "\\d+\\w*\\b" file.txt',
	'printf newline': 'printf "%s\\n" "$VAR"',
	'windows path': 'cd C:\\Users\\me\\bin'
};

for (const [name, snippet] of Object.entries(BACKSLASH_SNIPPETS)) {
	test(`bash fence with backslashes (${name}) survives the Svelte compiler`, async () => {
		const code = await compileMarkdown('```bash\n' + snippet + '\n```');

		assert.doesNotThrow(
			() => svelteCompile(code, { generate: 'server' }),
			`Svelte failed to compile highlighted output for: ${snippet}`
		);
	});
}

test('highlighted code fences are not wrapped in {@html} template literals', async () => {
	// The `{@html `...`}` wrapper is what mangles backslashes; avoiding it is the fix.
	const code = await compileMarkdown("```bash\nsed 's/\\1/x/'\n```");

	assert.doesNotMatch(code, /\{@html/);
});

test('backslashes inside code fences are preserved verbatim', async () => {
	const code = await compileMarkdown("```bash\nsed 's/\\(foo\\)/\\1/g'\n```");

	assert.match(code, /s\/\\\(foo\\\)\/\\1\/g/);
});
