/* 栖居二手房 CRM · 云端协同层
 * 负责：登录 / 团队工作区 / 云端读写 / 变更同步 / 成员邀请
 * 所有请求均通过 WorkBuddy Cloud SDK 发起，不在前端保存任何密钥。
 */
(function(){
'use strict';

const KEYS=['houses','clients','viewings','deals','tasks','activities'];
const TABLE={houses:'crm_houses',clients:'crm_clients',viewings:'crm_viewings',deals:'crm_deals',tasks:'crm_tasks',activities:'crm_activities'};
const DEMO_CODE='QJ-DEMO-2026';
const INVITE_CODES=[
  {code:'QJ-ADMIN-2026',role:'admin',name:'系统管理员',desc:'全部权限'},
  {code:'QJ-MANAGER-2026',role:'manager',name:'店长',desc:'门店管理'},
  {code:'QJ-AGENT-2026',role:'agent',name:'经纪人',desc:'业务操作'},
  {code:'QJ-REGION-2026',role:'regional',name:'区域经理',desc:'区域经营'}
];
const ROLE_NAME={admin:'系统管理员',manager:'店长',agent:'经纪人',regional:'区域经理',member:'成员'};

let cloud=null;
const S={session:null,uid:'',name:'',code:'',role:'',workspaceName:'',members:[],rev:0,snap:{},baseRevs:{},conflicts:[],ready:false,syncing:false,lastSync:'',pending:null,loginTab:'phone'};

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(msg,type){if(window.CRM)window.CRM.toast(msg,type);}
function unwrap(r,label){if(r&&r.error)throw new Error((label?label+'：':'')+(r.error.message||'请求失败'));return r?r.data:null;}
function randCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<8;i++)s+=a[Math.floor(Math.random()*a.length)];return 'QJ-'+s;}

