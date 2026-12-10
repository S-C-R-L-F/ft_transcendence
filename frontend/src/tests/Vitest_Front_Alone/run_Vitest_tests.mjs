// Run npm run test:all

import { readdirSync, readFileSync, statSync  } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// Project root: two directories above this file (src/TEST/ -> root)
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const cyan = text => `\x1b[36m${text}\x1b[0m`
const green = text => `\x1b[32m${text}\x1b[0m`
const red = text => `\x1b[31m${text}\x1b[0m`

// Traverse a directory and its subdirectories, returning all .spec.ts files
function findSpecFiles(directory)
{
	let found = []
	for (const entry of readdirSync(directory))
	{
		if (entry === 'node_modules')
			continue
		const fullPath = path.join(directory, entry)
		if (statSync(fullPath).isDirectory())
			found = found.concat(findSpecFiles(fullPath))
		else if (entry.endsWith('.spec.ts'))
			found.push(fullPath)
	}
	return found
}

// All .spec.ts files in the directory, sorted alphabetically
const specFiles = findSpecFiles(path.join(rootDir, 'src')).sort()
const results = []

for (const specFile of specFiles)
{
	const specPath = path.relative(rootDir, specFile)
	const content = readFileSync(specFile, 'utf8')

	// Tested file: the "// @cible: ..." line (otherwise "not specified")
	const targetFile = content.match(/\/\/\s*@cible:\s*(.+)/)?.[1].trim() ?? 'non indiqué (ajouter // @cible: ... en haut du spec)'
	// Tested functions: the name of each describe('...')
	const functionNames = [...content.matchAll(/describe\(\s*['"`](.+?)['"`]/g)].map(match => match[1])

	console.log('\n' + cyan('='.repeat(70)))
	console.log(cyan(`Spec     : ${specPath}`))
	console.log(cyan(`Fichier  : ${targetFile}`))
	console.log(cyan(`Fonction : ${functionNames.join(' | ') || 'aucun describe trouvé'}`))
	console.log(cyan('='.repeat(70)))

	// Run Vitest on this file only, from the project root
	const run = spawnSync('npx', ['vitest', 'run', specPath], { stdio: 'inherit', cwd: rootDir })
	results.push({ specPath, ok: run.status === 0 })
}

console.log('\n' + cyan('=== RÉSUMÉ ==='))
for (const { specPath, ok } of results)
	console.log(ok ? green(`✓ ${specPath}`) : red(`✗ ${specPath}`))

// Exit code 1 if at least one file failed
process.exit(results.every(result => result.ok) ? 0 : 1)