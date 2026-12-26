const {chromium}=require('playwright')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
process.chdir(__dirname)
const url=p=>pathToFileURL(p).href
const assets='../prototypes/figma-assets/'
const names=['1-home','2-background','3-focus','4-notes','5-dock']
async function capture(browser,i){
  const page=await browser.newPage({viewport:{width:1280,height:800},timezoneId:'Australia/Sydney'})
  page.on('pageerror',e=>{throw e})
  await page.route('https://**',r=>r.abort())
  await page.clock.setFixedTime(new Date((i===4?'2026-03-16T':'2026-03-15T')+['20:15','21:30','23:10','23:45','06:30'][i]+':00Z'))
  const photos=['hills',1018,1036,1015,1019,1044].map((id,j)=>{
    const src=url(j?assets+id+'.jpg':'brand/hills.png')
    return {id:String(id),src,thumb:src,source:'local'}
  })
  const favs=['YouTube','Gmail','GitHub','Figma','Instagram','Notion'].map((name,k)=>{
    const site=['youtube.com','mail.google.com','github.com','figma.com','instagram.com','notion.so'][k]
    return {name,url:'https://'+site,icon:url(assets+'fav-'+site+'.png')}
  })
  const items=[
    {t:'**Weekend in Kyoto**',k:false},
    {t:'Meet at Kyoto Station at 8. Bring the film camera.',k:false},
    {t:'Book bikes for Saturday',k:true},
    {t:'Pick up two rolls of Portra',k:true},
    {t:'Along the river',k:false,g:true,o:true},
    {t:'Coffee at **Weekenders**',k:false,c:true},
    {t:'Walk to the stepping stones at sunset',k:false,c:true},
    {t:'Reserve train seats',k:true,d:true},
    {t:'',k:false}]
  await page.addInitScript(state=>{
    window.__lumenPreset=state
    window.chrome ??= {}; window.chrome.runtime={sendMessage:async()=>{}}
  },{
    favs,layout:['dock','dock','editorial','editorial','dock'][i],
    bg:{mode:i===3?'color':'photo',color:'#ece5d8',photos,cur:[0,0,1,0,3][i],dim:[.09,.18,.42,0,.24][i]},
    clock:{font:['serif','serif','sans','serif','dot'][i],zone2:i===3,h24:i===4},
    notes:{items,open:i===3},search:{show:i!==2},dock:{pos:i===4?'center':'bottom'}
  })
  await page.goto(url('../extension/index.html'))
  if(i===1)await page.evaluate(()=>openSettings('Background'))
  if(i===2)await page.evaluate(()=>{const t=tStart('pomo');tPut({...t,end:t.end-212000});toggleFocus(true)})
  await page.evaluate(()=>{document.activeElement.blur();return document.fonts.ready})
  await page.waitForTimeout(650)
  await page.screenshot({path:'screenshots/'+names[i]+'.png',caret:'hide'})
  if(i===1){
    for(const [width,height] of [[1280,800],[900,660],[960,540],[680,700]]){
      await page.setViewportSize({width,height})
      const ok=await page.evaluate(()=>{
        const nav=document.querySelector('.sbar')
        return nav.scrollHeight<=nav.clientHeight+1 && document.querySelectorAll('.nav').length===9
      })
      if(!ok)throw Error('Check Settings at '+width+'x'+height)
    }
  }
  await page.close()
}

async function exportBrand(browser) {
  const page=await browser.newPage()
  await page.goto(url('brand-board.html'))
  const read=name=>fs.readFileSync('brand/'+name+'.svg','utf8').trim()
  const ink='#17211a', lime='#e0fa86'
  const icon=read('mark-ink').replace('0 0 100 100','-11 -11 122 122')
    .replace('</title>',`</title><rect x="-11" y="-11" width="122" height="122" rx="28" fill="${lime}"/>`)
  fs.writeFileSync('brand/icon.svg',icon)
  const layer=(svg,w)=>`<div style="width:${w}px">${svg}</div>`
  async function png(path,width,height,html,background='transparent'){
    await page.setViewportSize({width,height})
    await page.setContent(`<!doctype html><style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:${background};color:${ink}}svg,img{display:block;width:100%}</style>${html}`)
    await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));await document.fonts.ready})
    await page.screenshot({path,omitBackground:background==='transparent'})
  }
  for(const size of [16,32,48,128,512]){
    const file=size===512?'icon512.png':'../extension/icons/icon'+size+'.png'
    await png(file,size,size,layer(icon,size>=128?size*108/128:size))
  }
  fs.copyFileSync('../extension/icons/icon32.png','../prototypes/icons/icon32.png')
  for(const tone of ['ink','lime','white']){
    await png('brand/logo-'+tone+'.png',1890,396,layer(read('logo-'+tone),1890))
  }
  await png('brand/avatar.png',1024,1024,layer(read('mark-ink'),680),lime)
  const hills='url("brand/hills.png") center 50% / cover'
  await png('promo-440x280.png',440,280,layer(read('logo-ink'),320),lime)
  await png('promo-1400x560.png',1400,560,`<div style="width:1030px">${layer(read('logo-lime'),615)}</div>`,hills)
  await png('brand/social.png',1200,630,`<div style="width:1000px">${layer(read('logo-lime'),560)}</div>`,hills)
  await png('brand/banner.png',1500,500,`<div style="width:1270px">${layer(read('logo-lime'),558)}</div>`,hills)
  await page.close()
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME})
  try {
    await exportBrand(browser)
    await Promise.all(names.map((_,i)=>capture(browser,i)))
    const page=await browser.newPage({viewport:{width:1440,height:1000}})
    await page.goto(url('brand-board.html'))
    await page.evaluate(async()=>{await Promise.all([...document.images].map(img=>img.decode()));await document.fonts.ready})
    await page.screenshot({path:'brand/overview.png',fullPage:true})
  } finally {await browser.close()}
}
main()
