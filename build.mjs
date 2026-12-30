import fs from 'node:fs'
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const assets=Object.fromEntries(fs.readdirSync('web').map(f=>['/'+f,fs.readFileSync('web/'+f,'base64')]))
fs.writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+fs.readFileSync('worker.mjs','utf8'))
