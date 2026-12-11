import {build} from 'esbuild'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'

const offline=process.argv.includes('--offline')
const page=readFileSync('index.html','utf8')
const src=await build({
 entryPoints:['main.js'],bundle:true,format:'iife',define:{DEV:'false'},
 minify:true,write:false,legalComments:'inline'
})
const license=readFileSync('THREE-LICENSE.txt','utf8')
let scripts='/* '+license+' */\n'
if(offline){
 const data={}
 for(const f of readdirSync('docs/assets').sort()){
  const type=f.endsWith('.webp')?'image/webp':f.endsWith('.mp3')?'audio/mpeg':null
  if(type)data[f]='data:'+type+';base64,'+readFileSync('docs/assets/'+f).toString('base64')
 }
 scripts+='window._files='+JSON.stringify(data)+';\n'
}
scripts+=src.outputFiles[0].text
const dest=offline?'Route-217-Play.html':'docs/index.html'
writeFileSync(dest,page.replace('<script src="bundle.js"></script>',()=>'<script>'+scripts+'</script>'))
console.log('Built '+dest)
