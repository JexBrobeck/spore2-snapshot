const {chromium}=require('playwright')
;(async()=>{const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:430,height:932},isMobile:true,hasTouch:true});await p.goto(require('url').pathToFileURL(process.argv[2]).href);for(const width of [430,390,932]){await p.setViewportSize({width,height:width===932?430:width===430?932:844});await p.waitForTimeout(300);console.log(width,await p.evaluate(()=>{
let attempts=0,bad=[]
for(const btn of document.querySelectorAll('nav button')){
btn.click()
for(const a of [0,45,90,135,180]){
const t=document.querySelector('input');t.value=a;t.dispatchEvent(new Event('input'))
for(const c of document.querySelectorAll('article:not([hidden]) canvas')){
const gl=c.getContext('webgl2'),w=c.width,h=c.height,d=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,d)
let hits=0,touch=false
for(let j=3;j<d.length;j+=4)if(d[j]){hits++;const k=(j-3)/4;if(k<w||k>=w*(h-1)||k%w===0||k%w===w-1)touch=true}
attempts++;if(touch||!hits)bad.push([btn.textContent,w,h,a,hits])
}}}
if(bad.length||document.body.scrollWidth>innerWidth)throw Error(JSON.stringify(bad));return {attempts,bad,overflow:document.body.scrollWidth>innerWidth}
}))}
}finally{await b.close()}})()
