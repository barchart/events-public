import fs from 'node:fs';
import path from 'node:path';

import esbuild from 'esbuild';

const watch = process.argv.includes('--watch');

const builds = [
	{
		entryPoint: 'example/browser/js/startup.event.vue.js',
		outfile: 'example/browser/example.event.js'
	},
	{
		entryPoint: 'example/browser/js/startup.report.vue.js',
		outfile: 'example/browser/example.report.js'
	}
];

const commonOptions = {
	bundle: true,
	format: 'iife',
	legalComments: 'eof',
	logLevel: 'info',
	platform: 'browser',
	target: 'es2017'
};

function optionsFor(build) {
	return Object.assign({}, commonOptions, {
		entryPoints: [ path.resolve(import.meta.dirname, '..', build.entryPoint) ],
		outfile: path.resolve(import.meta.dirname, '..', build.outfile),
		plugins: [ cleanOutputPlugin(build) ]
	});
}

function cleanOutput(build) {
	const file = path.resolve(import.meta.dirname, '..', build.outfile);
	const original = fs.readFileSync(file, 'utf8');
	const updated = original.replace(/[ \t]+$/gm, '');

	if (updated !== original) {
		fs.writeFileSync(file, updated);
	}
}

function cleanOutputPlugin(build) {
	return {
		name: 'clean-output',
		setup(buildContext) {
			buildContext.onEnd((result) => {
				if (result.errors.length === 0) {
					cleanOutput(build);
				}
			});
		}
	};
}

async function buildOnce() {
	await Promise.all(builds.map((build) => esbuild.build(optionsFor(build))));
}

async function watchBuilds() {
	const contexts = await Promise.all(builds.map((build) => esbuild.context(optionsFor(build))));

	await Promise.all(contexts.map((context) => context.watch()));

	console.log('Watching example bundles...');
}

async function main() {
	try {
		if (watch) {
			await watchBuilds();
		} else {
			await buildOnce();
		}
	} catch (error) {
		console.error(error);

		process.exit(1);
	}
}

main();