/* ---------- 登录界面 ---------- */
function injectStyles(){
  const css=`
  .cg-mask{position:fixed;inset:0;z-index:9000;background:linear-gradient(135deg,#0f172a 0%,#1e3a8a 55%,#2563eb 100%);display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit}
  .cg-card{width:100%;max-width:430px;background:#fff;border-radius:20px;box-shadow:0 30px 80px rgba(2,6,23,.35);padding:32px;max-height:92vh;overflow:auto}
  .cg-brand{display:flex;align-items:center;gap:11px;margin-bottom:24px}
  .cg-brand .m{width:38px;height:38px;border-radius:11px;background:#2563eb;color:#fff;display:flex;align-items:center;justify-content:center}
  .cg-brand b{font-size:17px;display:block;color:#0f172a}
  .cg-brand small{font-size:10px;letter-spacing:1.5px;color:#94a3b8}
  .cg-card h2{font-size:20px;margin:0 0 6px;color:#0f172a}
  .cg-card .sub{font-size:12px;color:#64748b;margin:0 0 22px;line-height:1.7}
  .cg-tabs{display:flex;background:#f1f5f9;border-radius:10px;padding:3px;margin-bottom:18px}
  .cg-tabs button{flex:1;border:0;background:transparent;padding:9px;border-radius:8px;font-size:13px;color:#64748b;cursor:pointer}
  .cg-tabs button.on{background:#fff;color:#2563eb;font-weight:700;box-shadow:0 1px 4px rgba(15,23,42,.1)}
  .cg-field{margin-bottom:13px}
  .cg-field label{display:block;font-size:11.5px;color:#475569;font-weight:700;margin-bottom:6px}
  .cg-field input{width:100%;box-sizing:border-box;border:1px solid #dbe3ef;border-radius:9px;padding:11px 12px;font-size:13px;outline:none;background:#fff;color:#0f172a}
  .cg-field input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
  .cg-row{display:flex;gap:8px}
  .cg-row input{flex:1}
  .cg-btn{width:100%;border:0;border-radius:9px;padding:12px;font-size:13.5px;font-weight:700;cursor:pointer;background:#2563eb;color:#fff;margin-top:4px}
  .cg-btn:hover{background:#1d4ed8}
  .cg-btn.ghost{background:#f8fafc;color:#334155;border:1px solid #e2e8f0;margin-top:9px}
  .cg-btn:disabled{opacity:.6;cursor:not-allowed}
  .cg-err{color:#dc2626;font-size:11.5px;min-height:17px;margin-top:8px}
  .cg-hint{font-size:11px;color:#94a3b8;line-height:1.7;margin-top:14px;border-top:1px solid #eef2f7;padding-top:13px}
  .cg-note{background:#eff6ff;border:1px solid #dbeafe;color:#1e40af;border-radius:9px;padding:10px 12px;font-size:11.5px;line-height:1.7;margin-bottom:16px}
  .cg-members{display:flex;flex-direction:column;gap:8px;margin:14px 0}
  .cg-member{display:flex;align-items:center;gap:9px;border:1px solid #eef2f7;border-radius:9px;padding:9px 11px}
  .cg-member .av{width:28px;height:28px;border-radius:50%;background:#eef4ff;color:#2563eb;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700}
  .cg-member b{font-size:12.5px;color:#0f172a;display:block}
  .cg-member small{font-size:10.5px;color:#94a3b8}
  .cg-code{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:1.2px;font-weight:800;color:#1d4ed8;background:#eff6ff;border:1px dashed #93c5fd;border-radius:8px;padding:11px;text-align:center;font-size:15px;margin:10px 0}
  .cg-invites{background:#f8fafc;border:1px solid #eef2f7;border-radius:9px;padding:11px 13px;margin-top:13px}
  .cg-invites b{display:block;font-size:10.5px;letter-spacing:.6px;color:#94a3b8;margin-bottom:7px}
  .cg-invite-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-top:1px solid #eef2f7;font-size:11.5px;color:#475569}
  .cg-invite-row:first-of-type{border-top:0}
  .cg-invite-row code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px;font-weight:800;color:#1d4ed8;cursor:pointer}
  .cg-invite-row code:hover{text-decoration:underline}
  .cg-loading{display:flex;align-items:center;justify-content:center;gap:10px;color:#64748b;font-size:13px;padding:26px 0}
  .cg-spin{width:17px;height:17px;border:2px solid #dbeafe;border-top-color:#2563eb;border-radius:50%;animation:cgspin .8s linear infinite}
  @keyframes cgspin{to{transform:rotate(360deg)}}
  .cf-mask{position:fixed;inset:0;z-index:9500;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(2px)}
  .cf-card{background:#fff;border-radius:16px;width:min(780px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 30px 80px rgba(2,6,23,.35);font-family:inherit}
  .cf-hd{padding:17px 21px;border-bottom:1px solid #eef2f7;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .cf-hd b{font-size:16px;color:#0f172a;margin-right:auto}
  .cf-hd .sub{font-size:11.5px;color:#64748b;width:100%;line-height:1.6}
  .cf-bd{padding:16px 21px;overflow:auto}
  .cf-rec{border:1px solid #e2e8f0;border-radius:11px;margin-bottom:13px;overflow:hidden}
  .cf-rec-hd{background:#f8fafc;padding:9px 13px;font-size:12.5px;font-weight:700;color:#0f172a;display:flex;justify-content:space-between;gap:10px}
  .cf-rec-hd span:last-child{font-size:11px;font-weight:600;color:#b45309}
  .cf-fld{padding:11px 13px;border-top:1px solid #f1f5f9}
  .cf-fld-t{font-size:12px;font-weight:700;color:#334155;margin-bottom:7px}
  .cf-tag{font-size:10px;background:#fef3c7;color:#92400e;border-radius:5px;padding:1px 5px;margin-left:6px;font-weight:600}
  .cf-vals{display:flex;gap:10px}
  .cf-opt{flex:1;min-width:0;border:1.5px solid #e2e8f0;border-radius:9px;padding:9px 11px;cursor:pointer;background:#fff;text-align:left;font-family:inherit;transition:.15s}
  .cf-opt:hover{border-color:#93c5fd}
  .cf-opt.on{border-color:#2563eb;background:#eff6ff;box-shadow:0 0 0 3px rgba(37,99,235,.08)}
  .cf-opt .t{font-size:10.5px;color:#64748b;font-weight:700;margin-bottom:5px;display:flex;justify-content:space-between}
  .cf-opt.on .t{color:#1d4ed8}
  .cf-opt .v{display:block;font-size:12px;color:#0f172a;word-break:break-all;max-height:58px;overflow:auto}
  .cf-ft{padding:13px 21px;border-top:1px solid #eef2f7;display:flex;justify-content:flex-end;gap:9px}
  .cf-btn{border:1px solid #e2e8f0;background:#fff;color:#334155;border-radius:8px;padding:9px 15px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit}
  .cf-btn:hover{background:#f8fafc}
  .cf-btn.primary{border-color:#2563eb;background:#2563eb;color:#fff}
  .cf-btn.primary:hover{background:#1d4ed8}
  .cf-btn.ghost{border-color:transparent;background:transparent;color:#64748b}
  `;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const mask=document.createElement('div');mask.id='cloudGate';mask.className='cg-mask';
  mask.innerHTML='<div class="cg-card"><div class="cg-brand"><span class="m"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.8V21h14V9.8"/></svg></span><span><b>栖居 CRM</b><small>TEAM CLOUD EDITION</small></span></div><div id="cgBody"></div></div>';
  document.body.appendChild(mask);
}
function gate(html){const el=document.getElementById('cloudGate');if(el){el.style.display='flex';document.getElementById('cgBody').innerHTML=html;}}
function hideGate(){const el=document.getElementById('cloudGate');if(el)el.style.display='none';}
function loading(text){gate('<div class="cg-loading"><span class="cg-spin"></span>'+esc(text)+'</div>');}

