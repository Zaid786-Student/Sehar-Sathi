const fs=require('fs')
const src=['Site.jsx','Journey.jsx','Interior.jsx','Map.jsx','Reader.jsx'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
fs.writeFileSync('public/guide.js',require('esbuild').transformSync(src,{loader:'jsx',format:'iife'}).code)

