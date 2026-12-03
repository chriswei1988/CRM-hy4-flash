/* 栖居二手房 CRM · 本地实用版 v2（100 房源 + 100 客户，localStorage 持久化） */
(function(){
'use strict';

const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('zh-CN',{maximumFractionDigits:2});
const pad=n=>String(n).padStart(2,'0');
const TODAY='2026-12-03';
const STORE='qiju_crm_v2';
const VER=2;

/* ---------- 可复现的伪随机数据生成 ---------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
let rnd=mulberry32(20261203);
function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
function pick(a){return a[Math.floor(rnd()*a.length)];}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;}
function dstr(off){const d=new Date(2026,11,3);d.setDate(d.getDate()+off);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function personName(){const s='王李张刘陈杨黄赵周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾沈董袁潘';const g='伟芳娜敏静丽强磊军洋勇艳杰娟涛明超霞平刚兰文辉俊峰雪丹宇晨浩然子轩梓涵佳宁思远';
  return pick(s.split(''))+pick(g.split(''));}
function tel(){return '1'+pick('3456789')+ri(0,9)+'****'+ri(1000,9999);}
const DISTRICTS=['道里区','南岗区','松北区','香坊区','平房区'];
const COMM={
  '道里区':['中央大街一号院','群力新城','群力观江国际','抚顺小区','经纬街小区','爱建滨江','恒大御景湾','兆麟小区'],
  '南岗区':['哈西万达广场','花园街小区','联盟大街小区','会展中心公寓','秋林小区','学府花园','红星小区','奋斗路小区'],
  '松北区':['松北江畔','江北万达广场','世纪花园','保利水韵长滩','融创茂公寓','北岸明珠'],
  '香坊区':['穿越小镇','香坊花园','动力小区','森林花园','轴承小区'],
  '平房区':['平房新城','平房花园','开发区小区','建安小区']
};
const UNIT={'道里区':[2.0,3.1],'南岗区':[1.8,2.7],'松北区':[1.3,2.0],'香坊区':[1.1,1.7],'平房区':[0.8,1.2]};
const LAYOUTS=['1室1厅','2室1厅','2室2厅','3室2厅','4室2厅'];
const TAGS=['地铁','学区','江景','电梯','精装','满五唯一','南北通透','近公园'];
const SOURCES=['门店到访','电话','线上平台','转介绍','公海'];
const AGENTS=['林晓峰','陈雨','王浩'];
const NOTES=['关注学区划片，决策人为夫妻双方','预算偏紧，优先考虑低总价房源','对采光和楼层有明确要求','近期需要看房，时间较灵活','已在多平台看房，比较谨慎','希望靠近地铁，通勤便利','业主急售，议价空间较大','改善型需求，关注小区环境','首次购房，需要贷款咨询','等待家人意见后再决定'];

function genData(){
  rnd=mulberry32(20261203);
  const houses=[],clients=[],viewings=[],deals=[],tasks=[],activities=[];
  const hs=shuffle([...Array(58).fill('在售'),...Array(12).fill('待核验'),...Array(10).fill('已下定'),...Array(14).fill('已成交'),...Array(6).fill('已下架')]);
  const cs=shuffle([...Array(18).fill('新线索'),...Array(28).fill('跟进中'),...Array(20).fill('已带看'),...Array(14).fill('强意向'),...Array(14).fill('已成交'),...Array(6).fill('已流失')]);
  for(let i=1;i<=100;i++){
    const d=pick(DISTRICTS),layout=pick(LAYOUTS);
    const area=layout==='1室1厅'?ri(42,68):layout==='2室1厅'?ri(72,105):layout==='2室2厅'?ri(88,125):layout==='3室2厅'?ri(112,165):ri(165,240);
    const unit=UNIT[d][0]+rnd()*(UNIT[d][1]-UNIT[d][0]);
    const price=Math.round(area*unit*10)/10;
    const total=pick([6,9,18,22,26,28,32]);
    const community=pick(COMM[d]);
    houses.push({id:'H'+(1000+i),no:'SZ'+dstr(-ri(0,200)).replace(/-/g,'')+pad(i)+String(ri(10,99)),
      title:community+' '+layout+' '+pick(['南北通透','精装修','电梯中层','地铁沿线','满五唯一','采光好']),
      community,district:d,layout,area:Math.round(area*10)/10,floor:ri(2,total),totalFloor:total,
      orientation:pick(['南','北','东','西','南北','东南','西南']),price,
      owner:personName(),ownerPhone:tel(),status:hs[i-1],keyStatus:pick(['有钥匙','需预约','无钥匙']),
      tags:shuffle(TAGS).slice(0,ri(0,3)).join(','),agent:pick(AGENTS),created:dstr(-ri(0,200))});
  }
  for(let i=1;i<=100;i++){
    const stage=cs[i-1],type=rnd()<0.8?'购房':(rnd()<0.82?'出售':'租购');
    const districts=shuffle(DISTRICTS).slice(0,ri(1,2)).join(',');
    const budgetMin=ri(6,30)*10,budgetMax=budgetMin+ri(2,25)*10;
    const views=stage==='新线索'?0:stage==='跟进中'?ri(0,2):stage==='已流失'?ri(0,2):ri(1,5);
    const last=dstr(-ri(0,25));
    const follows=[];
    for(let k=0;k<ri(0,3);k++)follows.push({way:pick(['电话','微信','到访']),date:dstr(-ri(1,30)),content:pick(NOTES)});
    clients.push({id:'C'+(2000+i),name:personName(),phone:tel(),type,districts,budgetMin,budgetMax,
      layout:pick(LAYOUTS),stage,source:pick(SOURCES),agent:pick(AGENTS),
      nextFollow:rnd()<0.22?dstr(-ri(1,5)):dstr(ri(0,12)),lastFollow:last,note:pick(NOTES),views,follows});
  }
  const soldH=houses.filter(h=>h.status==='已成交'),soldC=clients.filter(c=>c.stage==='已成交');
  const dealStages=shuffle([...Array(6).fill('已完成'),...Array(3).fill('已过户'),...Array(2).fill('贷款中'),...Array(3).fill('已签约')]);
  for(let i=0;i<Math.min(soldH.length,soldC.length);i++){
    const h=soldH[i],c=soldC[i];
    const price=Math.round(h.price*(0.94+rnd()*0.06)*10)/10;
    const rate=price<=100?2.5:(price<=300?2:1.8);
    deals.push({id:'D'+(4000+i+1),house:h.id,client:c.id,price,signDate:dstr(-ri(5,150)),stage:dealStages[i%dealStages.length],
      rate,commission:Math.round(price*rate)/100,agent:h.agent});
  }
  const pool=clients.filter(c=>['已带看','强意向','已成交','已流失'].includes(c.stage));
  const hpool=houses.filter(h=>['在售','已下定','已成交','已下架'].includes(h.status));
  for(let i=1;i<=120;i++){
    const c=pick(pool),h=pick(hpool),off=(rnd()<0.22?ri(1,18):-ri(0,180));
    const status=off<0?'已完成':pick(['待确认','已确认']);
    viewings.push({id:'V'+(3000+i),client:c.id,house:h.id,date:dstr(off)+' '+pad(pick([9,10,11,14,15,16,18]))+':'+pick(['00','30']),
      agent:pick(AGENTS),status,score:status==='已完成'?ri(3,5):null,
      feedback:status==='已完成'?pick(['客户对户型和采光较满意，愿意复看','价格敏感，等待业主调价','关注学区划片，需进一步确认','基本满意，进入议价阶段','楼层偏高，客户仍需考虑']):'',
      nextAction:status==='已完成'?pick(['复看','议价','继续找房','暂缓']):''});
  }
  const overdue=clients.filter(c=>c.nextFollow&&c.nextFollow<TODAY).slice(0,6);
  overdue.forEach((c,i)=>tasks.push({id:'TK'+(i+1),type:'跟进',title:'跟进客户 '+c.name+' · 下次跟进 '+c.nextFollow,due:c.nextFollow,tone:'red'}));
  const todayV=viewings.filter(v=>v.date.startsWith(TODAY)).slice(0,3);
  todayV.forEach((v,i)=>tasks.push({id:'TV'+(i+1),type:'带看',title:'带看 '+((clients.find(c=>c.id===v.client)||{}).name||'')+' × '+((houses.find(h=>h.id===v.house)||{}).community||''),due:v.date,tone:'blue'}));
  tasks.push({id:'TA1',type:'审批',title:'议价审批 · 低于挂牌价 5% 的成交申请',due:TODAY,tone:'amber'});
  deals.filter(d=>d.stage==='贷款中').slice(0,2).forEach((d,i)=>tasks.push({id:'TC'+(i+1),type:'卡单',title:'成交单 '+d.id+' 贷款节点停留超过 7 天',due:TODAY,tone:'red'}));
  const acts=['为房源 <b>{h}</b> 完成实勘验真','更新房源 <b>{h}</b> 挂牌价','新建客户 <b>{c}</b>（来源：线上平台）','完成客户 <b>{c}</b> 的电话跟进','创建带看预约：<b>{c}</b> × <b>{h}</b>','提交带看反馈，意向评分 5 星','成交单 <b>{d}</b> 推进至贷款节点','将客户 <b>{c}</b> 标记为强意向'];
  for(let i=0;i<8;i++)activities.push({id:'A'+(i+1),time:i<4?pad(9+i)+':'+pad(ri(0,59)):'昨天 '+pad(ri(14,18))+':'+pad(ri(0,59)),
    text:'<b>'+pick(AGENTS)+'</b> '+acts[i].replace('{h}',pick(houses).community).replace('{c}',pick(clients).name).replace('{d}',deals.length?pick(deals).id:'D4001')});
  return {version:VER,houses,clients,viewings,deals,tasks,activities,perms:{}};
}

/* ---------- 存储 ---------- */
let db;
function load(){
  try{const raw=localStorage.getItem(STORE);if(raw){const o=JSON.parse(raw);
    if(o&&o.version===VER&&Array.isArray(o.houses)&&Array.isArray(o.clients)&&o.houses.length){o.perms=o.perms||{};return o;}
  }}catch(e){}
  return genData();
}
let saveTimer=null;
function save(){
  try{localStorage.setItem(STORE,JSON.stringify(db));}catch(e){}
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
    if(window.CloudCRM&&window.CloudCRM.ready)window.CloudCRM.pushChanges();
  },350);
}