function loginView(err){
  const tab=S.loginTab||'phone',phone=tab==='phone',invite=tab==='invite';
  const tabs='<div class="cg-tabs"><button data-cg="tab" data-tab="phone" class="'+(phone?'on':'')+'">手机号登录</button><button data-cg="tab" data-tab="email" class="'+(tab==='email'?'on':'')+'">邮箱登录</button><button data-cg="tab" data-tab="invite" class="'+(invite?'on':'')+'">邀请码登录</button></div>';
  const errBox='<div class="cg-err" id="cgErr">'+(err?esc(err):'')+'</div>';
  if(invite){
    const rows=INVITE_CODES.map(x=>'<div class="cg-invite-row"><span>'+esc(x.name)+' · '+esc(x.desc)+'</span><code data-cg="fill-invite" data-code="'+x.code+'">'+x.code+'</code></div>').join('');
    gate('<h2>邀请码登录</h2><p class="sub">输入角色邀请码即可进入演示团队，无需验证码。四个角色看到的数据范围与权限不同。</p>'+
      tabs+'<div class="cg-field"><label>角色邀请码</label><input id="cgInvite" placeholder="例如：QJ-AGENT-2026" autocomplete="off"></div>'+
      '<button class="cg-btn" data-cg="invite-login">进入演示团队</button>'+errBox+
      '<div class="cg-invites"><b>演示邀请码（点击自动填入）</b>'+rows+'</div>'+
      '<div class="cg-hint">邀请码登录使用演示团队的共享数据，与手机号 / 微信登录的团队成员数据互通，改动同样实时同步。</div>');
    return;
  }
  gate('<h2>登录团队工作区</h2><p class="sub">登录后即可与同事共享房源、客户和成交数据，手机与电脑自动同步。</p>'+
    tabs+'<div class="cg-field"><label>'+(phone?'手机号':'邮箱地址')+'</label><input id="cgAccount" type="'+(phone?'tel':'email')+'" placeholder="'+(phone?'请输入 11 位手机号':'name@example.com')+'" autocomplete="off"></div>'+
    '<div class="cg-field"><label>验证码</label><div class="cg-row"><input id="cgCode" placeholder="请输入验证码" autocomplete="one-time-code"><button class="cg-btn ghost" style="width:106px;margin:0" data-cg="send">获取验证码</button></div></div>'+
    '<button class="cg-btn" data-cg="login">登录 / 注册</button>'+
    '<button class="cg-btn ghost" data-cg="wechat">使用微信登录</button>'+errBox+
    '<div class="cg-hint">首次登录会自动创建你的账号。验证码由云平台发送，本系统不保存密码。微信登录在应用发布后可用。</div>');
}
function setErr(msg){const el=document.getElementById('cgErr');if(el)el.textContent=msg||'';}
function accountValue(){const el=document.getElementById('cgAccount');return el?el.value.trim():'';}
function codeValue(){const el=document.getElementById('cgCode');return el?el.value.trim():'';}

async function sendCode(){
  const v=accountValue();setErr('');
  if(S.loginTab==='phone'&&!/^1\d{10}$/.test(v)){setErr('请输入正确的 11 位手机号');return;}
  if(S.loginTab==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){setErr('请输入正确的邮箱地址');return;}
  const btn=document.querySelector('[data-cg="send"]');if(btn)btn.disabled=true;
  try{
    const payload=S.loginTab==='phone'?{phone:v}:{email:v};
    const sent=await cloud.auth.sendOtp(payload);
    if(sent.error)throw new Error(sent.error.message||'验证码发送失败');
    const d=sent.data||{};
    S.pending={kind:S.loginTab,recipient:v,verificationId:d.verificationId||d.verification_id,isExistingUser:!!(d.isExistingUser||d.is_existing_user),challenge:d};
    toast('验证码已发送，请查收','ok');
    if(btn)btn.textContent='重新发送';
  }catch(e){setErr(e.message||'验证码发送失败');}
  finally{if(btn)btn.disabled=false;}
}
async function submitLogin(){
  const v=accountValue(),code=codeValue();setErr('');
  const p=S.pending;
  if(!p||p.recipient!==v||!p.verificationId){setErr('请先获取当前账号的验证码');return;}
  if(!code){setErr('请输入验证码');return;}
  const btn=document.querySelector('[data-cg="login"]');if(btn)btn.disabled=true;
  try{
    const base={verificationId:p.verificationId,isExistingUser:p.isExistingUser,token:code};
    const r=await cloud.auth.verifyOtp(p.kind==='phone'?Object.assign({phone:v},base):Object.assign({email:v},base));
    if(r.error)throw new Error(r.error.message||'验证码错误');
    S.pending=null;
    const {data:session,error}=await cloud.auth.getSession();
    if(error||!session)throw new Error((error&&error.message)||'登录未完成，请重试');
    await onSession(session);
  }catch(e){setErr(e.message||'登录失败');}
  finally{if(btn)btn.disabled=false;}
}
async function wechatLogin(){
  setErr('');
  try{
    const {data,error}=await cloud.auth.signInWithOAuth({provider:'wechat',redirectTo:location.origin});
    if(error)throw new Error(error.message||'微信登录未开启或暂不可用');
    if(!data||!data.url)throw new Error('未获取到微信登录地址');
    location.assign(data.url);
  }catch(e){setErr(e.message||'微信登录失败');}
}
async function inviteLogin(){
  setErr('');
  const el=document.getElementById('cgInvite'),code=(el&&el.value.trim().toUpperCase())||'';
  if(!code){setErr('请输入邀请码');return;}
  loading('正在校验邀请码…');
  try{
    const r=await cloud.database.from('crm_invite_codes').select('code,workspace_code,role,display_name').eq('code',code).eq('active',true).maybeSingle();
    if(r.error)throw new Error(r.error.message||'邀请码校验失败');
    const info=r.data;
    if(!info)throw new Error('邀请码无效或已停用，请核对后重试');
    const local=INVITE_CODES.find(x=>x.code===code);
    S.session={user:{id:'invite-'+(info.role||'member'),name:info.display_name||(local&&local.name)||'演示用户'}};
    S.uid='invite-'+(info.role||'member');
    S.name=info.display_name||(local&&local.name)||'演示用户';
    S.role=info.role||'member';
    S.inviteCode=code;
    renderUser();
    await enterWorkspace(info.workspace_code||DEMO_CODE,S.role);
  }catch(e){loginView(e.message||'邀请码登录失败');}
}

