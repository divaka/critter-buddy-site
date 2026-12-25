// 從小怪獸 mod 拿技能樹資料（等級、三條重點）寫成 site/skills/data.js；重考或改分支後跑一次：node scripts/sync-skills.mjs
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const src = `${homedir()}/.claude/mods/board-critter-term/hooks/skilltree.ts`
const js = execFileSync('npx', ['esbuild', src, '--bundle', '--format=esm'], { encoding: 'utf8', maxBuffer: 1e8 })
const { skillData } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`)
const d = skillData()
writeFileSync(fileURLToPath(new URL('../site/skills/data.js', import.meta.url)), `// 自動產生，不要手改（scripts/sync-skills.mjs）\nexport default ${JSON.stringify(d, null, 1)}\n`)
console.log(`已同步 ${d.branches.reduce((n, b) => n + b.nodes.length, 0)} 顆技能`)
