/* The Harbour (c) 2026 Sam Kaveh */
(function(F){"use strict";const{World:R}=F,{args:K,clone:w,same:J}=R,D={unknown:1},M=e=>!!(e&&e.unknown),j={google_compute_network:{needs:["name"],fixed:["name"],ok:["name","auto_create_subnetworks"],secs:1},google_compute_subnetwork:{needs:["name","network","ip_cidr_range"],fixed:["name","network","region"],ok:["name","network","region","ip_cidr_range"],secs:1},google_container_cluster:{needs:["name"],fixed:["name","location","network","subnetwork"],ok:["name","location","network","subnetwork","remove_default_node_pool","initial_node_count","deletion_protection"],secs:2.4},google_container_node_pool:{needs:["cluster"],fixed:["name","cluster","location"],ok:["name","cluster","location","node_count","node_config","autoscaling"],secs:1.6}};function z(e,a){const t=[],d=/\s+|#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\.)*"|[A-Za-z_][\w-]*|\d+(?:\.\d+)?|==|!=|[{}[\]=,.?:()]|./g;let s,u=1;for(;s=d.exec(e);){const n=s[0];/^\s/.test(n)?n.includes(`
`)&&t.push({s:`
`,n:u}):/^(#|\/\/|\/\*)/.test(n)||t.push({s:n,n:u}),u+=n.split(`
`).length-1}let r=0;const p=(n,f=t[r])=>{throw new Error(`Error: ${n}

  on ${a} line ${f?f.n:u}`)},h=()=>{for(;t[r]&&t[r].s===`
`;)r++},b=n=>{(!t[r]||t[r].s!==n)&&p(`Missing "${n}"${t[r]&&t[r].s!==`
`?` before "${t[r].s}"`:""}`),r++},c=n=>{const f=n.slice(1,-1),y=[];let i=0;const l=/\$\{([^}]*)\}/g;let m;for(;m=l.exec(f);)m.index>i&&y.push(f.slice(i,m.index)),y.push({ref:m[1].trim().split(".")}),i=l.lastIndex;return i<f.length&&y.push(f.slice(i)),y.length===1&&typeof y[0]=="string"?y[0]:y.length?{cat:y}:""};function $(){const n=t[r];if((!n||n.s===`
`)&&p('Missing value after "="'),r++,n.s[0]==='"')return(n.s.length<2||n.s[n.s.length-1]!=='"')&&p("A text is not closed",n),c(n.s);if(/^\d/.test(n.s))return+n.s;if(n.s==="true")return!0;if(n.s==="false")return!1;if(n.s==="null")return null;if(n.s==="["){const f=[];for(h();t[r]&&t[r].s!=="]";h())f.push(k()),h(),t[r]&&t[r].s===","&&r++;return b("]"),f}if(n.s==="{"){const f={};for(h();t[r]&&t[r].s!=="}";h()){const y=t[r++].s.replace(/"/g,"");t[r].s!=="="&&t[r].s!==":"&&p('Missing "="'),r++,f[y]=k(),t[r]&&t[r].s===","&&r++}return b("}"),{map:f}}if(/^[A-Za-z_]/.test(n.s)){const f=[n.s];for(;t[r]&&t[r].s===".";)r++,f.push(t[r++].s);return f.length===1&&p(`Invalid reference. "${n.s}" is not a value. Put text in quotes: "${n.s}"`,n),{ref:f}}p(`Unexpected "${n.s}"`,n)}function k(){let n=$();if(t[r]&&(t[r].s==="=="||t[r].s==="!=")&&(n={op:t[r++].s,a:n,b:$()}),t[r]&&t[r].s==="?"){r++;const f=k();b(":"),n={if:n,y:f,n:k()}}return n}function o(n){const f={a:{},b:[]};for(h();t[r]&&t[r].s!=="}";h()){const y=t[r++];if(/^[A-Za-z_]/.test(y.s)||p(`Unexpected "${y.s}"`,y),t[r]&&t[r].s==="=")r++,f.a[y.s]!==void 0&&p(`"${y.s}" is set twice`,y),f.a[y.s]=k(),t[r]&&![`
`,"}"].includes(t[r].s)&&p(`Unexpected "${t[r].s}"`);else{const i=[];for(;t[r]&&t[r].s[0]==='"';)i.push(t[r++].s.slice(1,-1));(!t[r]||t[r].s!=="{")&&p(`"${y.s}" needs "=" or "{"`,y),r++;const l=o();t[r]||p('A "{" is never closed',y),b("}"),f.b.push({type:y.s,labels:i,n:y.n,file:a,...l})}}return n&&t[r]&&p('There is one "}" too many'),f}return o(!0).b}const P=e=>e.includes("/")?e.slice(0,e.lastIndexOf("/")):"",q=(e,a)=>Object.keys(e.files).filter(t=>t.endsWith(".tf")&&P(t)===a).sort().flatMap(t=>z(e.files[t],t));function C(e,a){const t={},d=s=>{const u=e.files[s];if(u==null)throw new Error(`Error: Failed to read variables file

Given variables file ${s} does not exist.`);const r=z(`x {
${u}
}`,s)[0];Object.assign(t,r.a)};e.files["terraform.tfvars"]!=null&&d("terraform.tfvars");for(const s of[].concat(a["var-file"]||[]))d(s);for(const s of[].concat(a.var||[])){const u=s.indexOf("="),r=s.slice(u+1);t[s.slice(0,u)]=/^\d+$/.test(r)?+r:r}return t}function T(e,a,t,d="",s=[],u){const r=q(e,a);if(!r.length)throw new Error(a?`Error: Unreadable module directory

There are no .tf files in ${a}.`:`Error: No configuration files

There are no .tf files here.`);const p={},h={};for(const i of r)if(!["resource","variable","output","module","provider","terraform","locals"].includes(i.type))throw new Error(`Error: Unsupported block type

  on ${i.file} line ${i.n}

Blocks of type "${i.type}" are not expected here.`);for(const i of r.filter(l=>l.type==="variable")){const l=i.labels[0];if(p[l]=t[l]!==void 0?t[l]:i.a.default,p[l]===void 0)throw new Error(`Error: No value for required variable

  on ${i.file} line ${i.n}

The variable "${l}" has no value and no default.`)}for(const i in t)if(!(i in p)&&d)throw new Error(`Error: Unsupported argument

The module has no variable "${i}".`);const b={};for(const i of r.filter(l=>l.type==="locals"))Object.assign(b,i.a);const c={};for(const i of r.filter(l=>l.type==="resource")){const[l,m]=i.labels;if(!j[l])throw new Error(`Error: Invalid resource type

  on ${i.file} line ${i.n}

This course only knows ${Object.keys(j).join(", ")}.`);if(c[`${l}.${m}`])throw new Error(`Error: Duplicate resource "${l}" configuration

  on ${i.file} line ${i.n}`);c[`${l}.${m}`]=i}const $=new Set,k={},o=(i,l,m)=>{if(i==null||typeof i!="object")return i;if(Array.isArray(i))return i.map(E=>o(E,l,m));if(i.cat){const E=i.cat.map(U=>o(U,l,m));return E.some(M)?D:E.join("")}if(i.map)return Object.fromEntries(Object.entries(i.map).map(([E,U])=>[E,o(U,l,m)]));if(i.op){const E=o(i.a,l,m)===o(i.b,l,m);return i.op==="=="?E:!E}if(i.if)return o(o(i.if,l,m)?i.y:i.n,l,m);const[v,g,...O]=i.ref,_=E=>{throw new Error(`Error: ${E}

  on ${m.file}, in ${m.type} ${m.labels.map(U=>`"${U}"`).join(" ")}`)};if(v==="var")return g in p||_(`Reference to undeclared input variable

A variable with the name "${g}" has not been declared.`),o(p[g],l,m);if(v==="local")return o(b[g],l,m);if(v==="module"){h[g]||f(g,m);const E=h[g].outs[O[0]];return E===void 0&&_(`Unsupported attribute

The module "${g}" has no output "${O[0]}".`),l.push(...h[g].all),E}const x=`${v}.${g}`;c[x]||_(`Reference to undeclared resource

A resource "${v}" "${g}" has not been declared.`);const A=n(x);return l.push(A.addr),O[0]==="id"||O[0]==="self_link"?u(A.addr,"id",A):A.attrs[O[0]]!==void 0?A.attrs[O[0]]:u(A.addr,O[0],A)},n=i=>{if(k[i])return k[i];if($.has(i))throw new Error(`Error: Cycle: ${[...$].join(", ")}

These resources wait for each other.`);$.add(i);const l=c[i],[m]=l.labels,v=[],g={addr:d+i,type:m,attrs:{},deps:v},O=j[m];for(const _ of l.b)if(_.type==="node_config"&&O.ok.includes("node_config"))_.a.machine_type!==void 0&&(g.attrs.machine=o(_.a.machine_type,v,l));else if(_.type==="autoscaling"&&O.ok.includes("autoscaling")){for(const x in _.a)if(!["min_node_count","max_node_count"].includes(x))throw new Error(`Error: Unsupported argument

  on ${l.file} line ${_.n}

An argument named "${x}" is not expected here.`);if(g.attrs.min=o(_.a.min_node_count??0,v,l),g.attrs.max=o(_.a.max_node_count??0,v,l),g.attrs.min>g.attrs.max)throw new Error("Error: min_node_count must not be larger than max_node_count.");if(g.attrs.max>8)throw new Error("Error: Quota exceeded. Our cloud allows 8 nodes in one pool.")}else if(!["lifecycle","timeouts"].includes(_.type))throw new Error(`Error: Unsupported block type

  on ${l.file} line ${_.n}

Blocks of type "${_.type}" are not expected here.`);for(const _ in l.a){if(_==="depends_on"){for(const x of l.a[_])v.push(n(x.ref.join(".")).addr);continue}if(!O.ok.includes(_))throw new Error(`Error: Unsupported argument

  on ${l.file} line ${l.n}, in resource "${m}" "${l.labels[1]}"

An argument named "${_}" is not expected here.`);g.attrs[_]=o(l.a[_],v,l)}for(const _ of O.needs)if(g.attrs[_]==null)throw new Error(`Error: Missing required argument

  on ${l.file} line ${l.n}, in resource "${m}" "${l.labels[1]}"

The argument "${_}" is required, but no definition was found.`);if(m==="google_container_node_pool"&&g.attrs.name===void 0&&(g.attrs.name=l.labels[1]),g.attrs.machine&&!M(g.attrs.machine)&&!/^e2-standard-[24]$/.test(g.attrs.machine))throw new Error(`Error: Invalid machine type "${g.attrs.machine}". Our cloud has e2-standard-2 and e2-standard-4.`);if(g.attrs.node_count>8)throw new Error("Error: Quota exceeded. Our cloud allows 8 nodes in one pool.");return $.delete(i),k[i]=g,s.push(g),g},f=(i,l)=>{const m=r.find(E=>E.type==="module"&&E.labels[0]===i);if(!m)throw new Error(`Error: Reference to undeclared module "${i}"`);const v=m.a.source;if(typeof v!="string")throw new Error(`Error: Missing required argument

The module "${i}" needs a source.`);const g=[],O={};for(const E in m.a)E!=="source"&&(O[E]=o(m.a[E],g,m));const _=s.length,x=(a?a+"/":"")+v.replace(/^\.\//,"").replace(/\/$/,""),A=T(e,x,O,`${d}module.${i}.`,s,u);h[i]={outs:A.outs,all:s.slice(_).map(E=>E.addr)}};for(const i of r)i.type==="resource"?n(i.labels.join(".")):i.type==="module"&&!h[i.labels[0]]&&f(i.labels[0],i);const y={};for(const i of r)i.type==="output"&&(y[i.labels[0]]=o(i.a.value,[],i));return{list:s,outs:y}}const L=e=>q(e,"").some(a=>a.type==="terraform"&&a.b.some(t=>t.type==="backend")),I=(e,a)=>a&&e.cloud.find(t=>t.id===a.id);function B(e,a,t){const d=e.tf,s=d.state||{},u=[],r=new Set,p=(c,$,k)=>{const o=I(e,s[c]);return!o||r.has(c)?D:$==="id"?o.id:o.attrs[$]};let h={},b=[];if(!t){const c=T(e,"",C(e,a),"",[],p);b=c.list,h=c.outs}for(let c=!0;c&&!t;){c=!1;for(const $ of b){const k=I(e,s[$.addr]);k&&!r.has($.addr)&&j[$.type].fixed.some(o=>$.attrs[o]!==void 0&&(M($.attrs[o])||!J($.attrs[o],k.attrs[o])))&&(r.add($.addr),c=!0)}c&&(b=T(e,"",C(e,a),"",[],p).list)}for(const c of b){const $=I(e,s[c.addr]);if(!$){u.push({...c,act:"+",gone:!!s[c.addr]});continue}const k=Object.keys(c.attrs).filter(n=>!J(c.attrs[n],$.attrs[n])&&!(n==="deletion_protection"&&c.attrs[n]===($.attrs[n]??!0))),o=k.filter(n=>j[c.type].fixed.includes(n));u.push({...c,id:$.id,old:w($.attrs),ch:k,hard:o,act:o.length?"-/+":k.length?"~":"="})}for(const c in s)if(!b.some($=>$.addr===c)){const $=I(e,s[c]);$?u.push({addr:c,type:s[c].type,act:"-",id:$.id,old:w($.attrs),attrs:{},deps:s[c].deps||[]}):u.push({addr:c,type:s[c].type,act:"forget",attrs:{},deps:[]})}return{acts:u,outs:h,n:{add:u.filter(c=>c.act==="+"||c.act==="-/+").length,change:u.filter(c=>c.act==="~").length,destroy:u.filter(c=>c.act==="-"||c.act==="-/+").length}}}const S=e=>M(e)?"(known after apply)":e===void 0?"null":JSON.stringify(e),W=e=>({machine:"machine_type",min:"min_node_count",max:"max_node_count"})[e]||e;function Y(e){const a=e.acts.filter(s=>s.act!=="="&&s.act!=="forget");if(!a.length)return"No changes. Your infrastructure matches the configuration.";const t={"+":"will be created","~":"will be updated in-place","-":"will be destroyed","-/+":"must be replaced"};let d=`Terraform will perform the following actions:
`;for(const s of a){const[u,r]=s.addr.replace(/^(module\.[\w-]+\.)+/,"").split("."),p=s.act==="-"?Object.keys(s.old):s.act==="~"||s.act==="-/+"?["name",...s.ch.filter(b=>b!=="name")]:Object.keys(s.attrs),h=Math.max(...p.map(b=>W(b).length));d+=`
  # ${s.addr} ${t[s.act]}
${s.act.padStart(3)} resource "${u}" "${r}" {
`;for(const b of p){const c=W(b).padEnd(h);s.act==="+"?d+=`      + ${c} = ${S(s.attrs[b])}
`:s.act==="-"?d+=`      - ${c} = ${S(s.old[b])} -> null
`:s.ch.includes(b)?d+=`      ~ ${c} = ${S(s.old[b])} -> ${S(s.attrs[b])}${s.hard.includes(b)?" # forces replacement":""}
`:d+=`        ${c} = ${S(s.old[b])}
`}d+=`    }
`}return`${d}
Plan: ${e.n.add} to add, ${e.n.change} to change, ${e.n.destroy} to destroy.`}const N=e=>{const a=e.tf;a.where==="remote"?(delete e.files["terraform.tfstate"],e.bucket=w(a.state)):e.files["terraform.tfstate"]=JSON.stringify({version:4,resources:Object.entries(a.state).map(([t,d])=>({address:t,id:d.id,attributes:d.attrs}))},null,2)},Q=e=>{const a=e.tf;a.where==="local"&&a.state&&e.files["terraform.tfstate"]==null&&(a.state=null)};function G(e,a,t,d){const s=e.tf;s.state=s.state||{};const u=[],r={"+":["Creating...","Creation complete"],"~":["Modifying...","Modifications complete"],"-":["Destroying...","Destruction complete"]};let p=!1;e.tfBusy=!0;const h=o=>{p=!0,e.err(o)},b=o=>{if(p)return;const n=e.cloud.findIndex(f=>f.id===o.id);if(o.type==="google_container_cluster"&&o.old.deletion_protection!==!1)return h("Error: Cannot destroy cluster because deletion_protection is set to true. Set it to false to proceed with instance deletion.");n>=0&&e.cloud.splice(n,1),o.type==="google_container_cluster"&&(e.cloud=e.cloud.filter(f=>f.type!=="google_container_node_pool"||e.nameOfCluster(f.attrs.cluster)!==o.old.name)),delete s.state[o.addr],e.print(`${o.addr}: Destruction complete`),N(e)},c=o=>{if(p)return;const n=$(o),f=e.cloud.find(m=>m.type===o.type&&m.attrs.name===n.name&&e.nameOfCluster(m.attrs.cluster)===e.nameOfCluster(n.cluster));if(o.type==="google_container_node_pool"&&!e.cloud.some(m=>m.type==="google_container_cluster"&&m.attrs.name===e.nameOfCluster(n.cluster)))return h(`Error: error creating NodePool: googleapi: Error 404: Not found: cluster "${e.nameOfCluster(n.cluster)}", notFound

  with ${o.addr}`);if(f)return h(`Error: Error creating ${o.type.replace("google_","").replace(/_/g," ")}: googleapi: Error 409: Already exists: ${n.name}, alreadyExists

  with ${o.addr}`);const y=n.location||n.region||"europe-west1",i=e.nameOfCluster(n.cluster),l="projects/shop-demo/"+{google_compute_network:`global/networks/${n.name}`,google_compute_subnetwork:`regions/${y}/subnetworks/${n.name}`,google_container_cluster:`locations/${y}/clusters/${n.name}`,google_container_node_pool:/^projects/.test(n.cluster)?n.cluster.replace("projects/shop-demo/","")+"/nodePools/"+n.name:`locations/${y}/clusters/${i}/nodePools/${n.name}`}[o.type];e.cloud.push({type:o.type,id:l,attrs:n}),s.state[o.addr]={type:o.type,id:l,attrs:w(n),deps:o.deps},e.print(`${o.addr}: Creation complete [id=${l}]`),N(e)},$=o=>{const n=T(e,"",d,"",[],(f,y)=>{const i=I(e,s.state[f]);return i?y==="id"?i.id:i.attrs[y]:D}).list.find(f=>f.addr===o.addr);return w(n.attrs)};for(const o of a.acts)o.act==="forget"&&delete s.state[o.addr];const k=a.acts.filter(o=>o.act==="-"||o.act==="-/+").reverse();k.sort((o,n)=>Object.keys(j).indexOf(n.type)-Object.keys(j).indexOf(o.type));for(const o of k)u.push([.25,()=>{p||e.print(`${o.addr}: ${r["-"][0]} [id=${o.id}]`)}],[j[o.type].secs*.6,()=>b(o)]);for(const o of a.acts)o.act==="+"||o.act==="-/+"?u.push([.2,()=>{p||e.print(`${o.addr}: ${r["+"][0]}`)}],[j[o.type].secs,()=>c(o)]):o.act==="~"&&u.push([.2,()=>{p||e.print(`${o.addr}: ${r["~"][0]} [id=${o.id}]`)}],[.9,()=>{if(p)return;const n=e.cloud.find(f=>f.id===o.id);n&&Object.assign(n.attrs,$(o)),s.state[o.addr].attrs=w(n.attrs),e.print(`${o.addr}: Modifications complete`),N(e)}]);u.push([.2,()=>{e.tfBusy=!1,s.plan=null,!p&&(N(e),e.print(t==="destroy"?`
Destroy complete! Resources: ${a.n.destroy} destroyed.`:`
Apply complete! Resources: ${a.n.add} added, ${a.n.change} changed, ${a.n.destroy} destroyed.`,"ok"),s.outs=t==="destroy"?{}:T(e,"",d,"",[],(o,n)=>{const f=I(e,s.state[o]);return f?n==="id"?f.id:f.attrs[n]:D}).outs,Object.keys(s.outs).length&&e.print(`Outputs:
`+Object.entries(s.outs).map(([o,n])=>`${o} = ${S(n)}`).join(`
`)))}]),e.job(u)}const Z={init(e){const a=L(e),t=e.tf;q(e,""),a&&t.where==="local"?(Q(e),t.where="remote",t.state?e.print(`Initializing the backend...
Pre-existing state was found while migrating the previous "local" backend to the newly configured "gcs" backend.
The state was copied.`):e.bucket&&(t.state=w(e.bucket)),e.bucket=w(t.state),delete e.files["terraform.tfstate"]):!a&&t.where==="remote"&&(t.where="local"),t.init=!0,t.back=a,e.print(`Initializing provider plugins...
- Installed hashicorp/google`),e.print(`
Terraform has been successfully initialized!`,"ok")},validate(e){T(e,"",C(e,{}),"",[],()=>D),e.print("Success! The configuration is valid.","ok")},fmt(){},plan(e,a){const t=B(e,a,a.destroy);e.tf.plan=t,e.print(Y(t))},apply(e,a){const t=B(e,a,a.destroy),d=a.destroy?"destroy":"apply",s=a.destroy?{}:C(e,a);if(e.tf.plan=t,e.print(Y(t)),!t.acts.some(u=>u.act!=="=")){e.tf.plan=null,e.print(`
${d==="apply"?"Apply":"Destroy"} complete! Resources: 0 added, 0 changed, 0 destroyed.`,"ok");return}if(a["auto-approve"])return G(e,t,d,s);e.print(d==="apply"?`
Do you want to perform these actions?
  Only "yes" will be accepted to approve.`:`
Do you really want to destroy all resources?
  There is no undo. Only "yes" will be accepted to confirm.`,"ask"),e.prompt=u=>{u.trim()==="yes"?G(e,t,d,s):(e.tf.plan=null,e.print(`${d==="apply"?"Apply":"Destroy"} cancelled.`))}},destroy(e,a){Z.apply(e,{...a,destroy:!0})},state(e,a){const t=e.tf.state||{},[d,s]=a._;if(d==="list")e.print(Object.keys(t).join(`
`)||"No state file was found!");else if(d==="show"){if(!t[s])throw new Error("No instance found for the given address!");e.print(`# ${s}:
`+Object.entries({id:t[s].id,...t[s].attrs}).map(([u,r])=>`${W(u)} = ${S(r)}`).join(`
`))}else if(d==="rm"){if(!t[s])throw new Error("Error: Invalid target address");delete t[s],N(e),e.print(`Removed ${s}
Successfully removed 1 resource instance(s).`)}else throw new Error("Error: try terraform state list, or terraform state show ADDRESS")},import(e,a){const[t,d]=a._,s=e.tf;if(!d)throw new Error("Error: The import command expects two arguments: ADDRESS and ID");const u=t.replace(/^(module\.[\w-]+\.)+/,"").split(".")[0],r=T(e,"",C(e,a),"",[],()=>D).list.find(h=>h.addr===t);if(!r)throw new Error(`Error: resource address "${t}" does not exist in the configuration.`);const p=e.cloud.find(h=>h.type===u&&(h.id===d||h.attrs.name===d||`${e.nameOfCluster(h.attrs.cluster)}/${h.attrs.name}`===d));if(!p)throw new Error(`Error: Cannot import non-existent remote object "${d}"`);if(s.state=s.state||{},s.state[t])throw new Error("Error: Resource already managed by Terraform");s.state[t]={type:u,id:p.id,attrs:w(p.attrs),deps:r.deps},N(e),e.print(`${t}: Import prepared!

Import successful!`,"ok")},output(e){e.print(Object.entries(e.tf.outs||{}).map(([a,t])=>`${a} = ${S(t)}`).join(`
`)||"Warning: No outputs found")},graph(e){const a=T(e,"",C(e,{}),"",[],()=>D).list;e.print(a.map(t=>`${t.addr}${t.deps.length?"  needs  "+[...new Set(t.deps)].join(", "):"  needs nothing"}`).join(`
`))}};R.init.push(e=>{e.tf={state:null,where:"local",init:!1},e.bucket=null}),R.cmds.terraform=R.cmds.tofu=(e,a)=>{const t=a[0]==="-version"?"version":a[0];if(!t||!Object.prototype.hasOwnProperty.call(Z,t))return e.err(`Terraform has no command named "${t||""}".`);const d=a.slice(1),s={var:[],"var-file":[]},u=[];for(let p=0;p<d.length;p++){const h=/^--?(var|var-file)(?:=(.*))?$/.exec(d[p]);h?s[h[1]].push(h[2]!==void 0?h[2]:d[++p]):u.push(d[p])}const r={...K(u,["auto-approve","destroy","migrate-state","reconfigure"]),...s};if(!["init","fmt"].includes(t)&&!e.tf.init)throw new Error(`Error: Inconsistent dependency lock file

This folder is not initialized. Run "terraform init" first.`);if(t!=="init"&&L(e)!==!!e.tf.back)throw new Error('Error: Backend initialization required, please run "terraform init"');Q(e),Z[t](e,r)},F.Terraform={parse:z,plan:B,wanted:T,print:Y,TYPES:j}})(globalThis);