/* ---------- 团队工作区 ---------- */
function teamSetupView(err){
  gate('<h2>创建或加入团队</h2><p class="sub">团队内所有成员共享同一套房源与客户数据；邀请码是加入团队的唯一凭证，请仅分享给同事。</p>'+
    '<div class="cg-note">演示团队邀请码：<b>'+DEMO_CODE+'</b>，加入后会自动把本地的 100 套房源与 100 位客户同步到云端。</div>'+
    '<div class="cg-field"><label>团队名称（新建时填写）</label><input id="cgTeamName" placeholder="例如：中央大街店"></div>'+
    '<button class="cg-btn" data-cg="create-team">创建团队并进入</button>'+
    '<div style="height:1px;background:#eef2f7;margin:20px 0"></div>'+
    '<div class="cg-field"><label>邀请码（加入已有团队）</label><input id="cgJoinCode" placeholder="例如：'+DEMO_CODE+'" autocomplete="off"></div>'+
    '<button class="cg-btn ghost" data-cg="join-team">加入团队</button>'+
    '<div class="cg-err" id="cgErr">'+(err?esc(err):'')+'</div>');
}
async function createTeam(){
  const nameEl=document.getElementById('cgTeamName'),name=(nameEl&&nameEl.value.trim())||'我的团队';
  loading('正在创建团队…');
  try{
    const code=randCode();
    const ws=unwrap(await cloud.database.from('crm_workspaces').insert({code,name,created_by:S.uid}).select());
    if(!ws||!ws.length)throw new Error('团队创建失败，请重试');
    unwrap(await cloud.database.from('crm_profiles').insert({workspace_code:code,display_name:S.name,role:'admin'}).select());
    unwrap(await cloud.database.from('crm_meta').insert({workspace_code:code,rev:0}).select());
    await enterWorkspace(code,'admin');
  }catch(e){teamSetupView(e.message||'创建团队失败');}
}
async function joinTeam(){
  const el=document.getElementById('cgJoinCode'),code=(el&&el.value.trim().toUpperCase())||'';
  if(!code){teamSetupView('请输入邀请码');return;}
  loading('正在加入团队…');
  try{
    const r=await cloud.database.from('crm_profiles').insert({workspace_code:code,display_name:S.name,role:'member'}).select();
    if(r.error){
      if(r.error.code==='23503')throw new Error('邀请码不存在，请向同事确认');
      if(r.error.code==='23505')throw new Error('你已加入该团队，请重新登录');
      throw new Error(r.error.message||'加入失败');
    }
    await enterWorkspace(code,'member');
  }catch(e){teamSetupView(e.message||'加入团队失败');}
}

/* ---------- 数据读写 ---------- */
function payloadOf(item){const o=Object.assign({},item);if(!o.id)o.id='X'+Date.now().toString(36);return o;}
function localSnapshots(){
  const all=window.CRM.collections(),out={};
  KEYS.forEach(k=>{out[k]={};(all[k]||[]).forEach(it=>{out[k][String(it.id)]=JSON.stringify(payloadOf(it));});});
  return out;
}
async function enterWorkspace(code,role){
  loading('正在加载团队数据…');
  S.code=code;S.role=role;
  const ws=unwrap(await cloud.database.from('crm_workspaces').select('name').eq('code',code).maybeSingle(),'读取团队信息失败');
  S.workspaceName=(ws&&ws.name)||'团队工作区';
  const prs=unwrap(await cloud.database.from('crm_profiles').select('user_id,display_name,role').eq('workspace_code',code).order('created_at'),'');
  S.members=prs||[];
  await loadCloud(true);
  S.ready=true;S.lastSync=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
  hideGate();renderUser();window.CRM.refresh();
  toast('已连接团队「'+S.workspaceName+'」','ok');
  startPolling();
}
const COLL_LABEL={houses:'房源',clients:'客户',viewings:'带看',deals:'成交',tasks:'待办',activities:'动态'};
const FIELD_LABEL={title:'房源标题',name:'姓名 / 名称',phone:'联系电话',ownerPhone:'业主电话',price:'价格',area:'面积',status:'状态',stage:'阶段',
  district:'区域',community:'小区',agent:'经纪人',owner:'负责人',source:'来源',budgetMin:'预算下限',budgetMax:'预算上限',
  date:'预约时间',client:'客户',house:'带看房源',feedback:'带看反馈',rating:'评分',stageIndex:'交易节点',amount:'成交金额',
  commission:'佣金',note:'备注',time:'时间',text:'内容',due:'截止时间',content:'内容',id:'编号'};
function collLabel(k){return COLL_LABEL[k]||'记录';}
function fieldLabel(f){return FIELD_LABEL[f]||f;}
function changedFields(oldJson,nowJson){
  const a=oldJson?JSON.parse(oldJson):{},b=JSON.parse(nowJson),out=[];
  const keys=new Set(Object.keys(a).concat(Object.keys(b)));
  keys.forEach(k=>{if(k!=='id'&&JSON.stringify(a[k])!==JSON.stringify(b[k]))out.push(k);});
  return out;
}
function recordTitle(item,uid){return String((item&&(item.title||item.name||item.client||item.community||item.id))||uid);}
function conflictOf(key,uid,local,remote,details,remoteRevs,deleted){
  return {key,uid,label:collLabel(key),title:recordTitle(local||remote,uid),local:local||null,remote:remote||null,
    remoteRevs:remoteRevs||{},deleted:!!deleted,
    fields:details.map(d=>({field:d.field,label:fieldLabel(d.field),mine:d.mine,theirs:d.theirs,choice:''}))};
}

