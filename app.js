document.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id)
  const app = $('app'), modal = $('modal')
  const types = ['실시간 투표','워드클라우드','속도전 퀴즈','익명 질문']
  const colors = ['#5af1de','#ad97ff','#ff85c8','#78baff','#ffba72','#ee94ff']
  const brand = '<div class="brand"><i></i>파동</div>'
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;')
  const btn = (a,t,c='',off=false) =>
    `<button type="button" data-a="${a}" class="${c}" ${off?'disabled':''}>${t}</button>`
  const stack = html => `<div class="stack">${html}</div>`
  const row = html => `<div class="row">${html}</div>`
  const gap = '<div class="grow"></div>'
  const tone = i => `style="--tone:${colors[i%6]}"`
  const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  const me = uid(), key = 'wave.deck.1'
  const slide = (t=0,q='새 질문',opts=['선택지 1','선택지 2']) =>
    ({t,q,opts,multi:false,limit:3,correct:0,sec:30})
  let deck = [
    slide(0,'오늘의 기분은 어떤가요?',['설레요','편안해요','궁금해요','피곤해요']),
    slide(1,'오늘 가장 기대하는 것은?'),
    slide(2,'빛의 삼원색 중 하나는 무엇일까요?',['빨강','노랑','주황','보라']),
    slide(3,'궁금한 점을 자유롭게 남겨 주세요.')
  ]
  let pos=0, mode='edit', code='', link='', online=false, sim=false, rev=0
  let peer, wire, rounds, view, target, nick, retry, notice, deadline, busy=false
  const clients=new Map(), names=new Map()
  const cur=()=>deck[pos], result=()=>rounds[pos]
  const fresh=()=>({answers:new Map(),questions:[],end:0})
  const remaining=()=>Math.max(0,result().end-Date.now())
  function toast(s){
    $('toast').textContent=s
    clearTimeout(notice)
    notice=setTimeout(()=>$('toast').textContent='',3500)
  }
  try {
    const stored=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(stored)&&stored.length&&stored.every(s=>s&&types[s.t]&&
      typeof s.q==='string'&&Array.isArray(s.opts)&&s.opts.length>=2&&s.opts.length<=6))
      deck=stored
  } catch { toast('저장된 발표를 읽지 못했습니다.') }
  function save(){
    try { localStorage.setItem(key,JSON.stringify(deck)); $('saved').textContent='자동 저장됨' }
    catch { $('saved').textContent='저장 실패 · 브라우저 설정을 확인하세요' }
  }
  function edit(){
    mode='edit'
    const s=cur(), n=s.opts.length
    const select=(id,list,v)=>`<select id="${id}">${list.map((x,i)=>
      `<option value="${i}" ${v===i?'selected':''}>${esc(x)}</option>`).join('')}</select>`
    const number=(id,title,max)=>`<label>${title}<input id="${id}" type="number"
      min="1" max="${max}" value="${s[id]}"></label>`
    app.innerHTML=`<header>${brand}<small id="saved"></small>${gap}
      ${btn('join','코드로 참여')}${btn('start','▶ 발표 시작','primary')}</header>
      <div class="grid">
      <aside class="stack">
        ${row(`<b>슬라이드 · ${deck.length}</b>${gap}`)}
        <div class="stack slides">${deck.map((d,i)=>`<button data-a="go${i}" ${tone(d.t)}
          class="slide ${pos===i?'active':''}"><b class="num">${i+1}</b>
          <span><small class="badge">${types[d.t]}</small><br>${esc(d.q)}</span></button>`).join('')}</div>
        ${btn('add','＋ 슬라이드 추가')}
      </aside>
      <section class="card stack">
        ${row(`<h2>질문 편집</h2>${gap}${btn('up','↑ 위','',!pos)}${btn('down','↓ 아래','',pos===deck.length-1)}`)}
        <label>참여 방식${select('t',types,s.t)}</label>
        <label>질문<textarea id="q" rows="2" maxlength="180">${esc(s.q)}</textarea></label>
        ${s.t===1?number('limit','한 사람당 최대 단어 수',30):s.t===3?
          '<p class="dim">한 사람당 질문 하나를 작성하고 다른 질문마다 한 번씩 추천할 수 있어요.</p>':
          s.opts.map((o,i)=>row(`<b class="badge" ${tone(i)}>${i+1}</b>
          <input class="grow" aria-label="선택지 ${i+1}" data-i="${i}" maxlength="70" value="${esc(o)}">
          ${btn('del'+i,'삭제','',n<=2)}`)).join('')+btn('option','＋ 선택지 추가','',n>=6)+
          (s.t===0?`<label class="row"><input id="multi" type="checkbox" ${s.multi?'checked':''}>복수 선택 허용</label>`:
          `<label>정답 번호${select('correct',s.opts.map((_,i)=>i+1+'번'),s.correct)}</label>${number('sec','제한 시간(초)',600)}`)}
        ${row(btn('dup','슬라이드 복제')+gap+btn('remove','슬라이드 삭제'))}
      </section>
      <aside class="card stack preview">
        ${row('<b>미리보기</b>'+gap+'<small>예시 결과</small>')}
        <div id="preview"></div>${btn('demo','가상 참여자 5명 시뮬레이션')}
      </aside></div>`
    preview()
    save()
    document.querySelector('.slide.active').scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function preview(){
    const s=cur()
    $('preview').innerHTML=`<span class="badge" ${tone(s.t)}>${types[s.t]}</span>
      <h2>${esc(s.q)}</h2>`+chart(s,[
      s.opts.map((x,i)=>[x,[7,4,6,3,5,2][i]]),
      [['대화',5],['도전',3],['재미',4],['만남',2],['성장',1]],
      [['하늘',980],['바다',850],['노을',720]],
      [['다음 모임은 언제인가요?',5],['자료를 받을 수 있나요?',3]]
    ][s.t])
  }
  app.oninput=e=>{
    if(mode!=='edit') return
    const el=e.target, k=el.id, s=cur()
    if(k==='q') s.q=el.value
    else if(el.dataset.i!==undefined) s.opts[+el.dataset.i]=el.value
    else if(k==='multi') s.multi=el.checked
    else if(k==='t'){ s.t=+el.value; edit(); return }
    else if(k) s[k]=Math.max(+el.min||0,Math.min(+el.max||600,Math.floor(+el.value)||0))
    document.querySelector('.slide.active span').innerHTML=
      `<small class="badge">${types[s.t]}</small><br>${esc(s.q)}`
    save()
    preview()
  }
  app.onchange=e=>{
    if(mode==='edit'&&e.target.type==='number') e.target.value=cur()[e.target.id]
  }
  function rows(s,r){
    const a=Array.from(r.answers.values())
    if(!s.t) return s.opts.map((o,i)=>[o,a.filter(v=>v.includes(i)).length])
    let list
    if(s.t===1){
      const counts=new Map()
      a.flat().forEach(w=>counts.set(w,(counts.get(w)||0)+1))
      list=Array.from(counts)
    } else if(s.t===2) list=a.map(v=>[v.name,v.score])
    else list=r.questions.map(v=>[v.text,v.likes.size])
    return list.sort((a,b)=>b[1]-a[1])
  }
  function chart(s,list){
    const max=Math.max(1,...list.map(v=>v[1]))
    if(!list.length) return '<p class="dim center">첫 응답을 기다리고 있어요.</p>'
    if(s.t===1) return `<div class="row cloud">${list.map(([w,n],i)=>
      `<b style="--tone:${colors[i%6]};font-size:${.8+1.45*n/max}em">${esc(w)}<sup> ${n}</sup></b>`).join('')}</div>`
    return stack(list.map(([w,n],i)=>`<div class="item ${s.t?'rank':''}" ${tone(i)}>
      ${row(`<b class="grow">${s.t===2?i+1+'위 · ':''}${esc(w)}</b>
        <span class="badge">${s.t===3?'♥ ':''}${n}${['표','','점',''][s.t]}</span>`)}
      ${s.t?'':`<div class="bar"><i style="width:${100*n/max}%"></i></div>`}</div>`).join(''))
  }
  function qr(id){
    const el=$(id)
    el.replaceChildren()
    try {
      new QRCode(el,{text:link,width:228,height:228,correctLevel:QRCode.CorrectLevel.M})
    } catch { el.textContent='큐알 코드 사용 불가' }
  }
  function host(){
    const s=cur()
    app.innerHTML=`<header>${brand}<small id="status"></small>
      <button id="mini" class="qr" aria-label="큐알 코드 확대" data-a="share"></button>
      <button class="code accent" data-a="share">입장 ${code}</button>
      <a class="link" href="${link}" target="_blank" rel="noopener">${esc(link)}</a>
      ${btn('share','공유')}${gap}<b id="people"></b>${btn('stop','발표 종료')}</header>
      <section class="card stack stage">
        <b class="badge" ${tone(s.t)}>${pos+1} / ${deck.length}　${types[s.t]}</b>
        <h1>${esc(s.q)}</h1>
        ${s.t===2?`<div class="row center">${s.opts.map((o,i)=>
          `<b class="grow">${i+1}. ${esc(o)}</b>`).join('')}</div>`:''}
        <strong id="clock"></strong>
        <div id="result" aria-live="polite"></div>
        <div id="count" class="dim"></div>
      </section>
      <footer>${btn('prev','← 이전','',!pos)}${btn('next','다음 →','primary',pos===deck.length-1)}
        ${gap}${btn('sim','가상 참여자 5명 시뮬레이션'+(sim?' · 켜짐':''),sim?'active':'')}
        ${btn('reset','결과 초기화')}${btn('png','PNG 저장')}${btn('json','JSON 저장')}</footer>`
    window.scrollTo(0,0)
    qr('mini')
    status()
    update()
  }
  function status(){
    $('status').textContent=online?'● 실시간 연결됨':!window.Peer?
      '통신 모듈 로드 실패 · 모의 참여만 가능':'연결 대기 중 · 자동 재시도'
  }
  function tick(){
    if(!$('clock')) return
    const s=mode==='host'?cur():view.s
    if(s.t!==2) return
    const left=mode==='host'?remaining():Math.max(0,deadline-Date.now())
    $('clock').textContent=left?`남은 시간 ${Math.ceil(left/1000)}초`:
      mode==='host'?'마감 · 정답 '+(s.correct+1)+'번':'응답 시간이 끝났습니다.'
    if(!left&&$('answer')) $('answer').querySelectorAll('button,input').forEach(x=>x.disabled=true)
  }
  setInterval(tick,200)
  function send(c,m){
    try { if(c?.open) c.send(m) } catch { c.close() }
  }
  function update(){
    const s=cur(), r=result()
    $('people').textContent=`접속 ${clients.size}명${sim?' + 가상 5명':''}`
    $('count').textContent=`응답 ${r.answers.size}명${s.t===2?' · 실시간 순위':''}`
    $('result').innerHTML=chart(s,rows(s,r))
    tick()
    for(const [id,c] of clients){
      send(c,{k:'state',rev,name:names.get(id),done:r.answers.has(id),left:remaining(),
        s:{t:s.t,q:s.q,opts:s.opts,multi:s.multi,limit:s.limit},
        qs:r.questions.map((v,i)=>({i,text:v.text,n:v.likes.size,
          locked:v.id===id||v.likes.has(id)})).sort((a,b)=>b.n-a.n)})
    }
  }
  function accept(id,m){
    const s=cur(), r=result(), v=m.v
    if(m.rev!==rev) return update()
    if(m.k==='like'&&s.t===3&&Number.isInteger(v)){
      const item=r.questions[v]
      if(item&&item.id!==id) item.likes.add(id)
      return update()
    }
    if(m.k!=='answer'||r.answers.has(id)) return update()
    const choice=i=>Number.isInteger(i)&&i>=0&&i<s.opts.length
    const valid=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n
    if(!s.t&&Array.isArray(v)&&v.length&&v.length<=(s.multi?s.opts.length:1)&&
      v.every(choice)&&new Set(v).size===v.length) r.answers.set(id,v)
    else if(s.t===1&&Array.isArray(v)&&v.length&&v.length<=s.limit&&v.every(x=>valid(x,30)))
      r.answers.set(id,Array.from(new Set(v.map(x=>x.trim()))))
    else if(s.t===2&&choice(v)&&remaining()>0)
      r.answers.set(id,{name:names.get(id),score:v===s.correct?Math.max(1,Math.round(remaining()/s.sec)):0})
    else if(s.t===3&&valid(v,180)){
      r.answers.set(id,true)
      r.questions.push({id,text:v.trim(),likes:new Set()})
    } else send(clients.get(id),{k:'invalid'})
    update()
  }
  const bots=Array.from({length:5},(_,i)=>'bot'+i)
  function simulate(){
    const turn=rev
    bots.forEach((id,i)=>{
      names.set(id,'가상 '+(i+1))
      const s=cur(), pick=Math.floor(Math.random()*s.opts.length)
      setTimeout(()=>{
        if(mode!=='host'||rev!==turn||!sim) return
        const words=['도전','웃음','기대','소통','성장','기대','도전']
        const v=[[pick],words.slice(i,i+Math.min(s.limit,3)),i===3?pick:s.correct,
          ['예시를 보여 주실 수 있나요?','다음 주제는 무엇인가요?','자료를 받을 수 있나요?',
           '어디서 더 배울 수 있나요?','가장 중요한 점은 무엇인가요?'][i]][s.t]
        accept(id,{k:'answer',v,rev})
        if(s.t===3&&i) accept(id,{k:'like',v:i%2?0:1,rev})
      },(i+1)*Math.min(680,s.t===2?s.sec*145:680))
    })
  }
  function show(){
    rev++
    if(cur().t===2&&!result().end) result().end=Date.now()+1000*cur().sec
    host()
    if(sim) simulate()
  }
  function start(demo){
    const bad=deck.findIndex(s=>!s.q.trim()||(!(s.t%2)&&s.opts.some(x=>!x.trim())))
    if(bad>=0){ pos=bad; edit(); return toast('질문과 선택지를 모두 입력해 주세요.') }
    mode='host'
    sim=demo
    rounds=deck.map(fresh)
    room()
    show()
  }
  function room(){
    code=String(Math.floor(Math.random()*900000)+100000)
    link=location.href.split(/[?#]/)[0]+'?room='+code
    if(window.Peer) connect()
  }
  function attach(c){
    const owner=peer
    let id
    const drop=()=>{
      if(mode==='host'&&id&&clients.get(id)===c){ clients.delete(id); update() }
    }
    c.on('close',drop)
    c.on('error',drop)
    c.on('data',m=>{
      if(mode!=='host'||owner!==peer||!m||!c.open) return
      c.seen=Date.now()
      if(!id&&m.k==='hello'&&typeof m.id==='string'&&/^[0-9-]{5,50}$/.test(m.id)&&typeof m.nick==='string'){
        id=m.id
        if(!names.has(id)){
          const base=m.nick.trim().slice(0,20)||'참여자'
          let name=base, i=2
          while(/^가상 [1-5]$/.test(name)||Array.from(names.values()).includes(name)) name=base+' ('+(i++)+')'
          names.set(id,name)
        }
        const old=clients.get(id)
        clients.set(id,c)
        old?.close()
        update()
      } else if(id&&clients.get(id)===c){
        if(m.k==='ping') send(c,{k:'pong'})
        else accept(id,m)
      }
    })
  }
  function disconnect(){
    clearTimeout(retry)
    const old=peer
    peer=null
    wire=null
    online=false
    clients.clear()
    old?.destroy()
  }
  function again(p){
    if(peer!==p) return
    disconnect()
    if(mode==='host'){ status(); update() }
    else if(mode==='guest'){
      busy=false
      $('status').textContent='연결 끊김 · 재연결 중'
      $('live').inert=true
    } else return
    retry=setTimeout(connect,2500)
  }
  function connect(){
    const hosting=mode==='host'
    let p
    try { p=hosting?new Peer('menti-'+code):new Peer() }
    catch { return toast('실시간 연결을 시작할 수 없습니다. 브라우저를 확인해 주세요.') }
    peer=p
    const lost=()=>again(p)
    retry=setTimeout(lost,18000)
    p.on('error',err=>{
      if(peer!==p) return
      if(hosting&&err.type==='unavailable-id'){
        disconnect()
        modal.close()
        room()
        host()
      } else if(!hosting||!online||p.destroyed||p.disconnected) lost()
    })
    p.on('disconnected',lost)
    p.on('close',lost)
    p.on('connection',c=>hosting&&peer===p?attach(c):c.close())
    p.on('open',()=>{
      if(peer!==p) return
      if(hosting){
        clearTimeout(retry)
        online=true
        return status()
      }
      const c=p.connect('menti-'+target,{reliable:true})
      if(!c) return lost()
      wire=c
      c.on('open',()=>send(c,{k:'hello',id:me,nick}))
      c.on('close',lost)
      c.on('error',lost)
      c.on('data',m=>{
        if(wire!==c||!m) return
        c.seen=Date.now()
        if(m.k==='end') return leave('발표자가 발표를 종료했습니다.')
        if(m.k==='invalid'){ busy=false; toast('시간과 입력 내용을 확인해 주세요.') }
        if(m.k==='state'){
          clearTimeout(retry)
          online=true
          audience(m)
        }
      })
    })
  }
  setInterval(()=>{
    if(mode==='guest'&&online){
      if(Date.now()-wire.seen>16000) again(peer)
      else send(wire,{k:'ping'})
    }
    if(mode==='host') for(const [id,c] of clients){
      if(Date.now()-c.seen>16000){ clients.delete(id); c.close(); update() }
    }
  },4000)
  function join(value='',msg=''){
    mode='join'
    app.innerHTML=`<section class="card phone stack">${brand}<h1>발표 참여하기</h1>
      <strong>${esc(msg)}</strong>
      <form class="stack" id="join">
        <label>입장 코드<input id="room" inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
          placeholder="숫자 6자리" required value="${esc(value)}"></label>
        <label>닉네임<input id="nick" maxlength="20" required placeholder="이름을 입력해 주세요"></label>
        <button class="primary">입장하기</button>
      </form>${btn('edit','발표자 화면으로')}</section>`
    if(!window.Peer) toast('통신 모듈 로드 실패 · 인터넷 연결을 확인해 주세요.')
  }
  function leave(msg=''){
    mode='join'
    disconnect()
    join(target,msg)
  }
  function audience(m){
    const s=m.s
    const changed=!view||view.rev!==m.rev||view.done!==m.done
    view=m
    deadline=Date.now()+m.left
    $('status').textContent='● 연결됨 · '+m.name
    $('live').inert=false
    if(changed){
      window.scrollTo(0,0)
      busy=false
      const choices=s.opts.map((o,i)=>`<label class="choice row">
        <input name="v" type="${!s.t&&s.multi?'checkbox':'radio'}" value="${i}">
        <span class="grow">${esc(o)}</span></label>`).join('')
      $('live').innerHTML=`<b class="badge" ${tone(s.t)}>${types[s.t]}</b>
        <h1>${esc(s.q)}</h1><strong id="clock"></strong>
        ${m.done?'<h2 class="accent">✓ 제출 완료</h2><p>다음 슬라이드를 기다려 주세요.</p>':
          `<form id="answer" class="stack">
          ${s.t===1?`<label>최대 ${s.limit}개 · 쉼표나 줄바꿈으로 구분
            <textarea required name="v" rows="3" maxlength="${s.limit*32}"></textarea></label>`:
          s.t===3?'<label>익명으로 질문하기<textarea required name="v" maxlength="180"></textarea></label>':
          (!s.t&&s.multi?'<small>여러 항목 선택 가능</small>':'')+choices}
          <button class="primary">제출하기</button></form>`}
        <div id="questions" class="stack"></div>`
    }
    $('questions').innerHTML=m.qs.map(q=>row(`<span class="grow">${esc(q.text)}</span>`+
      btn('like'+q.i,'♥ 좋아요 '+q.n,'',q.locked))).join('')
    tick()
  }
  app.onsubmit=e=>{
    e.preventDefault()
    if(e.target.id==='join'){
      nick=$('nick').value.trim()
      target=$('room').value
      if(!nick) return toast('닉네임을 입력해 주세요.')
      if(!window.Peer) return toast('통신 모듈이 없습니다. 새로고침해 주세요.')
      mode='guest'
      view=null
      app.innerHTML=`<section class="card phone stack">
        ${row(brand+gap+btn('exit','나가기'))}<strong id="status" role="status">연결 중 · ${target}</strong>
        <div id="live" class="stack">발표자와 연결되지 않으면 입장 코드를 확인해 주세요.</div></section>`
      connect()
      return
    }
    if(!online||busy||!view) return
    const s=view.s, data=new FormData(e.target).getAll('v')
    let v=data.map(Number)
    if(s.t===1){
      v=data[0].split(/[,\n]/).map(x=>x.trim()).filter(Boolean)
      if(v.length>s.limit||v.some(x=>x.length>30)) return toast('단어 수와 단어당 30자 제한을 확인해 주세요.')
    }
    if(s.t===2) v=v[0]
    if(s.t===3) v=data[0].trim()
    if(v===undefined||v.length===0) return toast('응답을 입력하거나 선택해 주세요.')
    busy=true
    send(wire,{k:'answer',rev:view.rev,v})
  }
  function download(blob,ext){
    if(!blob) return toast('저장할 수 없습니다.')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=`파동-${code}-${pos+1}.${ext}`
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  }
  function png(){
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
    const s=cur(), r=result(), list=rows(s,r)
    const max=Math.max(1,...list.map(x=>x[1]))
    let y=70
    function draw(){
      ctx.fillStyle='#0c1125'
      ctx.fillRect(0,0,1600,canvas.height)
      function line(str,size,color){
        ctx.font=`bold ${size}px sans-serif`
        ctx.fillStyle=color
        let buf=''
        for(const ch of str){
          if(ch==='\n'||ctx.measureText(buf+ch).width>1440){
            ctx.fillText(buf,80,y+=size*1.35)
            buf=''
          }
          if(ch!=='\n') buf+=ch
        }
        ctx.fillText(buf,80,y+=size*1.35)
      }
      line(`파동   /   ${types[s.t]}   /   응답 ${r.answers.size}명`,32,colors[0])
      line(s.q,60,'white')
      y+=34
      if(s.t===2) line('정답 · '+s.opts[s.correct],34,colors[2])
      list.forEach(([w,n],i)=>{
        line((s.t===2?i+1+'위   ':'')+w+'   '+n+['표','회','점',' 추천'][s.t],
          s.t===1?30+40*n/max:38,colors[i%6])
        if(!s.t){
          ctx.fillRect(80,y+16,1440*n/max,20)
          y+=48
        }
        y+=16
      })
    }
    canvas.width=1600
    draw()
    canvas.height=Math.max(900,Math.ceil(y+90))
    y=70
    draw()
    canvas.toBlob(blob=>download(blob,'png'))
  }
  function end(){
    for(const c of clients.values()) send(c,{k:'end'})
    const old=peer
    peer=null
    clearTimeout(retry)
    online=false
    clients.clear()
    names.clear()
    rev++
    setTimeout(()=>old?.destroy(),500)
  }
  window.addEventListener('pagehide',()=>{
    if(mode==='host') end()
    if(mode==='guest') disconnect()
  })
  document.addEventListener('click',async e=>{
    const a=e.target.closest('button')?.dataset.a
    if(!a) return
    const s=cur(), i=Number(a.match(/\d+$/)?.[0])
    if(a==='join') return join()
    if(a==='edit'){
      history.replaceState(null,'',location.pathname)
      return edit()
    }
    if(a==='exit') return leave()
    if(a.startsWith('like')) return send(wire,{k:'like',rev:view.rev,v:i})
    if(a==='start'||a==='demo') return start(a==='demo')
    if(mode==='edit'){
      if(a.startsWith('go')) pos=i
      if(a==='up'||a==='down'){
        deck.splice(pos,1)
        pos+=a==='up'?-1:1
        deck.splice(pos,0,s)
      }
      if(a==='dup'||a==='add') deck.splice(++pos,0,a==='add'?slide():JSON.parse(JSON.stringify(s)))
      if(a==='remove'){
        if(!confirm('현재 슬라이드를 삭제할까요?')) return
        deck.splice(pos,1)
        if(!deck.length) deck.push(slide())
        pos=Math.min(pos,deck.length-1)
      }
      if(a==='option') s.opts.push('선택지 '+(s.opts.length+1))
      if(a.startsWith('del')){
        s.opts.splice(i,1)
        if(i===s.correct) s.correct=0
        else if(i<s.correct) s.correct--
      }
      return edit()
    }
    if(mode!=='host') return
    if(a==='stop'){ end(); return edit() }
    if(a==='prev'||a==='next'){ pos+=a==='prev'?-1:1; return show() }
    if(a==='reset'&&confirm('현재 결과를 지우고 다시 응답받을까요?')){
      rounds[pos]=fresh()
      return show()
    }
    if(a==='sim'){
      sim=!sim
      if(!sim) for(const r of rounds){
        bots.forEach(id=>r.answers.delete(id))
        r.questions=r.questions.filter(q=>!bots.includes(q.id))
        r.questions.forEach(q=>bots.forEach(id=>q.likes.delete(id)))
      }
      if(sim&&s.t===2&&!remaining()&&!result().answers.size) result().end=0
      return show()
    }
    if(a==='share'){
      modal.innerHTML=stack(`<h2 class="center">입장 코드 · ${code}</h2><div class="qr" id="big"></div>
        <a href="${link}" target="_blank" rel="noopener">${esc(link)}</a>`+
        btn('copy','참여 링크 복사','primary')+btn('close','닫기'))
      modal.showModal()
      qr('big')
    }
    if(a==='close') modal.close()
    if(a==='copy'){
      try { await navigator.clipboard.writeText(link); e.target.textContent='복사 완료' }
      catch { e.target.textContent='위 링크를 길게 눌러 복사하세요' }
    }
    if(a==='png') png()
    if(a==='json'){
      const data=deck.map((d,j)=>({유형:types[d.t],질문:d.q,설정:d,응답수:rounds[j].answers.size,
        결과:rows(d,rounds[j])}))
      download(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'json')
    }
  })
  window.addEventListener('pageshow',e=>{ if(e.persisted) location.reload() })
  const param=new URLSearchParams(location.search).get('room')
  if(param!==null) join(/^\d{6}$/.test(param)?param:'')
  else edit()
  if(!window.Peer) toast('통신 모듈 로드 실패 · 편집과 모의 참여는 가능합니다.')
})
