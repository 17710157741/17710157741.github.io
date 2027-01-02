// The journal remembers one print per subject. The album is a separate,
// chronological roll including free shots and retakes. Keep full-size PNGs
// out of localStorage and load only one original when browsing the roll.
const gallery=(()=>{
 const $=find,panel=$('film'),pageSize=9
 const images='originals',index='catalog'
 let database=null,items=[],page=0,current=null,viewId=0,folder=null,accessible=true
 const pad=n=>String(n).padStart(2,'0')
 const dateOf=t=>{const d=new Date(t);return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate())}
 function blobOf(url){
  const [type,data]=url.split(',')
  const binary=atob(data),bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  return new Blob([bytes],{type:type.slice(5,-7)})
 }
 function connect(){
  if(!database)database=new Promise((resolve,reject)=>{
   const open=indexedDB.open('painted-realm.photos',1)
   open.onupgradeneeded=()=>{
    open.result.createObjectStore(index,{keyPath:'id'})
    open.result.createObjectStore(images)
   }
   open.onsuccess=()=>{open.result.onversionchange=()=>open.result.close();resolve(open.result)}
   open.onblocked=open.onerror=()=>reject(Error('Album unavailable'))
  })
  return database
 }
 async function transaction(mode,work){
  const db=await connect()
  return new Promise((resolve,reject)=>{
   const tx=db.transaction([index,images],mode)
   tx.onabort=tx.onerror=()=>reject(tx.error)
   const result=work(tx.objectStore(index),tx.objectStore(images))
   tx.oncomplete=()=>resolve(result?.result)
  })
 }
 function photoFile(data,item){
  const ext=data.type.split('/')[1]
  return new File([data],'画境-'+item.name+'-'+item.id+'.'+ext,{type:data.type,lastModified:item.time})
 }
 async function write(dir,file){
  const handle=await dir.getFileHandle(file.name,{create:true})
  const stream=await handle.createWritable()
  try{await stream.write(file);await stream.close()}catch(e){try{await stream.abort()}catch{}throw e}
 }
 function releaseView(){
  viewId++
  if(current?.objectURL)URL.revokeObjectURL(current.objectURL)
  current=null
  $('deleteCheck').hidden=true
  $('saveState').textContent=''
  $('exposure').removeAttribute('src')
 }
 function section(id){
  releaseView()
  for(const name of ['shotList','photoShelf','printShot'])$(name).hidden=name!==id
  for(const tab of $('filmTabs').children)tab.setAttribute('aria-pressed',tab.id===id)
  panel.scrollTop=0
 }
 function show(){if(!panel.open)panel.showModal();panel.scrollTop=0}
 function folderLabel(){
  const button=$('photoDir')
  button.hidden=typeof window.showDirectoryPicker!=='function'
  button.textContent=folder?'停止自动保存到文件夹':'自动存到文件夹'
  button.classList.toggle('active',!!folder)
 }
 function help(message){
  $('shelfHelp').textContent=message||(!accessible?'无法读取相册，请检查浏览器存储设置。':
   folder?'本次打开游戏期间，新照片也会自动保存到「'+(folder.name||'已选文件夹')+'」。':
   !items.length?'还没有照片。返回取景，按下快门，即可把照片收进这里。':
   '照片保存在当前浏览器。清理网站数据会移除相册，喜欢的照片请另存原图。')
 }
 $('photoDir').onclick=async()=>{
  if(folder){folder=null;folderLabel();help();return}
  try{
   folder=await window.showDirectoryPicker({id:'painted-realm',mode:'readwrite',startIn:'pictures'})
   folderLabel();help()
  }catch(e){if(e.name!=='AbortError')help('未获得写入权限。可选择图片下的子文件夹，或逐张下载。')}
 }
 function render(){
  const filter=$('sortAlbum').value
  const sorted=items.filter(o=>!filter||(filter==='fav'?o.favorite:o.season===filter))
  const pages=Math.ceil(sorted.length/pageSize)
  page=Math.min(page,Math.max(0,pages-1))
  $('rollCount').textContent=sorted.length+' 张'
  const grid=$('shelfGrid')
  grid.replaceChildren()
  sorted.slice(page*pageSize,page*pageSize+pageSize).forEach((item,i)=>{
   const b=document.createElement('button')
   b.innerHTML='<img alt=""><strong></strong><small></small>'+(item.favorite?'<i>★</i>':'')
   b.firstChild.src=item.thumb
   b.querySelector('strong').textContent=item.name
   b.querySelector('small').textContent=item.season+' · '+item.hour+'　'+dateOf(item.time)
   b.onclick=()=>inspect(sorted,i+page*pageSize)
   grid.append(b)
  })
  $('shelfPaging').hidden=pages<2
  $('galleryPage').textContent=(page+1)+' / '+pages
  $('galleryBack').disabled=page===0
  $('galleryMore').disabled=page+1>=pages
  help(items.length&&!sorted.length?'这里暂时没有照片，换个筛选条件看看。':'')
 }
 $('galleryBack').onclick=()=>{page--;render();panel.scrollTop=0}
 $('galleryMore').onclick=()=>{page++;render();panel.scrollTop=0}
 $('sortAlbum').onchange=()=>{page=0;render()}
 async function open(reset=true){
  section('photoShelf');keys={};release()
  if(reset){page=0;$('sortAlbum').value=''}
  $('filmTitle').textContent='我的相册'
  $('shelfGrid').replaceChildren()
  $('shelfPaging').hidden=true
  $('shelfHelp').textContent='正在读取照片…'
  $('rollCount').textContent=''
  const stamp=viewId
  folderLabel();show()
  try{
   const records=await transaction('readonly',a=>a.getAll())
   if(stamp!==viewId)return
   accessible=true
   items=records.sort((a,b)=>b.time-a.time)
  }catch{if(stamp!==viewId)return;accessible=false;items=[]}
  render()
 }
 function actions(item,url,data,fromShelf){
  const file=photoFile(data,item)
  current={item,file,objectURL:fromShelf?url:null}
  const share=$('shareShot'),download=$('saveShot')
  share.hidden=true
  try{share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
  share.textContent=navigator.maxTouchPoints?'保存 / 分享':'分享照片'
  share.onclick=async()=>{
   try{await navigator.share({files:[file]})}
   catch(e){if(e.name!=='AbortError'&&current?.file===file)$('saveState').textContent='分享未完成，可以下载图片或长按照片保存。'}
  }
  $('exposure').src=url
  download.textContent=data.type==='image/png'?'下载原图':'下载照片'
  download.onclick=()=>{
   const a=document.createElement('a')
   a.href=url;a.download=file.name;a.click()
  }
  $('favoritePhoto').hidden=$('deletePhoto').hidden=!fromShelf
  $('toRoll').hidden=fromShelf
  $('nextPhoto').hidden=$('previousPhoto').hidden=true
  $('saveState').textContent=fromShelf&&navigator.maxTouchPoints?'可长按照片或使用系统分享菜单保存图片。':''
 }
 async function inspect(list,i){
  section('printShot')
  const item=list[i],stamp=viewId
  page=Math.floor(i/pageSize)
  $('filmTitle').textContent=item.name
  $('rollCount').textContent=(i+1)+' / '+list.length
  $('photoStory').textContent='正在读取照片…'
  $('printShot').querySelector('footer').hidden=true
  $('nextPhoto').hidden=$('previousPhoto').hidden=true
  try{
   const data=await transaction('readonly',(a,b)=>b.get(item.id))
   if(stamp!==viewId)return
   if(!data)throw Error()
   actions(item,URL.createObjectURL(data),data,true)
  }catch{if(stamp===viewId)$('photoStory').textContent='无法读取这张照片，请重新打开相册。';return}
  $('printShot').querySelector('footer').hidden=false
  $('photoStory').textContent=[dateOf(item.time),item.season+' · '+item.hour,item.place,item.size].join('　')
  $('previousPhoto').hidden=i===0
  $('nextPhoto').hidden=i>=list.length-1
  $('previousPhoto').onclick=()=>inspect(list,i-1)
  $('nextPhoto').onclick=()=>inspect(list,i+1)
  const star=$('favoritePhoto')
  star.setAttribute('aria-pressed',item.favorite)
  star.textContent=item.favorite?'★ 已收藏':'☆ 收藏'
  star.onclick=async()=>{
   const fav=!item.favorite
   try{
    await transaction('readwrite',a=>a.put({...item,favorite:fav}))
    item.favorite=fav
    if(stamp===viewId){star.setAttribute('aria-pressed',fav);star.textContent=fav?'★ 已收藏':'☆ 收藏'}
   }catch{if(stamp===viewId)$('saveState').textContent='未能更新收藏。'}
  }
  $('deletePhoto').onclick=()=>{$('deleteCheck').hidden=false;$('keepPhoto').focus()}
  $('keepPhoto').onclick=()=>$('deleteCheck').hidden=true
  $('erasePhoto').onclick=async()=>{
   try{
    await transaction('readwrite',(a,b)=>{a.delete(item.id);b.delete(item.id)})
    if(stamp===viewId)open(false)
   }catch{if(stamp===viewId)$('saveState').textContent='未能删除照片。'}
  }
 }
 function preview(url,name){
  section('printShot')
  $('printShot').querySelector('footer').hidden=false
  const time=Date.now(),item={name,time,id:time+'-'+Math.random().toString(36).slice(2,9)}
  actions(item,url,blobOf(url),false)
 }
 async function storePicture(place){
  const stamp=viewId,{item,file}=current,dir=folder
  const paper=renderer.domElement,c=document.createElement('canvas'),s=Math.min(1,418/Math.max(paper.width,paper.height))
  c.width=Math.max(1,Math.round(paper.width*s));c.height=Math.max(1,Math.round(paper.height*s))
  c.getContext('2d').drawImage(paper,0,0,c.width,c.height)
  Object.assign(item,{thumb:c.toDataURL('image/webp',.81),season:almanac.name,hour:almanac.hour,place,
   size:paper.width+' × '+paper.height,favorite:false})
  $('saveState').textContent='正在保存原图…'
  const [saved,copy]=await Promise.allSettled([
   transaction('readwrite',(a,b)=>{a.add(item);b.add(file,item.id)}),
   dir?write(dir,file):Promise.resolve()
  ])
  if(stamp!==viewId)return
  let note=saved.status==='fulfilled'?'原图已存入我的相册':'相册写入失败，请下载原图'
  if(dir)note+=copy.status==='fulfilled'?' · 已写入「'+(dir.name||'已选文件夹')+'」':' · 文件夹写入失败'
  else if(navigator.maxTouchPoints)note+=$('shareShot').hidden?' · 可长按图片保存':' · 在系统分享菜单中选择保存图片'
  $('saveState').textContent=note
 }
 function key(e){
  if(!panel.open||!current?.objectURL)return
  const target=e.key==='ArrowRight'?'nextPhoto':e.key==='ArrowLeft'?'previousPhoto':''
  if(target&&$(target).hidden===false&&$('deleteCheck').hidden){e.preventDefault();$(target).click()}
 }
 $('myPhotos').onclick=()=>open()
 return {section,open,releaseView,preview,storePicture,key}
})()