async function loadCloud(first){
  const results=await Promise.all(KEYS.map(k=>cloud.database.from(TABLE[k]).select('uid,payload,field_rev').eq('workspace_code',S.code).order('uid')));
  const next={};const nextRev={};const counts={};
  results.forEach((r,i)=>{
    if(r.error)throw new Error('读取'+(i+1)+'类数据失败：'+r.error.message);
    const k=KEYS[i];next[k]={};nextRev[k]={};counts[k]=(r.data||[]).length;
    (r.data||[]).forEach(row=>{const p=Object.assign({},row.payload||{});p.id=row.uid;next[k][row.uid]=JSON.stringify(p);nextRev[k][row.uid]=Object.assign({},row.field_rev||{});});
  });
  const meta=unwrap(await cloud.database.from('crm_meta').select('rev').eq('workspace_code',S.code).maybeSingle(),'');
  S.rev=Number((meta&&meta.rev)||0);
  const empty=KEYS.every(k=>counts[k]===0);
  if(first&&empty){
    const local=window.CRM.collections();
    if((local.houses||[]).length>=100&&(local.clients||[]).length>=100){
      toast('云端是空的，正在上传本地 100+100 数据…');
      await uploadLocal();
      return loadCloud(false);
    }
  }
  const current=window.CRM.collections();
  const gone=[],dirty=[];
  KEYS.forEach(k=>{
    Object.keys(S.snap[k]||{}).forEach(uid=>{
      const local=(current[k]||[]).find(x=>String(x.id)===uid);
      if(!local||JSON.stringify(local)===S.snap[k][uid])return;
      if(!(uid in next[k])){
        gone.push(conflictOf(k,uid,local,null,[{field:'__record__',mine:local,theirs:null}],{},true));
      }else{
        dirty.push({key:k,uid,local});
      }
    });
  });
  if(gone.length)S.conflicts=S.conflicts.concat(gone);
  S.snap=next;S.baseRevs=nextRev;
  const pending=S.conflicts.map(c=>({key:c.key,uid:c.uid,local:c.local,remoteRevs:c.remoteRevs,deleted:c.deleted}));
  const merged={};
  KEYS.forEach(k=>{
    const list=Object.keys(next[k]).map(uid=>JSON.parse(next[k][uid]));
    pending.forEach(p=>{
      if(p.key!==k||!p.local)return;
      const idx=list.findIndex(x=>String(x.id)===p.uid);
      if(idx>=0)list[idx]=p.local;else list.push(p.local);
      S.snap[k][p.uid]=JSON.stringify(p.local);
      S.baseRevs[k][p.uid]=Object.assign({},p.remoteRevs||{});
    });
    dirty.forEach(p=>{
      if(p.key!==k||pending.some(x=>x.key===k&&x.uid===p.uid))return;
      const idx=list.findIndex(x=>String(x.id)===p.uid);
      if(idx>=0)list[idx]=p.local;
    });
    merged[k]=list;
  });
  window.CRM.setDB(Object.assign(window.CRM.getDB(),merged));
  window.CRM.saveLocal();
  S.lastSync=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
  if(S.conflicts.length)showConflictModal();
}
async function uploadLocal(){
  const all=window.CRM.collections();
  for(const k of KEYS){
    const rows=(all[k]||[]).map(item=>({uid:String(item.id),workspace_code:S.code,payload:payloadOf(item),owner_name:S.name}));
    for(let i=0;i<rows.length;i+=50){
      const r=await cloud.database.from(TABLE[k]).insert(rows.slice(i,i+50));
      if(r.error)throw new Error('上传'+k+'失败：'+r.error.message);
    }
  }
  await cloud.database.rpc('crm_bump_rev',{p_code:S.code});
}
async function pushChanges(){
  if(!S.ready||S.syncing||!cloud)return;
  if(S.conflicts.length){showConflictModal();toast('请先处理 '+S.conflicts.length+' 处字段冲突','warn');return;}
  S.syncing=true;
  try{
    const cur=localSnapshots(),tasks=[],pending=[];
    let needBump=false;
    for(const k of KEYS){
      const old=S.snap[k]||{},now=cur[k]||{};
      const changed=Object.keys(now).filter(uid=>old[uid]!==now[uid]);
      const removed=Object.keys(old).filter(uid=>!(uid in now));
      const updates=changed.filter(uid=>uid in old),inserts=changed.filter(uid=>!(uid in old));
      for(const uid of updates.concat(inserts)){
        const payload=JSON.parse(now[uid]);
        const fields=uid in old?changedFields(old[uid],now[uid]):Object.keys(payload).filter(f=>f!=='id');
        if(!fields.length)continue;
        const base=uid in old?((S.baseRevs[k]&&S.baseRevs[k][uid])||{}):{};
        tasks.push((async()=>{
          const r=await cloud.database.rpc('crm_commit',{p_table:TABLE[k],p_uid:uid,p_ws:S.code,p_payload:payload,
            p_fields:fields,p_base_revs:base,p_owner_name:S.name});
          if(r&&r.error)throw new Error(r.error.message||'提交失败');
          const res=r.data||{};
          if(S.baseRevs[k])S.baseRevs[k][uid]=Object.assign({},res.field_rev||{});
          if(res.conflicts&&res.conflicts.length){
            pending.push(conflictOf(k,uid,payload,res.payload||{},res.conflicts,res.field_rev||{},false));
          }
        })());
      }
      if(removed.length){
        tasks.push(cloud.database.from(TABLE[k]).delete().in('uid',removed).eq('workspace_code',S.code).then(r=>{if(r&&r.error)throw new Error(r.error.message||'删除同步失败');}));
        needBump=true;
      }
    }
    if(!tasks.length){S.syncing=false;return;}
    await Promise.all(tasks);
    S.snap=cur;
    if(pending.length){
      pending.forEach(c=>{S.snap[c.key][c.uid]=JSON.stringify(c.local);});
      S.conflicts=S.conflicts.concat(pending);
    }
    if(needBump)await cloud.database.rpc('crm_bump_rev',{p_code:S.code});
    S.lastSync=new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
    if(window.CRM)window.CRM.refresh();
    if(pending.length){showConflictModal();toast('检测到 '+pending.length+' 条记录的字段冲突，请确认','warn');}
  }catch(e){
    toast('云端同步失败：'+(e.message||'请稍后重试'),'warn');
  }finally{S.syncing=false;}
}

