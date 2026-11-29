// Renderiza o code.html do Stitch sem rede: Tailwind v3 compilado localmente com a
// configuração do próprio HTML e fontes locais do projeto. Uso: node render.cjs <in.html> <out.html>
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const [inp,out]=process.argv.slice(2); let html=fs.readFileSync(inp,'utf8');
const m=html.match(/<script id="tailwind-config">([\s\S]*?)<\/script>/)||html.match(/<script>\s*(tailwind\.config\s*=[\s\S]*?)<\/script>/);
const tailwind={}; new Function('tailwind',m[1])(tailwind);
const dir=fs.mkdtempSync(path.join(__dirname,'tw-')); const page=path.join(dir,'page.html'); fs.writeFileSync(page,html);
const cfg={...tailwind.config,content:[page],plugins:[require('@tailwindcss/forms'),require('@tailwindcss/container-queries')]};
fs.writeFileSync(path.join(dir,'tw.config.js'),'module.exports='+JSON.stringify(cfg,(k,v)=>v)+';module.exports.plugins=[require("@tailwindcss/forms"),require("@tailwindcss/container-queries")];');
fs.writeFileSync(path.join(dir,'in.css'),'@tailwind base;@tailwind components;@tailwind utilities;');
execFileSync(path.join(__dirname,'node_modules/.bin/tailwindcss'),['-c',path.join(dir,'tw.config.js'),'-i',path.join(dir,'in.css'),'-o',path.join(dir,'out.css')],{stdio:'ignore',cwd:__dirname,env:{...process.env,NODE_PATH:path.join(__dirname,'node_modules')}});
const F='/home/claude/work2/base/codigo/node_modules';
const fonts=`@font-face{font-family:'Nunito Sans';font-weight:200 1000;src:url(file://${F}/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2) format('woff2')}
@font-face{font-family:'Material Symbols Outlined';font-weight:100 700;src:url(file://${F}/@fontsource/material-symbols-outlined/files/material-symbols-outlined-latin-400-normal.woff2) format('woff2')}
.material-symbols-outlined{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-feature-settings:'liga';font-feature-settings:'liga'}`;
html=html.replace(/<script[^>]*cdn\.tailwindcss\.com[^>]*><\/script>/g,'').replace(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>/g,'').replace(m[0],'');
html=html.replace('</head>',`<style>${fonts}\n${fs.readFileSync(path.join(dir,'out.css'),'utf8')}</style></head>`);
fs.writeFileSync(out,html); console.log('ok',out);
