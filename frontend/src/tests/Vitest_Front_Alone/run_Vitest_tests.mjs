//LANCEMENT npm run test:all

import { readdirSync, readFileSync, statSync  } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// racine du projet = 2 dossiers au-dessus de ce fichier (src/TEST/ -> racine)
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const cyan = text => `\x1b[36m${text}\x1b[0m`
const green = text => `\x1b[32m${text}\x1b[0m`
const red = text => `\x1b[31m${text}\x1b[0m`
const magenta = text => `\x1b[35m${text}\x1b[0m`

// parcourt un dossier et ses sous-dossiers, renvoie tous les fichiers .spec.ts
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

// tous les fichiers .spec.ts du dossier, dans l'ordre alphabétique
const specFiles = findSpecFiles(path.join(rootDir, 'src')).sort()
const results = []

for (const specFile of specFiles)
{
	const specPath = path.relative(rootDir, specFile)
	const content = readFileSync(specFile, 'utf8')

	// fichier testé : ligne "// @cible: ..." (sinon "non indiqué")
	const targetFile = content.match(/\/\/\s*@cible:\s*(.+)/)?.[1].trim() ?? 'non indiqué (ajouter // @cible: ... en haut du spec)'
	// fonctions testées : le nom de chaque describe('...')
	const functionNames = [...content.matchAll(/describe\(\s*['"`](.+?)['"`]/g)].map(match => match[1])

	console.log('\n' + cyan('='.repeat(70)))
	console.log(cyan(`Spec     : ${specPath}`))
	console.log(cyan(`Fichier  : ${targetFile}`))
	console.log(cyan(`Fonction : ${functionNames.join(' | ') || 'aucun describe trouvé'}`))
	console.log(cyan('='.repeat(70)))

	// lance Vitest sur ce seul fichier, depuis la racine du projet
	const run = spawnSync('npx', ['vitest', 'run', specPath], { stdio: 'inherit', cwd: rootDir })
	results.push({ specPath, ok: run.status === 0 })
}

console.log('\n' + cyan('=== RÉSUMÉ ==='))
for (const { specPath, ok } of results)
	console.log(ok ? green(`✓ ${specPath}`) : red(`✗ ${specPath}`))

// code de sortie 1 si au moins un fichier a échoué
process.exit(results.every(result => result.ok) ? 0 : 1)