/* ---------- 字段级冲突解决 ---------- */
function hiddenConflictBox(){return document.getElementById('cfRoot')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'cfRoot'}));}
function hideConflictModal(){const box=document.getElementById('cfRoot');if(box)box.innerHTML='';}
function showConflictModal(){
  if(!S.conflicts.length){hideConflictModal();return;}
  const box=hiddenConflictBox();
  const txt=v=>v==null?'（空）':(typeof v==='object'?JSON.stringify(v):String(v));
  const records=S.conflicts.map((c,i)=>{
    const fields=c.fields.map((f,j)=>{
      const mine=f.choice==='mine',theirs=f.choice==='theirs';
      const opt=(kind,label,value,on)=>'<button class="cf-opt '+(on?'on':'')+'" data-cf="'+kind+'" data-i="'+i+'" data-j="'+j+'">'+
        '<span class="t"><b>'+label+'</b><span>'+(on?'已选择 ✓':'点击采用')+'</span></span><span class="v">'+esc(txt(value))+'</span></button>';
      return '<div class="cf-fld"><div class="cf-fld-t">'+esc(f.label)+'<span class="cf-tag">'+(c.deleted?'远端已删除':'双方同时修改')+'</span></div>'+
        '<div class="cf-vals">'+opt('mine','我的修改',f.mine,mine)+opt('theirs','云端最新',f.theirs,theirs)+'</div></div>';
    }).join('');
    return '<div class="cf-rec"><div class="cf-rec-hd"><span>'+esc(c.label)+' · '+esc(c.title)+'</span><span>'+c.fields.length+' 个待确认字段</span></div>'+fields+'</div>';
  }).join('');
  box.innerHTML='<div class="cf-mask"><div class="cf-card">'+
    '<div class="cf-hd"><b>字段级冲突提示</b><button class="cf-btn" data-cf="all-mine">全部采用我的</button><button class="cf-btn" data-cf="all-theirs">全部采用云端</button>'+
    '<span class="sub">同一字段被你和同事先后修改，系统不会自动覆盖。逐字段选择保留哪一版后提交，其余未冲突字段已自动合并。</span></div>'+
    '<div class="cf-bd">'+records+'</div>'+
    '<div class="cf-ft"><button class="cf-btn ghost" data-cf="cancel">稍后处理</button><button class="cf-btn primary" data-cf="submit">提交解决方案</button></div></div></div>';
}
async function applyResolution(fallback){
  if(!S.conflicts.length)return 0;
  const list=S.conflicts.slice(),tasks=[];
  for(const c of list){
    if(c.deleted){
      const f=c.fields[0],choice=f.choice||fallback||'mine';
      const coll=window.CRM.collections()[c.key]||[];
      const idx=coll.findIndex(x=>String(x.id)===c.uid);
      if(choice==='theirs'){
        if(idx>=0)coll.splice(idx,1);
        window.CRM.replaceCollection(c.key,coll.slice());
        S.snap[c.key][c.uid]=JSON.stringify(null);
      }else{
        const payload=Object.assign({},c.local||{id:c.uid});payload.id=c.uid;
        if(idx>=0)coll[idx]=payload;else coll.push(payload);
        window.CRM.replaceCollection(c.key,coll.slice());
        S.snap[c.key][c.uid]=JSON.stringify(payload);
        tasks.push(cloud.database.rpc('crm_commit',{p_table:TABLE[c.key],p_uid:c.uid,p_ws:S.code,p_payload:payload,
          p_fields:Object.keys(payload).filter(x=>x!=='id'),p_base_revs:{},p_owner_name:S.name}).then(r=>{
          if(r&&r.error)throw new Error(r.error.message||'恢复记录失败');
        }));
      }
      continue;
    }
    const final=Object.assign({},c.remote||{}),mineFields=[];
    c.fields.forEach(f=>{
      const choice=f.choice||fallback||'mine';
      final[f.field]=choice==='mine'?f.mine:f.theirs;
      if(choice==='mine')mineFields.push(f.field);
    });
    final.id=c.uid;
    const coll=window.CRM.collections()[c.key]||[];
    const idx=coll.findIndex(x=>String(x.id)===c.uid);
    if(idx>=0)coll[idx]=final;else coll.push(final);
    window.CRM.replaceCollection(c.key,coll.slice());
    S.snap[c.key][c.uid]=JSON.stringify(final);
    if(mineFields.length){
      tasks.push((async()=>{
        const r=await cloud.database.rpc('crm_commit',{p_table:TABLE[c.key],p_uid:c.uid,p_ws:S.code,p_payload:final,
          p_fields:mineFields,p_base_revs:c.remoteRevs,p_owner_name:S.name});
        if(r&&r.error)throw new Error(r.error.message||'冲突解决失败');
        if(r.data&&r.data.conflicts&&r.data.conflicts.length)throw new Error('解决后仍有冲突，请重试');
        if(S.baseRevs[c.key])S.baseRevs[c.key][c.uid]=Object.assign({},(r.data||{}).field_rev||{});
      })());
    }else if(S.baseRevs[c.key])S.baseRevs[c.key][c.uid]=Object.assign({},c.remoteRevs||{});
  }
  if(tasks.length)await Promise.all(tasks);
  S.conflicts=[];
  if(window.CRM){window.CRM.saveLocal();window.CRM.refresh();}
  hideConflictModal();
  toast('已解决 '+list.length+' 条记录的字段冲突','ok');
  return list.length;
}
function startPolling(){
  if(S.timer)clearInterval(S.timer);
  S.timer=setInterval(async()=>{
    if(!S.ready||S.syncing)return;
    try{
      const {data,error}=await cloud.database.from('crm_meta').select('rev').eq('workspace_code',S.code).maybeSingle();
      if(error)return;
      if(Number(data&&data.rev)!==S.rev){
        await loadCloud(false);
        window.CRM.refresh();
        toast('已同步团队成员的最新修改','ok');
      }
    }catch(e){}
  },10000);
}