/* ---------- 通用 ---------- */
function toast(msg,type){
  const el=document.createElement('div');el.className='toast '+(type||'');
  el.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5L20 7"/></svg><span>'+esc(msg)+'</span>';
  $('#toastRoot').appendChild(el);setTimeout(()=>el.remove(),2700);
}
function showModal(opt){
  $('#modalRoot').innerHTML='<div class="modal-mask" data-mask><div class="modal '+(opt.wide?'wide':'')+'">'+
    '<div class="modal-hd"><h3>'+esc(opt.title)+'</h3><button class="x" data-action="close-modal" aria-label="关闭">×</button></div>'+
    '<div class="modal-bd">'+(opt.body||'')+'</div>'+
    (opt.footer?'<div class="modal-ft">'+opt.footer+'</div>':'')+'</div></div>';
}
function closeModal(){$('#modalRoot').innerHTML='';}
function formModal(title,fields,initial,onSubmit){
  const body='<div class="form-msg" data-msg style="display:none"></div><div class="form-grid">'+fields.map(f=>{
    const val=(initial&&initial[f.key]!=null)?initial[f.key]:(f.value!=null?f.value:'');
    let ctrl;
    if(f.type==='select')ctrl='<select data-field="'+f.key+'">'+f.options.map(o=>'<option value="'+esc(o)+'"'+(String(o)===String(val)?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
    else if(f.type==='textarea')ctrl='<textarea data-field="'+f.key+'" placeholder="'+esc(f.placeholder||'')+'">'+esc(val)+'</textarea>';
    else ctrl='<input type="'+(f.type||'text')+'" data-field="'+f.key+'" value="'+esc(val)+'" placeholder="'+esc(f.placeholder||'')+'">';
    return '<div class="form-item '+(f.full?'full':'')+'" data-item="'+f.key+'"><label>'+f.label+(f.required?' <em>*</em>':'')+'</label>'+ctrl+'<div class="err" data-err="'+f.key+'"></div></div>';
  }).join('')+'</div>';
  showModal({title,body,footer:'<button class="btn" data-action="close-modal">取消</button><button class="btn primary" data-action="submit-form">保存</button>'});
  const modal=$('#modalRoot');
  $('[data-action="submit-form"]',modal).onclick=()=>{
    const obj={},errors=[];
    fields.forEach(f=>{
      const el=$('[data-field="'+f.key+'"]',modal),wrap=$('[data-item="'+f.key+'"]',modal);
      const v=el?el.value.trim():'';obj[f.key]=v;
      wrap.classList.remove('invalid');
      let err='';
      if(f.required&&!v)err='此项必填';
      else if(v&&f.type==='number'&&!isFinite(Number(v)))err='请输入有效数字';
      else if(v&&f.type==='number'&&f.min!=null&&Number(v)<f.min)err='不能小于 '+f.min;
      else if(f.key==='phone'&&v&&!/^1\d{2}\*{4}\d{4}$|^1\d{10}$/.test(v))err='手机号格式应为 11 位或脱敏格式';
      else if(f.key==='budgetMax'&&v&&Number(obj.budgetMin||0)>Number(v))err='预算上限不能低于下限';
      else if(f.key==='totalFloor'&&v&&obj.floor&&Number(obj.floor)>Number(v))err='所在楼层不能超过总楼层';
      if(err){wrap.classList.add('invalid');$('[data-err="'+f.key+'"]',modal).textContent=err;errors.push(f.label+'：'+err);}
    });
    if(errors.length){const m=$('[data-msg]',modal);m.style.display='block';m.innerHTML='请修正以下问题：<br>'+errors.map(esc).join('<br>');return;}
    if(onSubmit(obj)!==false){closeModal();save();render();}
  };
}
function hChip(s){const m={'待核验':'amber','在售':'green','已下定':'purple','已成交':'blue','已下架':''};return '<span class="chip '+(m[s]||'')+'">'+esc(s)+'</span>';}
function cChip(s){const m={'新线索':'','跟进中':'blue','已带看':'purple','强意向':'amber','已成交':'green','已流失':'red'};return '<span class="chip '+(m[s]||'')+'">'+esc(s)+'</span>';}
function dChip(s){const m={'已签约':'blue','贷款中':'amber','已过户':'purple','交付中':'','已完成':'green'};return '<span class="chip '+(m[s]||'')+'">'+esc(s)+'</span>';}
function houseById(id){return db.houses.find(h=>h.id===id);}
function clientById(id){return db.clients.find(c=>c.id===id);}
function nextId(arr,prefix,n){let i=n;while(arr.some(x=>x.id===prefix+i))i++;return prefix+i;}
function kv(k,v){return '<div><span>'+k+'</span>'+esc(v)+'</div>';}
function kpi(label,val,sub,color,icon){
  const colors={blue:['#eef4ff','#2563eb'],green:['#e9f9f3','#059669'],amber:['#fff7e6','#d97706'],purple:['#f3eefe','#7c3aed'],red:['#fef0f0','#dc2626']};
  const c=colors[color]||colors.blue;
  return '<div class="card kpi"><div class="k-label">'+label+'</div><div class="k-val">'+val+'</div><div class="k-sub">'+sub+'</div><div class="k-ico" style="background:'+c[0]+';color:'+c[1]+'">'+icon+'</div></div>';
}
const ICON={
  house:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V21h14V9.8"/></svg>',
  user:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1"/></svg>',
  cal:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  deal:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V6a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M14 4v6h6"/></svg>',
  money:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.7-1-1.8-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 2 3 2 3 .8 3 2-1.3 2-3 2c-1.2 0-2.3-.5-3-1.5M12 6v12"/></svg>',
  clock:'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};

/* ---------- 排序 / 分页 / 批量 ---------- */
function sortRows(rows,key,dir){
  return rows.slice().sort((a,b)=>{
    let x=a[key],y=b[key];
    if(x==null)x='';if(y==null)y='';
    const nx=Number(x),ny=Number(y);
    const numeric=(x!==''&&y!==''&&!isNaN(nx)&&!isNaN(ny));
    let r=numeric?nx-ny:String(x).localeCompare(String(y),'zh-CN');
    return dir==='asc'?r:-r;
  });
}
function pageSlice(rows,page,size){const pages=Math.max(1,Math.ceil(rows.length/size));const p=Math.min(Math.max(1,page),pages);return {pages,page:p,list:rows.slice((p-1)*size,p*size)};}
function pager(key,p,total){
  let nums='';
  const start=Math.max(1,p.page-2),end=Math.min(p.pages,start+4);
  for(let i=start;i<=end;i++)nums+='<button class="'+(i===p.page?'on':'')+'" data-action="page" data-target="'+key+'" data-page="'+i+'">'+i+'</button>';
  return '<div class="pager"><span>共 '+fmt(total)+' 条 · 第 '+p.page+' / '+p.pages+' 页</span><div class="space"></div>'+
    '<button data-action="page" data-target="'+key+'" data-page="1"'+(p.page===1?' disabled':'')+'>首页</button>'+
    '<button data-action="page" data-target="'+key+'" data-page="'+(p.page-1)+'"'+(p.page===1?' disabled':'')+'>上一页</button>'+nums+
    '<button data-action="page" data-target="'+key+'" data-page="'+(p.page+1)+'"'+(p.page===p.pages?' disabled':'')+'>下一页</button>'+
    '<button data-action="page" data-target="'+key+'" data-page="'+p.pages+'"'+(p.page===p.pages?' disabled':'')+'>末页</button>'+
    '<select data-action="page-size" data-target="'+key+'">'+[10,20,50].map(n=>'<option value="'+n+'"'+(state[key+'size']===n?' selected':'')+'>'+n+' 条/页</option>').join('')+'</select></div>';
}
function sortTh(label,key,target){
  const on=state[target+'sort']===key,d=state[target+'dir'];
  return '<button class="sort-btn '+(on?'on':'')+'" data-action="sort" data-target="'+target+'" data-key="'+key+'">'+label+'<i>'+(on?(d==='asc'?'▲':'▼'):'↕')+'</i></button>';
}
function bulkBar(kind,sel){
  if(!sel.size)return '';
  const isH=kind==='h';
  const statusOpts=isH?['待核验','在售','已下定','已下架']:['新线索','跟进中','已带看','强意向','已流失'];
  return '<div class="bulkbar"><span>已选中 '+sel.size+' 项</span><div class="spacer"></div>'+
    '<button class="btn sm" data-action="bulk-status" data-kind="'+kind+'" data-options="'+statusOpts.join('|')+'">批量改状态</button>'+
    '<button class="btn sm" data-action="bulk-agent" data-kind="'+kind+'">批量分配经纪人</button>'+
    '<button class="btn sm danger" data-action="bulk-delete" data-kind="'+kind+'">批量删除</button>'+
    '<button class="btn sm" data-action="bulk-clear" data-kind="'+kind+'">取消选择</button></div>';
}
function selFilter(key,options,val,all){
  return '<div class="field"><select data-filter="'+key+'"><option value="">'+all+'</option>'+options.map(o=>'<option'+(o===val?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select></div>';
}

/* ---------- 视图 ---------- */
const VIEW_META={
  dashboard:['工作台','数据概览与待办'],houses:['房源管理','房源档案与状态流转'],clients:['客户管理','线索池与需求画像'],
  viewings:['带看管理','预约、执行与反馈'],deals:['成交管理','签约、交易节点与佣金'],reports:['数据报表','经营分析与业绩'],settings:['系统设置','组织、权限与规则']
};
let state={view:'dashboard',
  hq:'',hs:'',hd:'',ha:'',hmin:'',hmax:'',hpage:1,hsize:10,hsort:'created',hdir:'desc',hsel:new Set(),
  cq:'',cs:'',csrc:'',ca:'',cmin:'',cmax:'',cpage:1,csize:10,csort:'lastFollow',cdir:'desc',csel:new Set(),
  vs:'',vpage:1,vsize:10,dpage:1,dsize:10,cmode:'list',settingTab:'org'};
function render(){
  const f={dashboard:viewDashboard,houses:viewHouses,clients:viewClients,viewings:viewViewings,deals:viewDeals,reports:viewReports,settings:viewSettings}[state.view];
  $('#viewRoot').innerHTML=f();
  const meta=VIEW_META[state.view];$('#crumb').innerHTML=meta[0]+' <small>'+meta[1]+'</small>';
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.nav===state.view));
  $('#cntHouse').textContent=db.houses.length;$('#cntClient').textContent=db.clients.length;
  $('#cntView').textContent=db.viewings.length;$('#cntDeal').textContent=db.deals.length;
  $('#storeInfo').innerHTML=(window.CloudCRM&&window.CloudCRM.syncInfo)?window.CloudCRM.syncInfo():('本地数据库 · 房源 '+db.houses.length+' / 客户 '+db.clients.length);
  $('#viewRoot').scrollTop=0;
}
function viewDashboard(){
  const activeH=db.houses.filter(h=>h.status==='在售').length;
  const activeC=db.clients.filter(c=>!['已成交','已流失'].includes(c.stage)).length;
  const vM=db.viewings.filter(v=>v.date.startsWith('2026-12')).length;
  const dM=db.deals.filter(d=>d.signDate.startsWith('2026-12')).length;
  const comm=db.deals.reduce((s,d)=>s+Number(d.commission||0),0);
  const tones={red:['#fef0f0','#dc2626'],blue:['#eef4ff','#2563eb'],amber:['#fff7e6','#d97706']};
  const who=(window.CloudCRM&&window.CloudCRM.displayName)?window.CloudCRM.displayName():'林晓峰';
  let html='<div class="vhead"><div><h1>早上好，'+esc(who)+'</h1><p>今天是 2026 年 12 月 3 日 · 星期四　|　团队实时经营概况 · 云端共 '+(db.houses.length+db.clients.length)+' 条核心档案</p></div>'+
    '<div class="actions"><button class="btn" data-action="goto" data-view="reports">查看经营报表</button><button class="btn primary" data-action="add-client">+ 新增客户</button></div></div>';
  html+='<div class="grid kpis">'+
    kpi('在售房源',activeH,'共 '+db.houses.length+' 套','blue',ICON.house)+
    kpi('跟进中客户',activeC,'强意向 '+db.clients.filter(c=>c.stage==='强意向').length+' 人','purple',ICON.user)+
    kpi('本月带看',vM,'累计 '+db.viewings.length+' 次','amber',ICON.cal)+
    kpi('本月成交',dM,'累计 '+db.deals.length+' 笔','green',ICON.deal)+
    kpi('累计佣金',fmt(comm)+' 万','按费率自动计算','red',ICON.money)+'</div>';
  html+='<div class="grid two-col"><div class="card pad"><h3 class="sec-title"><span class="bar"></span>近 6 个月带看与成交趋势<span class="extra">数据截止 2026-12-03</span></h3>'+trendChart()+'</div>'+
    '<div class="card pad"><h3 class="sec-title"><span class="bar"></span>客户转化漏斗</h3>'+funnelChart()+'</div></div>';
  html+='<div class="grid two-col" style="margin-top:16px"><div class="card pad"><h3 class="sec-title"><span class="bar"></span>我的待办 <span class="extra">'+db.tasks.length+' 项</span></h3>';
  db.tasks.slice(0,8).forEach(t=>{const c=tones[t.tone]||tones.blue;const overdue=t.due.slice(0,10)<TODAY;
    html+='<div class="todo"><div class="ti" style="background:'+c[0]+';color:'+c[1]+'">'+ICON.clock+'</div><div class="tb"><b>'+esc(t.title)+'</b><span>'+esc(t.type)+' · 截止 '+esc(t.due)+(overdue?' · <span style="color:#dc2626;font-weight:700">已逾期</span>':'')+'</span></div><button class="btn sm" data-action="done-task" data-id="'+t.id+'">完成</button></div>';});
  html+='</div><div class="card pad"><h3 class="sec-title"><span class="bar"></span>最近动态</h3>';
  db.activities.slice(0,8).forEach(a=>{html+='<div class="feed"><span class="ft">'+esc(a.time)+'</span><span class="fd">'+a.text+'</span></div>';});
  html+='</div></div>';return html;
}

function filteredHouses(){
  const q=state.hq.toLowerCase();
  return db.houses.filter(h=>(!state.hs||h.status===state.hs)&&(!state.hd||h.district===state.hd)&&(!state.ha||h.agent===state.ha)&&
    (!state.hmin||h.price>=Number(state.hmin))&&(!state.hmax||h.price<=Number(state.hmax))&&
    (!q||[h.title,h.community,h.no,h.owner,h.tags].join(' ').toLowerCase().includes(q)));
}
function viewHouses(){
  const rows=sortRows(filteredHouses(),state.hsort,state.hdir),p=pageSlice(rows,state.hpage,state.hsize);
  state.hpage=p.page;
  let html='<div class="vhead"><div><h1>房源管理</h1><p>共 '+db.houses.length+' 套房源 · 当前筛选 '+rows.length+' 套 · 在售 '+db.houses.filter(h=>h.status==='在售').length+' 套</p></div>'+
    '<div class="actions"><button class="btn" data-action="export" data-kind="house">导出 CSV</button><button class="btn primary" data-action="add-house">+ 新增房源</button></div></div>';
  html+=bulkBar('h',state.hsel);
  html+='<div class="card pad" style="margin-bottom:14px"><div class="toolbar">'+
    '<div class="field"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input data-filter="hq" value="'+esc(state.hq)+'" placeholder="标题 / 小区 / 业主 / 标签"></div>'+
    selFilter('hs',['待核验','在售','已下定','已成交','已下架'],state.hs,'全部状态')+
    selFilter('hd',DISTRICTS,state.hd,'全部区域')+selFilter('ha',AGENTS,state.ha,'全部经纪人')+
    '<div class="field"><input type="number" data-filter="hmin" value="'+esc(state.hmin)+'" placeholder="最低价(万)" style="width:88px"></div>'+
    '<div class="field"><input type="number" data-filter="hmax" value="'+esc(state.hmax)+'" placeholder="最高价(万)" style="width:88px"></div>'+
    '<button class="btn sm" data-action="clear-filter" data-kind="h">清空筛选</button></div>';
  html+='<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:34px"><input type="checkbox" class="ck" data-check-all="h"'+(p.list.length&&p.list.every(h=>state.hsel.has(h.id))?' checked':'')+'></th>'+
    '<th>'+sortTh('房源信息','title','h')+'</th><th>'+sortTh('区域 / 小区','district','h')+'</th><th>'+sortTh('户型面积','area','h')+'</th>'+
    '<th>'+sortTh('挂牌价','price','h')+'</th><th>'+sortTh('状态','status','h')+'</th><th>'+sortTh('负责人','agent','h')+'</th><th>'+sortTh('录入日期','created','h')+'</th><th style="width:150px">操作</th></tr></thead><tbody>';
  p.list.forEach(h=>{
    html+='<tr><td><input type="checkbox" class="ck" data-check="h" data-id="'+h.id+'"'+(state.hsel.has(h.id)?' checked':'')+'></td>'+
      '<td class="main-cell"><b>'+esc(h.title)+'</b><span>'+esc(h.no)+' · '+esc(h.owner)+'</span></td>'+
      '<td>'+esc(h.district)+'<div style="font-size:10px;color:#94a3b8">'+esc(h.community)+'</div></td>'+
      '<td class="nowrap">'+esc(h.layout)+'<div style="font-size:10px;color:#94a3b8">'+h.area+' ㎡ · '+esc(h.orientation)+'</div></td>'+
      '<td class="nowrap"><b style="font-size:13px">'+fmt(h.price)+'</b> 万<div style="font-size:10px;color:#94a3b8">'+fmt(Math.round(h.price*10000/h.area))+' 元/㎡</div></td>'+
      '<td>'+hChip(h.status)+'</td><td class="nowrap">'+esc(h.agent)+'</td><td class="nowrap">'+esc(h.created)+'</td>'+
      '<td class="nowrap"><button class="link-btn" data-action="house-detail" data-id="'+h.id+'">详情</button><button class="link-btn" data-action="edit-house" data-id="'+h.id+'">编辑</button>'+
      (h.status!=='已成交'?'<button class="link-btn red" data-action="del-house" data-id="'+h.id+'">删除</button>':'')+'</td></tr>';
  });
  if(!p.list.length)html+='<tr><td colspan="9"><div class="empty">没有符合条件的房源，试试调整筛选条件</div></td></tr>';
  html+='</tbody></table></div>'+pager('h',p,rows.length)+'</div>';return html;
}

function filteredClients(){
  const q=state.cq.toLowerCase();
  return db.clients.filter(c=>(!state.cs||c.stage===state.cs)&&(!state.csrc||c.source===state.csrc)&&(!state.ca||c.agent===state.ca)&&
    (!state.cmin||c.budgetMax>=Number(state.cmin))&&(!state.cmax||c.budgetMin<=Number(state.cmax))&&
    (!q||[c.name,c.phone,c.districts,c.note].join(' ').toLowerCase().includes(q)));
}
function viewClients(){
  const rows=sortRows(filteredClients(),state.csort,state.cdir),p=pageSlice(rows,state.cpage,state.csize);
  state.cpage=p.page;
  let html='<div class="vhead"><div><h1>客户管理</h1><p>共 '+db.clients.length+' 位客户 · 当前筛选 '+rows.length+' 位 · 跟进中 '+db.clients.filter(c=>!['已成交','已流失'].includes(c.stage)).length+' 位</p></div>'+
    '<div class="actions"><div class="seg"><button class="'+(state.cmode==='list'?'on':'')+'" data-action="client-mode" data-mode="list">列表</button><button class="'+(state.cmode==='kanban'?'on':'')+'" data-action="client-mode" data-mode="kanban">看板</button></div>'+
    '<button class="btn" data-action="export" data-kind="client">导出 CSV</button><button class="btn primary" data-action="add-client">+ 新增客户</button></div></div>';
  html+=bulkBar('c',state.csel);
  html+='<div class="card pad"><div class="toolbar">'+
    '<div class="field"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input data-filter="cq" value="'+esc(state.cq)+'" placeholder="姓名 / 电话 / 备注"></div>'+
    selFilter('cs',['新线索','跟进中','已带看','强意向','已成交','已流失'],state.cs,'全部阶段')+
    selFilter('csrc',SOURCES,state.csrc,'全部来源')+selFilter('ca',AGENTS,state.ca,'全部负责人')+
    '<div class="field"><input type="number" data-filter="cmin" value="'+esc(state.cmin)+'" placeholder="预算≥(万)" style="width:90px"></div>'+
    '<div class="field"><input type="number" data-filter="cmax" value="'+esc(state.cmax)+'" placeholder="预算≤(万)" style="width:90px"></div>'+
    '<button class="btn sm" data-action="clear-filter" data-kind="c">清空筛选</button></div>';
  if(state.cmode==='kanban'){
    html+='<div class="kanban">';
    ['新线索','跟进中','已带看','强意向','已成交','已流失'].forEach(st=>{
      const list=rows.filter(c=>c.stage===st);
      html+='<div class="kcol"><h4>'+st+'<span>'+list.length+'</span></h4>';
      list.slice(0,40).forEach(c=>{html+='<div class="kcard" data-action="client-detail" data-id="'+c.id+'"><b>'+esc(c.name)+' · '+esc(c.type)+'</b><div class="meta">预算 '+fmt(c.budgetMin)+'-'+fmt(c.budgetMax)+' 万<br>'+esc(c.districts)+'<br>'+esc(c.agent)+' · 带看 '+c.views+' 次</div><div class="bar"><i style="width:'+Math.min(100,c.views*25)+'%"></i></div></div>';});
      if(list.length>40)html+='<div style="font-size:10px;color:#94a3b8;text-align:center">仅显示前 40 条，共 '+list.length+' 条</div>';
      if(!list.length)html+='<div style="font-size:10.5px;color:#cbd5e1;text-align:center;padding:18px 0">暂无客户</div>';
      html+='</div>';});
    html+='</div>'+pager('c',p,rows.length);
  }else{
    html+='<div class="tbl-wrap"><table class="tbl"><thead><tr><th style="width:34px"><input type="checkbox" class="ck" data-check-all="c"'+(p.list.length&&p.list.every(c=>state.csel.has(c.id))?' checked':'')+'></th>'+
      '<th>'+sortTh('客户','name','c')+'</th><th>类型 / 来源</th><th>意向区域</th><th>'+sortTh('预算','budgetMax','c')+'</th><th>阶段</th><th>'+sortTh('负责人','agent','c')+'</th><th>'+sortTh('下次跟进','nextFollow','c')+'</th><th style="width:150px">操作</th></tr></thead><tbody>';
    p.list.forEach(c=>{
      const overdue=c.nextFollow&&c.nextFollow<TODAY;
      html+='<tr><td><input type="checkbox" class="ck" data-check="c" data-id="'+c.id+'"'+(state.csel.has(c.id)?' checked':'')+'></td>'+
        '<td class="main-cell"><b>'+esc(c.name)+'</b><span>'+esc(c.phone)+'</span></td><td>'+esc(c.type)+'<div style="font-size:10px;color:#94a3b8">'+esc(c.source)+'</div></td>'+
        '<td>'+esc(c.districts)+'</td><td class="nowrap">'+(c.budgetMax?fmt(c.budgetMin)+'-'+fmt(c.budgetMax)+' 万':'—')+'</td><td>'+cChip(c.stage)+'</td><td class="nowrap">'+esc(c.agent)+'</td>'+
        '<td class="nowrap">'+(c.nextFollow?esc(c.nextFollow):'—')+(overdue?'<div style="font-size:10px;color:#dc2626">已逾期</div>':'')+'</td>'+
        '<td class="nowrap"><button class="link-btn" data-action="client-detail" data-id="'+c.id+'">详情</button><button class="link-btn" data-action="add-follow" data-id="'+c.id+'">跟进</button><button class="link-btn" data-action="match" data-id="'+c.id+'">匹配</button></td></tr>';
    });
    if(!p.list.length)html+='<tr><td colspan="10"><div class="empty">没有符合条件的客户</div></td></tr>';
    html+='</tbody></table></div>'+pager('c',p,rows.length);
  }
  html+='</div>';return html;
}

function viewViewings(){
  const rows=db.viewings.filter(v=>!state.vs||v.status===state.vs).slice().sort((a,b)=>b.date.localeCompare(a.date));
  const p=pageSlice(rows,state.vpage,state.vsize);state.vpage=p.page;
  let html='<div class="vhead"><div><h1>带看管理</h1><p>共 '+db.viewings.length+' 次带看 · 已完成 '+db.viewings.filter(v=>v.status==='已完成').length+' 次 · 待安排 '+db.viewings.filter(v=>v.status!=='已完成'&&v.status!=='已取消').length+' 次</p></div>'+
    '<div class="actions"><button class="btn primary" data-action="add-viewing">+ 新增带看预约</button></div></div>';
  html+='<div class="card pad"><div class="toolbar">'+selFilter('vs',['待确认','已确认','已完成','已取消'],state.vs,'全部状态')+'<div class="spacer"></div><span class="muted" style="font-size:11px">带看完成 24 小时内需填写反馈</span></div>';
  html+='<div class="tbl-wrap"><table class="tbl"><thead><tr><th>客户</th><th>带看房源</th><th>预约时间</th><th>经纪人</th><th>状态</th><th>意向评分</th><th style="width:190px">操作</th></tr></thead><tbody>';
  p.list.forEach(v=>{
    const c=clientById(v.client),h=houseById(v.house);
    html+='<tr><td class="main-cell"><b>'+esc(c?c.name:'—')+'</b><span>'+esc(c?c.phone:'')+'</span></td><td>'+esc(h?h.title:'房源已删除')+'<div style="font-size:10px;color:#94a3b8">'+(h?h.district+' · '+h.price+' 万':'')+'</div></td>'+
      '<td class="nowrap">'+esc(v.date)+'</td><td class="nowrap">'+esc(v.agent)+'</td><td>'+dChip(v.status)+'</td><td>'+(v.score?'<span style="color:#d97706;font-weight:800">'+'★'.repeat(v.score)+'</span>':'—')+'</td>'+
      '<td class="nowrap">'+(v.status!=='已完成'&&v.status!=='已取消'?'<button class="link-btn" data-action="finish-viewing" data-id="'+v.id+'">完成并反馈</button><button class="link-btn" data-action="cancel-viewing" data-id="'+v.id+'">取消</button>':'<button class="link-btn" data-action="view-feedback" data-id="'+v.id+'">查看反馈</button>')+'</td></tr>';
  });
  if(!p.list.length)html+='<tr><td colspan="7"><div class="empty">没有符合条件的带看记录</div></td></tr>';
  html+='</tbody></table></div>'+pager('v',p,rows.length)+'</div>';return html;
}

function viewDeals(){
  const total=db.deals.reduce((s,d)=>s+Number(d.price||0),0),comm=db.deals.reduce((s,d)=>s+Number(d.commission||0),0);
  const rows=db.deals.slice().sort((a,b)=>b.signDate.localeCompare(a.signDate));
  const p=pageSlice(rows,state.dpage,state.dsize);state.dpage=p.page;
  let html='<div class="vhead"><div><h1>成交管理</h1><p>共 '+db.deals.length+' 笔成交 · 累计成交额 '+fmt(total)+' 万元</p></div>'+
    '<div class="actions"><button class="btn" data-action="export" data-kind="deal">导出 CSV</button><button class="btn primary" data-action="add-deal">+ 新增成交单</button></div></div>';
  html+='<div class="grid kpis" style="grid-template-columns:repeat(3,1fr)">'+
    kpi('成交单数',db.deals.length,'全部交易记录','blue',ICON.deal)+
    kpi('成交总额',fmt(total)+' 万','累计签约金额','green',ICON.money)+
    kpi('佣金收入',fmt(comm)+' 万','按费率自动计算','amber',ICON.money)+'</div>';
  html+='<div class="card pad"><h3 class="sec-title"><span class="bar"></span>成交列表</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>成交编号</th><th>房源 / 客户</th><th>成交价</th><th>签约日期</th><th>交易节点</th><th>佣金</th><th>业绩归属</th><th style="width:190px">操作</th></tr></thead><tbody>';
  const order=['已签约','贷款中','已过户','交付中','已完成'];
  p.list.forEach(d=>{
    const h=houseById(d.house),c=clientById(d.client);
    html+='<tr><td class="main-cell"><b>'+d.id+'</b><span>费率 '+d.rate+'%</span></td><td>'+esc(h?h.title:'—')+'<div style="font-size:10px;color:#94a3b8">客户：'+(c?esc(c.name):'—')+'</div></td>'+
      '<td class="nowrap"><b>'+fmt(d.price)+'</b> 万</td><td class="nowrap">'+esc(d.signDate)+'</td><td>'+dChip(d.stage)+'</td><td class="nowrap">'+fmt(d.commission)+' 万</td><td class="nowrap">'+esc(d.agent)+'</td>'+
      '<td class="nowrap">'+(d.stage!=='已完成'?'<button class="link-btn" data-action="advance-deal" data-id="'+d.id+'">推进至「'+order[order.indexOf(d.stage)+1]+'」</button>':'')+
      '<button class="link-btn" data-action="edit-deal" data-id="'+d.id+'">编辑</button><button class="link-btn red" data-action="del-deal" data-id="'+d.id+'">删除</button></td></tr>';
  });
  if(!p.list.length)html+='<tr><td colspan="8"><div class="empty">暂无成交记录</div></td></tr>';
  html+='</tbody></table></div>'+pager('d',p,rows.length)+'</div>';return html;
}

function trendChart(){
  const months=['7月','8月','9月','10月','11月','12月'],v=[38,45,52,47,61,34],d=[6,8,11,9,14,7];
  const W=660,H=232,L=38,R=18,T=16,B=30,max=70;
  const x=i=>L+i*(W-L-R)/(months.length-1),y=n=>H-B-(n/max)*(H-T-B);
  let s='<svg class="chart-svg" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">';
  [0,20,40,60].forEach(g=>{s+='<line x1="'+L+'" y1="'+y(g)+'" x2="'+(W-R)+'" y2="'+y(g)+'" stroke="#eef1f6"/><text x="'+(L-8)+'" y="'+(y(g)+3)+'" text-anchor="end" font-size="10" fill="#94a3b8">'+g+'</text>';});
  months.forEach((m,i)=>{s+='<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle" font-size="10.5" fill="#94a3b8">'+m+'</text>';});
  s+='<polyline points="'+v.map((n,i)=>x(i)+','+y(n)).join(' ')+'" fill="none" stroke="#2563eb" stroke-width="2.5"/>'+
     '<polyline points="'+d.map((n,i)=>x(i)+','+y(n)).join(' ')+'" fill="none" stroke="#10b981" stroke-width="2.5"/>';
  v.forEach((n,i)=>{s+='<circle cx="'+x(i)+'" cy="'+y(n)+'" r="3.4" fill="#fff" stroke="#2563eb" stroke-width="2"/>';});
  d.forEach((n,i)=>{s+='<circle cx="'+x(i)+'" cy="'+y(n)+'" r="3.4" fill="#fff" stroke="#10b981" stroke-width="2"/>';});
  s+='</svg><div class="chart-legend"><span><i style="background:#2563eb"></i>带看量</span><span><i style="background:#10b981"></i>成交量</span></div>';return s;
}
function funnelChart(){
  const st=[{n:'有效线索',v:db.clients.filter(c=>c.stage!=='已流失').length,c:'#dbeafe'},
    {n:'跟进中',v:db.clients.filter(c=>['跟进中','已带看','强意向','已成交'].includes(c.stage)).length,c:'#bfdbfe'},
    {n:'已带看',v:db.clients.filter(c=>['已带看','强意向','已成交'].includes(c.stage)).length,c:'#93c5fd'},
    {n:'强意向',v:db.clients.filter(c=>['强意向','已成交'].includes(c.stage)).length,c:'#60a5fa'},
    {n:'已成交',v:db.clients.filter(c=>c.stage==='已成交').length,c:'#2563eb'}];
  const W=400,H=248,cx=W/2,top=18,gh=38,gap=6,max=Math.max(...st.map(o=>o.v),1);
  let s='<svg class="chart-svg" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">';
  st.forEach((o,i)=>{
    const w1=70+o.v/max*220,w2=i<st.length-1?70+st[i+1].v/max*220:w1*0.72,y=top+i*(gh+gap);
    s+='<polygon points="'+(cx-w1/2)+','+y+' '+(cx+w1/2)+','+y+' '+(cx+w2/2)+','+(y+gh)+' '+(cx-w2/2)+','+(y+gh)+'" fill="'+o.c+'"/>';
    s+='<text x="'+cx+'" y="'+(y+gh/2+4)+'" text-anchor="middle" font-size="11.5" font-weight="700" fill="'+(i>2?'#fff':'#1e3a8a')+'">'+o.n+'　'+o.v+'</text>';
    if(i<st.length-1)s+='<text x="'+(cx+w1/2+8)+'" y="'+(y+gh/2+4)+'" font-size="9.5" fill="#94a3b8">'+Math.round(st[i+1].v/(o.v||1)*100)+'%</text>';
  });
  return s+'</svg>';
}
function agentBar(){
  const map={};db.deals.forEach(d=>{map[d.agent]=(map[d.agent]||0)+Number(d.commission||0);});
  const arr=Object.entries(map).sort((a,b)=>b[1]-a[1]),max=Math.max(...arr.map(x=>x[1]),1);
  let s='<svg class="chart-svg" viewBox="0 0 400 190" xmlns="http://www.w3.org/2000/svg">';
  arr.forEach((it,i)=>{const y=22+i*46,w=it[1]/max*230;
    s+='<text x="0" y="'+(y+13)+'" font-size="11" fill="#475569" font-weight="700">'+esc(it[0])+'</text>'+
       '<rect x="62" y="'+y+'" width="230" height="20" rx="5" fill="#f1f5f9"/>'+
       '<rect x="62" y="'+y+'" width="'+w+'" height="20" rx="5" fill="'+(i===0?'#2563eb':'#93c5fd')+'"/>'+
       '<text x="'+(62+w+8)+'" y="'+(y+14)+'" font-size="10.5" fill="#475569" font-weight="700">'+fmt(it[1])+' 万</text>';});
  return s+'</svg>';
}
function viewReports(){
  const comm=db.deals.reduce((s,d)=>s+Number(d.commission||0),0),total=db.deals.reduce((s,d)=>s+Number(d.price||0),0);
  const doneV=db.viewings.filter(v=>v.status==='已完成').length;
  let html='<div class="vhead"><div><h1>数据报表</h1><p>统计口径：团队云端全量数据 · 共 '+db.houses.length+' 房源 / '+db.clients.length+' 客户 / '+db.viewings.length+' 带看</p></div>'+
    '<div class="actions"><button class="btn" data-action="export" data-kind="report">导出报表</button></div></div>';
  html+='<div class="grid kpis" style="grid-template-columns:repeat(4,1fr)">'+
    kpi('带看总量',db.viewings.length,'完成 '+doneV+' 次','blue',ICON.cal)+kpi('成交总量',db.deals.length,'累计成交','green',ICON.deal)+
    kpi('带看转化率',Math.round(db.deals.length/(doneV||1)*100)+'%','成交 / 已完成带看','purple',ICON.user)+
    kpi('累计佣金',fmt(comm)+' 万','成交额 '+fmt(total)+' 万','amber',ICON.money)+'</div>';
  html+='<div class="grid two-col"><div class="card pad"><h3 class="sec-title"><span class="bar"></span>带看与成交趋势</h3>'+trendChart()+'</div>'+
    '<div class="card pad"><h3 class="sec-title"><span class="bar"></span>经纪人佣金业绩</h3>'+agentBar()+'</div></div>';
  html+='<div class="grid two-col" style="margin-top:16px"><div class="card pad"><h3 class="sec-title"><span class="bar"></span>客户转化漏斗</h3>'+funnelChart()+'</div>'+
    '<div class="card pad"><h3 class="sec-title"><span class="bar"></span>业绩明细</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>经纪人</th><th>成交单数</th><th>成交额(万)</th><th>佣金(万)</th></tr></thead><tbody>';
  const map={};db.deals.forEach(d=>{if(!map[d.agent])map[d.agent]={n:0,a:0,c:0};map[d.agent].n++;map[d.agent].a+=Number(d.price||0);map[d.agent].c+=Number(d.commission||0);});
  Object.entries(map).sort((a,b)=>b[1].c-a[1].c).forEach(([k,v])=>{html+='<tr><td><b>'+esc(k)+'</b></td><td>'+v.n+'</td><td>'+fmt(v.a)+'</td><td><b>'+fmt(v.c)+'</b></td></tr>';});
  html+='</tbody></table></div></div></div>';return html;
}

function viewSettings(){
  const tabs=[['org','组织与账号'],['perm','角色权限'],['dict','数据字典'],['rules','佣金规则']];
  let html='<div class="vhead"><div><h1>系统设置</h1><p>组织架构、权限、字典与佣金规则（本地配置，修改后自动保存）</p></div></div><div class="card pad">';
  html+='<div class="set-tabs">'+tabs.map(t=>'<button class="'+(state.settingTab===t[0]?'on':'')+'" data-action="setting-tab" data-tab="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>';
  if(state.settingTab==='org'){
    html+='<div class="tbl-wrap"><table class="tbl"><thead><tr><th>区域</th><th>门店</th><th>团队</th><th>成员</th><th>店长</th><th>状态</th></tr></thead><tbody>'+
      '<tr><td>哈市一部</td><td>中央大街店</td><td>一手组 / 二手组</td><td>12 人</td><td>林晓峰</td><td><span class="chip green">启用</span></td></tr>'+
      '<tr><td>哈市一部</td><td>哈西店</td><td>二手组</td><td>9 人</td><td>陈雨</td><td><span class="chip green">启用</span></td></tr>'+
      '<tr><td>哈市二部</td><td>松北店</td><td>二手组</td><td>7 人</td><td>王浩</td><td><span class="chip green">启用</span></td></tr></tbody></table></div>'+
      '<h3 class="sec-title" style="margin-top:22px"><span class="bar"></span>账号列表</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>姓名</th><th>角色</th><th>所属门店</th><th>负责房源 / 客户</th><th>状态</th></tr></thead><tbody>'+
      AGENTS.map((a,i)=>'<tr><td>'+a+'</td><td>'+(i===0?'店长':'经纪人')+'</td><td>中央大街店</td><td>'+db.houses.filter(h=>h.agent===a).length+' / '+db.clients.filter(c=>c.agent===a).length+'</td><td><span class="chip green">在岗</span></td></tr>').join('')+
      '</tbody></table></div>';
  }else if(state.settingTab==='perm'){
    const rows=[['房源管理','经纪人','增删改查（本人）'],['房源管理','店长','增删改查 + 价格审批'],['客户管理','经纪人','增删改查（本人）'],['带看管理','经纪人','创建 / 反馈'],['成交管理','店长','节点推进 + 业绩审核'],['数据报表','区域经理','查看本区域全部数据']];
    html+='<div class="tbl-wrap"><table class="tbl"><thead><tr><th>模块</th><th>角色</th><th>权限说明</th><th>启用</th></tr></thead><tbody>';
    rows.forEach((r,i)=>{html+='<tr><td><b>'+r[0]+'</b></td><td>'+r[1]+'</td><td>'+r[2]+'</td><td><button class="switch '+(db.perms[i]!==false?'on':'')+'" data-action="toggle-perm" data-i="'+i+'"></button></td></tr>';});
    html+='</tbody></table></div>';
  }else if(state.settingTab==='dict'){
    html+='<div class="tbl-wrap"><table class="tbl"><thead><tr><th>字典类型</th><th>字典项</th><th>维护人</th></tr></thead><tbody>'+
      '<tr><td>区域</td><td>'+DISTRICTS.join('、')+'</td><td>管理员</td></tr>'+
      '<tr><td>户型</td><td>'+LAYOUTS.join('、')+'</td><td>管理员</td></tr>'+
      '<tr><td>线索来源</td><td>'+SOURCES.join('、')+'</td><td>管理员</td></tr>'+
      '<tr><td>房源标签</td><td>'+TAGS.join('、')+'</td><td>林晓峰</td></tr>'+
      '<tr><td>经纪人</td><td>'+AGENTS.join('、')+'</td><td>管理员</td></tr></tbody></table></div>';
  }else{
    html+='<h3 class="sec-title"><span class="bar"></span>佣金比例规则</h3>'+
      '<div class="rate-row"><b style="width:200px">成交价 ≤ 100 万</b><span>佣金比例 2.5%</span><span class="chip green" style="margin-left:auto">生效中</span></div>'+
      '<div class="rate-row"><b style="width:200px">100 万 &lt; 成交价 ≤ 300 万</b><span>佣金比例 2.0%</span><span class="chip green" style="margin-left:auto">生效中</span></div>'+
      '<div class="rate-row"><b style="width:200px">成交价 &gt; 300 万</b><span>佣金比例 1.8%</span><span class="chip green" style="margin-left:auto">生效中</span></div>'+
      '<div class="rate-row"><b style="width:200px">低于挂牌价 95%</b><span>需店长审批后方可签约</span><span class="chip amber" style="margin-left:auto">风控规则</span></div>'+
      '<h3 class="sec-title" style="margin-top:22px"><span class="bar"></span>系统参数</h3>'+
      '<div class="rate-row"><b style="width:200px">带看反馈时限</b><span>24 小时</span></div>'+
      '<div class="rate-row"><b style="width:200px">客户公海回收</b><span>连续 7 天无跟进</span></div>'+
      '<div class="rate-row"><b style="width:200px">卡单预警阈值</b><span>交易节点停留 7 天</span></div>';
  }
  return html+'</div>';
}

/* ---------- 详情与表单定义 ---------- */
const HOUSE_FIELDS=[
  {key:'title',label:'房源标题',required:true,full:true,placeholder:'如：中央大街一号院 3室2厅 南北通透'},
  {key:'community',label:'小区名称',required:true},{key:'district',label:'所在区域',type:'select',options:DISTRICTS,required:true},
  {key:'layout',label:'户型',type:'select',options:LAYOUTS,required:true},
  {key:'area',label:'建筑面积(㎡)',type:'number',required:true,min:10},{key:'orientation',label:'朝向',type:'select',options:['南','北','东','西','南北','东南','西南'],required:true},
  {key:'floor',label:'所在楼层',type:'number',min:1},{key:'totalFloor',label:'总楼层',type:'number',min:1},
  {key:'price',label:'挂牌价(万元)',type:'number',required:true,min:1},{key:'status',label:'房源状态',type:'select',options:['待核验','在售','已下定','已成交','已下架'],required:true},
  {key:'owner',label:'业主姓名',required:true},{key:'ownerPhone',label:'业主电话',required:true},
  {key:'keyStatus',label:'钥匙状态',type:'select',options:['有钥匙','需预约','无钥匙']},
  {key:'agent',label:'维护经纪人',type:'select',options:AGENTS,required:true},
  {key:'tags',label:'房源标签（逗号分隔）',full:true}
];
const CLIENT_FIELDS=[
  {key:'name',label:'客户姓名',required:true},{key:'phone',label:'联系电话',required:true},
  {key:'type',label:'客户类型',type:'select',options:['购房','出售','租购'],required:true},
  {key:'source',label:'线索来源',type:'select',options:SOURCES,required:true},
  {key:'districts',label:'意向区域',placeholder:'道里区,南岗区',required:true},
  {key:'layout',label:'需求户型',type:'select',options:[...LAYOUTS,'不限']},
  {key:'budgetMin',label:'预算下限(万)',type:'number',value:'0',min:0},{key:'budgetMax',label:'预算上限(万)',type:'number',value:'300',min:0},
  {key:'stage',label:'客户阶段',type:'select',options:['新线索','跟进中','已带看','强意向','已成交','已流失'],required:true},
  {key:'agent',label:'负责人',type:'select',options:AGENTS,required:true},
  {key:'nextFollow',label:'下次跟进日期',type:'date'},
  {key:'note',label:'备注',type:'textarea',full:true}
];
function openHouseDetail(id){
  const h=houseById(id);if(!h)return;
  const b='<div class="detail-sec"><h4>基本信息</h4><div class="kv">'+
    kv('房源编号',h.no)+kv('房源标题',h.title)+kv('小区 / 区域',h.community+' · '+h.district)+kv('户型 / 面积',h.layout+' · '+h.area+' ㎡')+
    kv('楼层',h.floor+' / '+h.totalFloor+' 层')+kv('朝向',h.orientation)+kv('挂牌价',fmt(h.price)+' 万元')+kv('单价',fmt(Math.round(h.price*10000/h.area))+' 元/㎡')+
    kv('业主',h.owner+' · '+h.ownerPhone)+kv('钥匙状态',h.keyStatus)+kv('维护人',h.agent)+kv('录入日期',h.created)+'</div></div>'+
    '<div class="detail-sec"><h4>房源标签</h4><div>'+(h.tags?h.tags.split(',').filter(Boolean).map(t=>'<span class="chip blue" style="margin-right:6px">'+esc(t)+'</span>').join(''):'<span class="muted">暂无</span>')+'</div></div>'+
    '<div class="detail-sec"><h4>关联带看 / 成交</h4><div class="timeline">'+
      db.viewings.filter(v=>v.house===id).slice(0,5).map(v=>'<div class="tl-item"><b>'+esc(v.date)+' · '+((clientById(v.client)||{}).name||'')+'</b><span>'+esc(v.status)+(v.score?' · '+v.score+' 星':'')+'</span></div>').join('')+
      db.deals.filter(d=>d.house===id).map(d=>'<div class="tl-item"><b>成交单 '+d.id+' · '+fmt(d.price)+' 万</b><span>'+esc(d.stage)+'</span></div>').join('')+
      '</div></div>'+
    '<div class="detail-sec"><h4>状态流转</h4><div style="display:flex;gap:6px;flex-wrap:wrap">'+['待核验','在售','已下定','已下架','已成交'].map(s=>'<button class="btn sm '+(s===h.status?'primary':'')+'" data-action="set-house-status" data-id="'+h.id+'" data-status="'+s+'">'+s+'</button>').join('')+'</div></div>';
  showModal({title:'房源详情 · '+h.no,wide:true,body:b,footer:'<button class="btn" data-action="close-modal">关闭</button><button class="btn primary" data-action="edit-house" data-id="'+h.id+'">编辑房源</button>'});
}
function openClientDetail(id){
  const c=clientById(id);if(!c)return;
  const recs=db.viewings.filter(v=>v.client===id);
  let b='<div class="detail-sec"><h4>客户档案</h4><div class="kv">'+
    kv('姓名',c.name)+kv('电话',c.phone)+kv('类型 / 来源',c.type+' · '+c.source)+kv('当前阶段',c.stage)+
    kv('意向区域',c.districts)+kv('需求户型',c.layout||'不限')+kv('预算区间',fmt(c.budgetMin)+' - '+fmt(c.budgetMax)+' 万元')+kv('负责人',c.agent)+
    kv('最近跟进',c.lastFollow||'—')+kv('下次跟进',c.nextFollow||'—')+kv('累计带看',c.views+' 次')+kv('客户编号',c.id)+'</div></div>'+
    '<div class="detail-sec"><h4>需求备注</h4><div class="card pad" style="box-shadow:none;font-size:12px;color:#475569">'+esc(c.note||'暂无')+'</div></div>'+
    '<div class="detail-sec"><h4>跟进记录（'+(c.follows||[]).length+'）</h4><div class="timeline">';
  (c.follows||[]).slice().reverse().forEach(f=>{b+='<div class="tl-item"><b>'+esc(f.way)+'跟进：'+esc(f.content)+'</b><span>'+esc(f.date)+' · '+esc(c.agent)+'</span></div>';});
  if(!(c.follows||[]).length)b+='<div class="tl-item"><b>暂无跟进记录</b><span>建议尽快完成首次联系</span></div>';
  b+='</div></div><div class="detail-sec"><h4>关联带看（'+recs.length+'）</h4><div class="timeline">';
  recs.slice(0,8).forEach(v=>{const h=houseById(v.house);b+='<div class="tl-item"><b>'+esc(v.date)+' · '+(h?esc(h.title):'房源已删除')+'</b><span>'+esc(v.status)+(v.score?' · 意向 '+v.score+' 星':'')+'</span></div>';});
  if(!recs.length)b+='<div class="tl-item"><b>暂无带看记录</b><span>可前往「带看管理」创建预约</span></div>';
  b+='</div></div>';
  showModal({title:'客户详情 · '+c.name,wide:true,body:b,footer:'<button class="btn" data-action="close-modal">关闭</button><button class="btn" data-action="match" data-id="'+c.id+'">智能匹配房源</button><button class="btn" data-action="add-follow" data-id="'+c.id+'">记录跟进</button><button class="btn primary" data-action="edit-client" data-id="'+c.id+'">编辑客户</button>'});
}
function dealFields(){
  return [
    {key:'house',label:'成交房源',type:'select',options:db.houses.map(h=>h.id+' | '+h.title),required:true},
    {key:'client',label:'成交客户',type:'select',options:db.clients.map(c=>c.id+' | '+c.name),required:true},
    {key:'price',label:'成交价(万元)',type:'number',required:true,min:1},
    {key:'signDate',label:'签约日期',type:'date',value:TODAY,required:true},
    {key:'stage',label:'交易节点',type:'select',options:['已签约','贷款中','已过户','交付中','已完成'],required:true},
    {key:'rate',label:'佣金比例(%)',type:'number',required:true,min:0},
    {key:'agent',label:'业绩归属',type:'select',options:AGENTS,required:true}
  ];
}
function openDealForm(id){
  const d=id?db.deals.find(x=>x.id===id):null;
  const init=d?Object.assign({},d,{house:d.house+' | '+((houseById(d.house)||{}).title||''),client:d.client+' | '+((clientById(d.client)||{}).name||'')}):{stage:'已签约',rate:2,signDate:TODAY,agent:'林晓峰'};
  formModal(d?'编辑成交单 · '+d.id:'新增成交单',dealFields(),init,o=>{
    const hid=o.house.split(' | ')[0],cid=o.client.split(' | ')[0];
    const price=Number(o.price),rate=Number(o.rate);
    const rec={house:hid,client:cid,price,signDate:o.signDate,stage:o.stage,rate,commission:Math.round(price*rate)/100,agent:o.agent};
    if(d){Object.assign(d,rec);toast('成交单已更新','ok');}
    else{db.deals.push(Object.assign({id:nextId(db.deals,'D',4001)},rec));toast('成交单已创建','ok');}
    const h=houseById(hid),c=clientById(cid);
    if(h&&h.status!=='已成交')h.status='已下定';
    if(c&&c.stage!=='已成交')c.stage='强意向';
    addActivity('<b>'+o.agent+'</b> '+(d?'更新':'创建')+'成交单，成交价 '+fmt(price)+' 万');
  });
}

/* ---------- 业务动作 ---------- */
function addActivity(text){db.activities.unshift({time:'刚刚',text:esc(text)});if(db.activities.length>15)db.activities.pop();}
function exportCSV(kind){
  let head=[],rows=[],name='';
  if(kind==='house'){head=['编号','标题','区域','小区','户型','面积','挂牌价','状态','负责人','业主','录入日期'];rows=db.houses.map(h=>[h.no,h.title,h.district,h.community,h.layout,h.area,h.price,h.status,h.agent,h.owner,h.created]);name='房源清单';}
  else if(kind==='client'){head=['编号','姓名','电话','类型','来源','区域','预算下限','预算上限','阶段','负责人','下次跟进'];rows=db.clients.map(c=>[c.id,c.name,c.phone,c.type,c.source,c.districts,c.budgetMin,c.budgetMax,c.stage,c.agent,c.nextFollow]);name='客户清单';}
  else if(kind==='deal'){head=['编号','房源','客户','成交价','签约日期','节点','佣金','归属'];rows=db.deals.map(d=>[d.id,(houseById(d.house)||{}).title||'',(clientById(d.client)||{}).name||'',d.price,d.signDate,d.stage,d.commission,d.agent]);name='成交清单';}
  else{head=['指标','数值'];rows=[['房源总数',db.houses.length],['客户总数',db.clients.length],['带看总数',db.viewings.length],['成交单数',db.deals.length],['成交总额',db.deals.reduce((s,d)=>s+Number(d.price),0)],['佣金收入',db.deals.reduce((s,d)=>s+Number(d.commission),0)]];name='经营报表';}
  const csv='\ufeff'+[head,...rows].map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name+'_20261203.csv';a.click();URL.revokeObjectURL(a.href);
  toast('已导出 '+name+'（'+rows.length+' 行）','ok');
}
function backup(){
  const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download='qiju_crm_backup_20261203.json';a.click();URL.revokeObjectURL(a.href);
  toast('已备份 '+(db.houses.length+db.clients.length)+' 条核心档案','ok');
}
function doMatch(id){
  const c=clientById(id);if(!c)return;
  const score=h=>{let s=0;if(h.district&&c.districts.includes(h.district))s+=25;if(h.price>=Number(c.budgetMin)&&h.price<=Number(c.budgetMax))s+=25;if(h.layout===c.layout)s+=25;if(h.area>=50&&h.area<=220)s+=25;return s;};
  const list=db.houses.filter(h=>h.status==='在售').map(h=>({h,s:score(h)})).sort((a,b)=>b.s-a.s).slice(0,8);
  const b='<p class="muted" style="margin:0 0 14px;font-size:12px">依据意向区域、预算、户型、面积四个维度计算匹配度（各占 25%），从 '+db.houses.filter(h=>h.status==='在售').length+' 套在售房源中推荐 Top 8。</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>房源</th><th>区域</th><th>户型面积</th><th>挂牌价</th><th>匹配度</th></tr></thead><tbody>'+
    list.map(x=>'<tr><td class="main-cell"><b>'+esc(x.h.title)+'</b><span>'+esc(x.h.community)+'</span></td><td>'+esc(x.h.district)+'</td><td>'+esc(x.h.layout)+' · '+x.h.area+'㎡</td><td>'+fmt(x.h.price)+' 万</td><td><b style="color:#2563eb">'+x.s+'%</b><div style="height:3px;background:#eef4ff;border-radius:3px;margin-top:5px"><i style="display:block;height:100%;width:'+x.s+'%;background:#2563eb;border-radius:3px"></i></div></td></tr>').join('')+
    '</tbody></table></div>';
  showModal({title:'智能匹配 · '+c.name,wide:true,body:b,footer:'<button class="btn" data-action="close-modal">关闭</button>'});
}

/* ---------- 事件 ---------- */
document.addEventListener('click',e=>{
  const nav=e.target.closest('[data-nav]');if(nav){state.view=nav.dataset.nav;render();return;}
  const mask=e.target.closest('[data-mask]');if(mask&&e.target===mask){closeModal();return;}
  const t=e.target.closest('[data-action]');if(!t)return;
  const a=t.dataset.action,id=t.dataset.id,kind=t.dataset.kind;
  switch(a){
    case 'close-modal':closeModal();break;
    case 'reset-data':case 'regenerate':
      if(confirm('确定重新生成 100 套房源和 100 位客户？当前所有数据将被覆盖，建议先备份。')){db=genData();save();render();toast('已生成 100 房源 + 100 客户，并关联带看与成交数据','ok');}
      break;
    case 'backup':backup();break;
    case 'restore':$('#importFile').click();break;
    case 'goto':state.view=t.dataset.view;render();break;
    case 'done-task':db.tasks=db.tasks.filter(x=>x.id!==id);save();render();toast('任务已完成','ok');break;
    case 'show-notice':showModal({title:'消息提醒',body:'<div class="timeline"><div class="tl-item"><b>带看提醒</b><span>今日待确认带看 '+db.viewings.filter(v=>v.date.startsWith(TODAY)&&v.status!=='已完成').length+' 场</span></div><div class="tl-item"><b>跟进逾期</b><span>客户 '+db.clients.filter(c=>c.nextFollow&&c.nextFollow<TODAY).length+' 位</span></div><div class="tl-item"><b>待审批</b><span>议价审批申请 1 笔</span></div></div>',footer:'<button class="btn" data-action="close-modal">知道了</button>'});break;
    case 'add-house':formModal('新增房源',HOUSE_FIELDS,{status:'待核验',agent:'林晓峰',keyStatus:'有钥匙'},o=>{
      o.id=nextId(db.houses,'H',1001);o.no='SZ'+Date.now().toString().slice(-12);o.created=TODAY;
      o.price=Number(o.price);o.area=Number(o.area);o.floor=Number(o.floor);o.totalFloor=Number(o.totalFloor);
      db.houses.unshift(o);addActivity('<b>'+o.agent+'</b> 新增房源 <b>'+o.title+'</b>');toast('房源已创建','ok');});break;
    case 'edit-house':{const h=houseById(id);if(!h)break;formModal('编辑房源 · '+h.no,HOUSE_FIELDS,h,o=>{
      Object.assign(h,o,{price:Number(o.price),area:Number(o.area),floor:Number(o.floor),totalFloor:Number(o.totalFloor)});
      addActivity('<b>'+h.agent+'</b> 更新房源 <b>'+h.title+'</b>');toast('房源已更新','ok');});break;}
    case 'house-detail':openHouseDetail(id);break;
    case 'set-house-status':{const h=houseById(id);if(!h)break;h.status=t.dataset.status;save();closeModal();render();toast('房源状态已更新为「'+h.status+'」','ok');break;}
    case 'del-house':{const h=houseById(id);if(!h)break;
      if(confirm('确定删除房源「'+h.title+'」？关联带看与成交记录会保留但显示为已删除。')){db.houses=db.houses.filter(x=>x.id!==id);state.hsel.delete(id);addActivity('删除房源 <b>'+esc(h.title)+'</b>');save();render();toast('房源已删除','ok');}break;}
    case 'add-client':formModal('新增客户',CLIENT_FIELDS,{type:'购房',source:'线上平台',stage:'新线索',agent:'林晓峰',lastFollow:TODAY,views:0},o=>{
      o.id=nextId(db.clients,'C',2001);o.budgetMin=Number(o.budgetMin||0);o.budgetMax=Number(o.budgetMax||0);o.views=0;o.follows=[];
      db.clients.unshift(o);addActivity('<b>'+o.agent+'</b> 新建客户 <b>'+o.name+'</b>');toast('客户已创建','ok');});break;
    case 'edit-client':{const c=clientById(id);if(!c)break;formModal('编辑客户 · '+c.name,CLIENT_FIELDS,c,o=>{
      Object.assign(c,o,{budgetMin:Number(o.budgetMin||0),budgetMax:Number(o.budgetMax||0)});toast('客户已更新','ok');});break;}
    case 'client-detail':openClientDetail(id);break;
    case 'client-mode':state.cmode=t.dataset.mode;render();break;
    case 'add-follow':{const c=clientById(id);if(!c)break;
      formModal('记录跟进 · '+c.name,[
        {key:'way',label:'跟进方式',type:'select',options:['电话','微信','到访','带看'],required:true},
        {key:'date',label:'跟进日期',type:'date',value:TODAY,required:true},
        {key:'content',label:'跟进内容',type:'textarea',full:true,required:true},
        {key:'nextFollow',label:'下次跟进日期',type:'date'}
      ],{way:'电话',date:TODAY},o=>{
        c.follows=c.follows||[];c.follows.push(o);c.lastFollow=o.date;c.nextFollow=o.nextFollow||dstr(3);
        if(c.stage==='新线索')c.stage='跟进中';
        addActivity('<b>'+c.agent+'</b> 跟进客户 <b>'+c.name+'</b>');toast('跟进记录已保存','ok');});break;}
    case 'match':doMatch(id);break;
    case 'add-viewing':formModal('新增带看预约',[
      {key:'client',label:'客户',type:'select',options:db.clients.filter(c=>!['已成交','已流失'].includes(c.stage)).map(c=>c.id+' | '+c.name),required:true},
      {key:'house',label:'带看房源',type:'select',options:db.houses.filter(h=>h.status==='在售'||h.status==='已下定').map(h=>h.id+' | '+h.title),required:true},
      {key:'date',label:'预约时间',placeholder:'2026-12-05 14:30',required:true},
      {key:'agent',label:'带看经纪人',type:'select',options:AGENTS,required:true},
      {key:'status',label:'预约状态',type:'select',options:['待确认','已确认'],required:true}
    ],{status:'待确认',date:'2026-12-05 14:00',agent:'林晓峰'},o=>{
      const cid=o.client.split(' | ')[0],hid=o.house.split(' | ')[0];
      if(db.viewings.some(v=>v.date===o.date&&v.status!=='已取消'&&(v.house===hid||v.agent===o.agent))){toast('档期冲突：该房源或经纪人在此时间已有带看','warn');return false;}
      db.viewings.push({id:nextId(db.viewings,'V',3001),client:cid,house:hid,date:o.date,agent:o.agent,status:o.status,score:null,feedback:'',nextAction:''});
      const c=clientById(cid);if(c&&c.stage==='跟进中')c.stage='已带看';
      addActivity('<b>'+o.agent+'</b> 创建带看预约');toast('带看预约已创建','ok');});break;
    case 'finish-viewing':{const v=db.viewings.find(x=>x.id===id);if(!v)break;
      formModal('完成带看 · 录入反馈',[
        {key:'score',label:'客户意向评分',type:'select',options:['5','4','3','2','1'],required:true},
        {key:'feedback',label:'带看反馈',type:'textarea',full:true,required:true},
        {key:'nextAction',label:'下一步动作',type:'select',options:['复看','议价','继续找房','暂缓']}
      ],{score:'4'},o=>{
        v.status='已完成';v.score=Number(o.score);v.feedback=o.feedback;v.nextAction=o.nextAction;
        const c=clientById(v.client);if(c){c.views=(c.views||0)+1;if(v.score>=4)c.stage='强意向';}
        addActivity('<b>'+v.agent+'</b> 提交带看反馈（'+o.score+' 星）');toast('反馈已保存，已生成跟进任务','ok');});break;}
    case 'cancel-viewing':{const v=db.viewings.find(x=>x.id===id);if(!v)break;
      formModal('取消带看',[{key:'reason',label:'取消原因',type:'textarea',full:true,required:true}],{},o=>{v.status='已取消';v.feedback='取消原因：'+o.reason;toast('带看已取消，档期已释放','ok');});break;}
    case 'view-feedback':{const v=db.viewings.find(x=>x.id===id);if(!v)break;
      showModal({title:'带看反馈 · '+v.id,body:'<div class="kv">'+kv('客户',(clientById(v.client)||{}).name||'')+kv('房源',(houseById(v.house)||{}).title||'')+kv('时间',v.date)+kv('意向评分',(v.score||0)+' 星')+kv('下一步',v.nextAction||'—')+'</div><div class="detail-sec"><h4>反馈内容</h4><div class="card pad" style="box-shadow:none">'+esc(v.feedback||'暂无')+'</div></div>',footer:'<button class="btn" data-action="close-modal">关闭</button>'});break;}
    case 'add-deal':openDealForm(null);break;
    case 'edit-deal':openDealForm(id);break;
    case 'del-deal':{const d=db.deals.find(x=>x.id===id);if(!d)break;
      if(confirm('确定删除成交单 '+d.id+'？')){db.deals=db.deals.filter(x=>x.id!==id);save();render();toast('成交单已删除','ok');}break;}
    case 'advance-deal':{const d=db.deals.find(x=>x.id===id);if(!d)break;
      const order=['已签约','贷款中','已过户','交付中','已完成'],i=order.indexOf(d.stage);
      if(i<order.length-1){d.stage=order[i+1];
        if(d.stage==='已完成'){const h=houseById(d.house),c=clientById(d.client);if(h)h.status='已成交';if(c)c.stage='已成交';}
        addActivity('成交单 <b>'+d.id+'</b> 推进至「'+d.stage+'」');save();render();toast('已推进至「'+d.stage+'」','ok');}break;}
    case 'setting-tab':state.settingTab=t.dataset.tab;render();break;
    case 'toggle-perm':db.perms[t.dataset.i]=db.perms[t.dataset.i]===false;save();render();break;
    case 'export':exportCSV(kind);break;
    case 'page':state[t.dataset.target+'page']=Number(t.dataset.page);render();break;
    case 'page-size':state[t.dataset.target+'size']=Number(t.dataset.size||t.dataset.value);render();break;
    case 'sort':{const key=t.dataset.key,target=t.dataset.target;
      if(state[target+'sort']===key)state[target+'dir']=state[target+'dir']==='asc'?'desc':'asc';
      else{state[target+'sort']=key;state[target+'dir']='asc';}
      render();break;}
    case 'clear-filter':{
      if(kind==='h'){state.hq=state.hs=state.hd=state.ha=state.hmin=state.hmax='';state.hpage=1;}
      else{state.cq=state.cs=state.csrc=state.ca=state.cmin=state.cmax='';state.cpage=1;}
      render();toast('筛选条件已清空');break;}
    case 'bulk-clear':state[kind==='h'?'hsel':'csel'].clear();render();break;
    case 'bulk-status':{
      const opts=(t.dataset.options||'').split('|').filter(Boolean),sel=state[kind==='h'?'hsel':'csel'];
      if(!sel.size)break;
      formModal('批量改状态（已选 '+sel.size+' 项）',[{key:'status',label:'目标状态',type:'select',options:opts,required:true}],{status:opts[0]},o=>{
        const list=kind==='h'?db.houses:db.clients;
        list.forEach(x=>{if(sel.has(x.id)){if(kind==='h')x.status=o.status;else x.stage=o.status;}});
        sel.clear();addActivity('批量更新记录状态');toast('批量状态已更新','ok');});break;}
    case 'bulk-agent':{
      const sel=state[kind==='h'?'hsel':'csel'];if(!sel.size)break;
      formModal('批量分配经纪人（已选 '+sel.size+' 项）',[{key:'agent',label:'经纪人',type:'select',options:AGENTS,required:true}],{agent:'林晓峰'},o=>{
        const list=kind==='h'?db.houses:db.clients;list.forEach(x=>{if(sel.has(x.id))x.agent=o.agent;});
        sel.clear();toast('已批量分配给 '+o.agent,'ok');});break;}
    case 'bulk-delete':{
      const sel=state[kind==='h'?'hsel':'csel'];if(!sel.size)break;
      if(confirm('确定删除选中的 '+sel.size+' 条记录？该操作不可撤销。')){
        const key=kind==='h'?'houses':'clients';
        db[key]=db[key].filter(x=>!sel.has(x.id));sel.clear();save();render();toast('批量删除完成','ok');}break;}
  }
});
document.addEventListener('input',e=>{
  const f=e.target.closest('[data-filter]');if(!f)return;
  const k=f.dataset.filter;state[k]=f.value;
  if(['hq','hs','hd','ha','hmin','hmax'].includes(k))state.hpage=1;
  if(['cq','cs','csrc','ca','cmin','cmax'].includes(k))state.cpage=1;
  const pos=f.selectionStart;render();
  const el=$('[data-filter="'+k+'"]');if(el){el.focus();try{el.setSelectionRange(pos,pos);}catch(err){}}
});
document.addEventListener('change',e=>{
  const f=e.target.closest('[data-filter]');
  if(f&&f.tagName==='SELECT'){state[f.dataset.filter]=f.value;render();return;}
  const all=e.target.closest('[data-check-all]');
  if(all){const k=all.dataset.checkAll,sel=state[k==='h'?'hsel':'csel'];
    const rows=sortRows(k==='h'?filteredHouses():filteredClients(),state[k+'sort'],state[k+'dir']);
    const p=pageSlice(rows,state[k+'page'],state[k+'size']);
    p.list.forEach(x=>all.checked?sel.add(x.id):sel.delete(x.id));render();return;}
  const one=e.target.closest('[data-check]');
  if(one){const k=one.dataset.check,sel=state[k==='h'?'hsel':'csel'];one.checked?sel.add(one.dataset.id):sel.delete(one.dataset.id);render();return;}
  const ps=e.target.closest('[data-action="page-size"]');
  if(ps){state[ps.dataset.target+'size']=Number(ps.value);render();return;}
  if(e.target.id==='importFile'&&e.target.files&&e.target.files[0]){
    const file=e.target.files[0],reader=new FileReader();
    reader.onload=()=>{try{const o=JSON.parse(reader.result);
      if(!o||!Array.isArray(o.houses)||!Array.isArray(o.clients))throw new Error('数据结构不正确');
      o.version=VER;o.perms=o.perms||{};db=o;save();state.hsel.clear();state.csel.clear();render();
      toast('已恢复 '+db.houses.length+' 房源 / '+db.clients.length+' 客户','ok');
    }catch(err){toast('恢复失败：'+err.message,'warn');}};
    reader.readAsText(file);e.target.value='';
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeModal();
  if(e.key==='Enter'&&e.target.id==='globalSearch'){
    const q=e.target.value.trim();if(!q)return;
    state.hq=q;state.cq=q;state.view='houses';state.hpage=1;render();
    toast('已按「'+q+'」筛选房源；客户模块保留同一关键词');
  }
});

/* ---------- 对外接口（供云端协同层调用） ---------- */
db=load();
try{localStorage.setItem(STORE,JSON.stringify(db));}catch(e){}
render();
window.CRM={
  getDB:()=>db,
  setDB:o=>{db=o;},
  render,
  genData,
  toast,
  state,
  DISTRICTS,AGENTS,
  collections:()=>({houses:db.houses,clients:db.clients,viewings:db.viewings,deals:db.deals,tasks:db.tasks,activities:db.activities}),
  replaceCollection:(key,list)=>{if(key==='houses')db.houses=list;else if(key==='clients')db.clients=list;else if(key==='viewings')db.viewings=list;else if(key==='deals')db.deals=list;else if(key==='tasks')db.tasks=list;else if(key==='activities')db.activities=list;},
  saveLocal:()=>{try{localStorage.setItem(STORE,JSON.stringify(db));}catch(e){}},
  refresh:()=>{render();}
};
if(window.CloudCRM&&window.CloudCRM.start)window.CloudCRM.start();
})();