/* ---------- 界面辅助 ---------- */
function roleName(r){return ROLE_NAME[r]||'成员';}
function renderUser(){
  const chip=document.getElementById('userChip');
  if(chip){
    const initial=(S.name||'U').slice(0,1);
    chip.innerHTML='<div class="avatar">'+esc(initial)+'</div><div><b>'+esc(S.name)+'</b><small>'+esc(S.workspaceName||'团队工作区')+' · '+esc(roleName(S.role))+'</small></div>';
  }
}
function syncInfo(){
  if(!S.ready)return '云端连接中…';
  const warn=S.conflicts.length?' · 【'+S.conflicts.length+' 处字段冲突待处理】':'';
  return '云端已同步'+warn+' · '+esc(S.workspaceName)+' · '+S.lastSync+' · 房源 '+window.CRM.getDB().houses.length+' / 客户 '+window.CRM.getDB().clients.length;
}
function displayName(){return S.name||'林晓峰';}
function teamModal(){
  const rows=S.members.map(m=>'<div class="cg-member"><span class="av">'+esc((m.display_name||'成').slice(0,1))+'</span><div><b>'+esc(m.display_name||'成员')+'</b><small>'+esc(roleName(m.role))+(m.user_id===S.uid?' · 我':'')+'</small></div></div>').join('');
  const body='<div class="cg-note">团队：<b>'+esc(S.workspaceName)+'</b>　邀请码：<b>'+esc(S.code)+'</b></div>'+
    '<div class="cg-code">'+esc(S.code)+'</div>'+
    '<p class="muted" style="font-size:11.5px;line-height:1.7">把邀请码发给同事，对方登录后选择「加入团队」即可共享数据。所有成员可在同一团队内编辑房源、客户和成交记录，改动约 10 秒内自动同步到其他设备。</p>'+
    '<div class="cg-members">'+rows+'</div>'+
    '<button class="btn" data-action="copy-code" data-code="'+esc(S.code)+'">复制邀请码</button>';
  if(window.CRM){
    const modal=document.getElementById('modalRoot');
    modal.innerHTML='<div class="modal-mask" data-mask><div class="modal"><div class="modal-hd"><h3>团队成员与邀请</h3><button class="x" data-action="close-modal">×</button></div><div class="modal-bd">'+body+'</div><div class="modal-ft"><button class="btn" data-action="close-modal">关闭</button></div></div></div>';
  }
}

/* ---------- 启动 ---------- */
async function restoreAuth(){
  const url=new URL(location.href);
  if(!url.searchParams.has('code')&&!url.searchParams.has('error')){
    const {data:session,error}=await cloud.auth.getSession();
    return error?null:session;
  }
  const provider=url.searchParams.get('provider');
  if(provider!=='workbuddy'&&provider!=='wechat'){loginView('授权回调缺少有效的登录方式，请重新登录。');return null;}
  const fn=provider==='workbuddy'?cloud.auth.handleWorkBuddyCallback:cloud.auth.handleWechatWebCallback;
  if(typeof fn!=='function'){loginView('当前SDK暂不支持该登录方式，请刷新后重试。');return null;}
  const r=await fn.call(cloud.auth);
  if(r.error){loginView(r.error.message||'登录失败');return null;}
  if(!r.data){return restoreSessionOnly();}
  for(const key of ['code','state','provider'])url.searchParams.delete(key);
  history.replaceState(null,'',url.pathname+url.search+url.hash);
  return r.data;
}
async function restoreSessionOnly(){
  const {data:session,error}=await cloud.auth.getSession();
  return error?null:session;
}
async function onSession(session){
  if(S.busy)return;
  S.busy=true;
  try{await doSession(session);}finally{S.busy=false;}
}
async function doSession(session){
  S.session=session;
  const u=session.user||{};
  S.uid=String(u.id||u.user_id||'');
  S.name=u.name||('用户'+(S.uid.slice(-4)||''));
  loading('正在确认你的团队…');
  const r=await cloud.database.from('crm_profiles').select('*').eq('user_id',S.uid).maybeSingle();
  if(r.error){
    if(r.error.code==='42501'){loginView('数据库权限未就绪，请稍后重试或使用管理员重新授权。');return;}
    teamSetupView(r.error.message||'读取团队信息失败');return;
  }
  renderUser();
  if(r.data&&r.data.workspace_code){await enterWorkspace(r.data.workspace_code,r.data.role||'member');}
  else teamSetupView();
}
function loadLocalSdk(){
  return new Promise(resolve=>{
    if(window.WorkBuddyCloud&&window.WorkBuddyCloud.createWorkBuddyCloud){resolve();return;}
    const s=document.createElement('script');
    s.src='assets/js/workbuddy-cloud-sdk.global.js?v=4';
    s.onload=()=>resolve();s.onerror=()=>resolve();
    document.head.appendChild(s);
    setTimeout(resolve,4000);
  });
}
async function start(){
  injectStyles();
  await loadLocalSdk();
  if(!window.CLOUD_CONFIG||!window.WorkBuddyCloud||!window.WorkBuddyCloud.createWorkBuddyCloud){
    gate('<h2>云服务暂不可用</h2><p class="sub">云 SDK 未能加载，请检查网络后刷新页面。数据不会被写入本地作为替代。</p>');return;
  }
  cloud=window.WorkBuddyCloud.createWorkBuddyCloud({
    endpoint:window.CLOUD_CONFIG.endpoint,
    oauthRelayBaseUrl:window.CLOUD_CONFIG.oauthRelayBaseUrl,
    publishableKey:window.CLOUD_CONFIG.publishableKey
  });
  window.CloudCRM.ready=false;
  if(typeof cloud.auth.onAuthStateChange==='function'){
    cloud.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_OUT'){S.ready=false;S.code='';loginView();}
      else if(session&&!S.ready&&event==='SIGNED_IN'){onSession(session).catch(e=>loginView(e.message));}
    });
  }
  loading('正在恢复登录状态…');
  let session=null;
  try{session=await restoreAuth();}catch(e){}
  if(session){try{await onSession(session);}catch(e){loginView(e.message||'进入团队失败');}}
  else loginView();
}

/* ---------- 事件 ---------- */
document.addEventListener('click',async e=>{
  const cf=e.target.closest('[data-cf]');
  if(cf){
    const a=cf.dataset.cf,i=Number(cf.dataset.i),j=Number(cf.dataset.j);
    if((a==='mine'||a==='theirs')&&S.conflicts[i]&&S.conflicts[i].fields[j]){
      S.conflicts[i].fields[j].choice=a;showConflictModal();
    }else if(a==='all-mine'||a==='all-theirs'){
      const v=a==='all-mine'?'mine':'theirs';
      S.conflicts.forEach(c=>c.fields.forEach(f=>{f.choice=v;}));showConflictModal();
    }else if(a==='submit'){
      try{await applyResolution();}catch(err){toast('解决失败：'+(err.message||'请重试'),'warn');}
    }else if(a==='cancel'){
      hideConflictModal();toast('冲突已保留，解决前不会覆盖这些字段','warn');
    }
    return;
  }
  const cg=e.target.closest('[data-cg]');
  if(cg){
    const a=cg.dataset.cg;
    if(a==='tab'){S.loginTab=cg.dataset.tab;S.pending=null;loginView();}
    else if(a==='fill-invite'){
      const inp=document.getElementById('cgInvite');if(inp){inp.value=cg.dataset.code||'';inp.focus();}setErr('');
    }
    else if(a==='invite-login')await inviteLogin();
    else if(a==='send')await sendCode();
    else if(a==='login')await submitLogin();
    else if(a==='wechat')await wechatLogin();
    else if(a==='create-team')await createTeam();
    else if(a==='join-team')await joinTeam();
    return;
  }
  const act=e.target.closest('[data-action]');
  if(!act)return;
  const a=act.dataset.action;
  if(a==='team'){if(S.ready)teamModal();else toast('请先登录并加入团队','warn');}
  else if(a==='copy-code'){
    try{await navigator.clipboard.writeText(act.dataset.code||S.code);toast('邀请码已复制','ok');}
    catch(err){toast('复制失败，请手动复制邀请码','warn');}
  }
  else if(a==='sync-now'){
    if(!S.ready){toast('请先登录并加入团队','warn');return;}
    if(S.conflicts.length){showConflictModal();toast('请先处理字段冲突','warn');return;}
    await pushChanges();await loadCloud(false);window.CRM.refresh();toast('同步完成','ok');
  }
  else if(a==='logout'){
    if(!confirm('确定退出登录？本地缓存不会删除，下次登录后会再次同步。'))return;
    try{await cloud.auth.signOut();}catch(err){}
    S.ready=false;S.code='';loginView();
  }
});

window.CloudCRM={
  start,
  get ready(){return S.ready;},
  set ready(v){S.ready=!!v;},
  pushChanges,
  syncInfo,
  displayName,
  getConflicts:()=>S.conflicts.map(c=>({key:c.key,uid:c.uid,title:c.title,deleted:c.deleted,
    fields:c.fields.map(f=>({field:f.field,label:f.label,mine:f.mine,theirs:f.theirs,choice:f.choice}))})),
  resolveConflicts:applyResolution,
  showConflictModal,
  forceReload:async()=>{if(S.ready){await loadCloud(false);window.CRM.refresh();}}
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{});
})();
