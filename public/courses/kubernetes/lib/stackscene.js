/* The Harbour (c) 2026 Sam Kaveh */
(function(N,q){const H=q();typeof module=="object"&&module.exports?module.exports=H:N.StackScene=H})(typeof globalThis<"u"?globalThis:this,function(){"use strict";const N=`
  uniform vec2 u_cam; uniform vec4 u_view; uniform vec4 u_scr; uniform vec2 u_shake;
  // u_view = cos(-a), sin(-a), squash, cos(pitch)   u_scr = W, H, zoom, spacing
  vec2 camRot(vec2 d) { return vec2(d.x * u_view.x - d.y * u_view.y, d.x * u_view.y + d.y * u_view.x); }
  vec4 clipOf(vec2 px, float depth) { return vec4(px.x / u_scr.x * 2.0 - 1.0, 1.0 - px.y / u_scr.y * 2.0, clamp(-depth / 4096.0, -1.0, 1.0), 1.0); }`,q=`#version 300 es
  precision highp float;
  layout(location=0) in vec2 a_corner;
  layout(location=1) in vec4 a_pos;      // x, y, baseZ, rot
  layout(location=2) in vec4 a_rect;     // atlas x, y, w, h
  layout(location=3) in vec4 a_fx;       // alpha, flash, leanX, leanY (px per layer)
  layout(location=4) in vec4 a_lay;      // layer z, spacing mult, scale, 0
  layout(location=5) in vec4 a_fx2;      // free for shader hooks (item.fx)
  ${N}
  uniform float u_sub;                   // gap-fill sub-layer
  uniform float u_tile;                  // 1 = a tiling group (terrain): round each corner, so neighbours share edges
  uniform vec3 u_sun;                    // shadow pass: (on, dx, dy) — flatten each slice onto z = base along the sun
  out vec2 v_uv; flat out vec4 v_rect; flat out vec2 v_fx;
  /*VS_HEAD*/
  void main() {
    float sc = a_lay.z, zl = a_lay.x * a_lay.y * sc;
    float z = a_pos.z + zl + u_sub * a_lay.y * sc;
    vec2 local = (a_corner - 0.5) * a_rect.zw * sc;
    float r = a_pos.w + atan(u_view.y, u_view.x);            // rot − camera angle
    float c = cos(r), s = sin(r);
    vec2 rl = vec2(local.x * c - local.y * s, local.x * s + local.y * c);   // camera-aligned offset
    vec2 base = a_pos.xy;
    vec2 sway = vec2(0.0);
    /*VS_MAIN*/
    if (u_sun.x > 0.5) {                                        // projected shadow: push along the sun by height
      vec2 sunCam = camRot(u_sun.yz);
      rl += sunCam * zl; z = a_pos.z + 0.02;
    }
    vec2 rc = camRot(base - u_cam);
    float zoom = u_scr.z;
    vec2 anchor = vec2(floor(u_scr.x * 0.5 + rc.x * zoom + u_shake.x + 0.5),
                       floor(u_scr.y * 0.5 + rc.y * zoom * u_view.z - z * zoom * u_scr.w + u_shake.y + 0.5));
    anchor += a_fx.zw * a_lay.x + sway;
    vec2 px = anchor + vec2(rl.x, rl.y * u_view.z) * zoom;
    if (u_tile > 0.5 && u_sun.x < 0.5) {
      // Terrain cells tile the plane. Rounding each quad's centre and adding a fixed half size (right for a sprite: it
      // stays rigid as it moves) leaves 1-px gaps between rows whenever a cell row isn't a whole number of pixels
      // (cell 8 × squash 0.62 × zoom 1 = 4.96 px), and the ground texture shows through: on high plateaus that is the
      // map 24 px further down (dark streaks). Round the corners instead: a shared corner has the same world position in
      // both cells, gives the same pixel, and the rows are watertight at any zoom, squash or yaw.
      vec2 wc = rc + rl;
      px = floor(vec2(u_scr.x * 0.5 + wc.x * zoom + u_shake.x, u_scr.y * 0.5 + wc.y * zoom * u_view.z - z * zoom * u_scr.w + u_shake.y) + 0.5);
    }
    float depth = (rc.y + rl.y) * u_view.w + z * u_view.z;
    gl_Position = clipOf(px, depth);
    v_uv = a_corner * a_rect.zw; v_rect = a_rect; v_fx = a_fx.xy;
  }`,H=`#version 300 es
  precision highp float;
  uniform sampler2D u_atlas;
  uniform vec4 u_sil;                    // a > 0: flat colour (x-ray silhouette / shadow)
  in vec2 v_uv; flat in vec4 v_rect; flat in vec2 v_fx;
  layout(location=0) out vec4 o;
  /*MRT_OUT*/
  const float bayer[16] = float[16](0.0,8.0,2.0,10.0,12.0,4.0,14.0,6.0,3.0,11.0,1.0,9.0,15.0,7.0,13.0,5.0);
  /*FS_HEAD*/
  void main() {
    vec2 tuv = clamp(v_uv, vec2(0.0), v_rect.zw - 0.001);
    vec4 t = texelFetch(u_atlas, ivec2(v_rect.xy + tuv), 0);
    if (t.a < 0.5) discard;
    if (v_fx.x < 0.99) { ivec2 p = ivec2(gl_FragCoord.xy) & 3; if ((bayer[p.y * 4 + p.x] + 0.5) / 16.0 > v_fx.x) discard; }
    /*FS_CLIP*/
    if (u_sil.a > 0.0) { o = vec4(u_sil.rgb, u_sil.a); /*MRT_ZERO*/ return; }
    vec3 col = mix(t.rgb, vec3(1.0), v_fx.y);
    vec4 aux = vec4(t.a < 0.995 ? 1.0 : 0.0, 0.0, 0.0, 1.0);
    /*FS_MAIN*/
    o = vec4(col, 1.0);
    /*MRT_WRITE*/
  }`,le=`#version 300 es
  precision highp float;
  layout(location=0) in vec2 a_corner;
  ${N}
  uniform vec4 u_rect; uniform float u_z;
  out vec2 v_uv;
  void main() {
    vec2 rc = camRot(u_rect.xy + a_corner * u_rect.zw - u_cam);
    vec2 px = vec2(u_scr.x * 0.5 + rc.x * u_scr.z, u_scr.y * 0.5 + rc.y * u_scr.z * u_view.z - u_z * u_scr.z * u_scr.w) + u_shake;
    gl_Position = vec4(px.x / u_scr.x * 2.0 - 1.0, 1.0 - px.y / u_scr.y * 2.0, 0.999, 1.0);
    v_uv = a_corner;
  }`,fe=`#version 300 es
  precision highp float;
  uniform sampler2D u_tex; in vec2 v_uv; out vec4 o;
  void main() { vec4 t = texture(u_tex, v_uv); if (t.a < 0.01) discard; o = t; }`,_e=`#version 300 es
  precision highp float;
  layout(location=0) in vec2 a_corner;
  layout(location=1) in vec4 a_blob;
  layout(location=2) in float a_alpha;
  ${N}
  out vec2 v_p; flat out float v_a;
  void main() {
    vec2 rc = camRot(a_blob.xy + (a_corner * 2.0 - 1.0) * a_blob.w - u_cam);
    float z = a_blob.z + 0.05;
    vec2 px = vec2(u_scr.x * 0.5 + rc.x * u_scr.z, u_scr.y * 0.5 + rc.y * u_scr.z * u_view.z - z * u_scr.z * u_scr.w) + u_shake;
    gl_Position = clipOf(px, rc.y * u_view.w + z * u_view.z);
    v_p = a_corner * 2.0 - 1.0; v_a = a_alpha;
  }`,Ee=`#version 300 es
  precision highp float;
  in vec2 v_p; flat in float v_a; out vec4 o;
  void main() { if (dot(v_p, v_p) > 1.0) discard; o = vec4(0.04, 0.055, 0.09, v_a); }`,te=`#version 300 es
  layout(location=0) in vec2 a_corner; out vec2 v_uv;
  void main() { v_uv = a_corner; gl_Position = vec4(a_corner * 2.0 - 1.0, 0.0, 1.0); }`,Te=`#version 300 es
  precision highp float;
  uniform sampler2D u_color, u_depth; uniform vec3 u_line; uniform float u_thr;
  in vec2 v_uv; out vec4 o;
  float lin(ivec2 p) { return -(texelFetch(u_depth, p, 0).r * 2.0 - 1.0) * 4096.0; }   // larger = closer
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(u_depth, 0) - 1;
    float d = lin(p), m = d;
    m = max(m, lin(clamp(p + ivec2(1, 0), ivec2(0), sz))); m = max(m, lin(clamp(p - ivec2(1, 0), ivec2(0), sz)));
    m = max(m, lin(clamp(p + ivec2(0, 1), ivec2(0), sz))); m = max(m, lin(clamp(p - ivec2(0, 1), ivec2(0), sz)));
    o = m - d > u_thr ? vec4(u_line, 1.0) : texelFetch(u_color, p, 0);
  }`;function U(o,v,u){const e=(y,x)=>{const S=o.createShader(y);if(o.shaderSource(S,x),o.compileShader(S),!o.getShaderParameter(S,o.COMPILE_STATUS))throw new Error(o.getShaderInfoLog(S));return S},s=o.createProgram();if(o.attachShader(s,e(o.VERTEX_SHADER,v)),o.attachShader(s,e(o.FRAGMENT_SHADER,u)),o.linkProgram(s),!o.getProgramParameter(s,o.LINK_STATUS))throw new Error(o.getProgramInfoLog(s));const P={},D=o.getProgramParameter(s,o.ACTIVE_UNIFORMS);for(let y=0;y<D;y++){const x=o.getActiveUniform(s,y);P[x.name.replace("[0]","")]=o.getUniformLocation(s,x.name)}return{p:s,u:P}}const V=o=>[parseInt(o.slice(1,3),16)/255,parseInt(o.slice(3,5),16)/255,parseInt(o.slice(5,7),16)/255],A=20;function de(o){o||(o={});const v=q.replace("/*VS_HEAD*/",o.vsHead||"").replace("/*VS_MAIN*/",o.vsMain||""),u=H.replace("/*FS_HEAD*/",o.fsHead||"").replace("/*FS_CLIP*/",o.fsClip||"").replace("/*FS_MAIN*/",o.fsMain||"").replace("/*MRT_OUT*/",o.mrt?"layout(location=1) out vec4 o2;":"").replace("/*MRT_ZERO*/",o.mrt?"o2 = vec4(0.0);":"").replace("/*MRT_WRITE*/",o.mrt?"o2 = aux;":"");return[v,u]}function xe(o,v={}){const u=document.createElement("canvas"),e=u.getContext("webgl2",{antialias:!1,stencil:!0,alpha:!1,premultipliedAlpha:!1});if(!e)return null;globalThis.StackKit&&globalThis.StackKit.config&&(globalThis.StackKit.config.cpuSlices=!0),u.className="stackscene",o.parentNode.insertBefore(u,o);let s=U(e,q,H),P=null;const D=U(e,le,fe),y=U(e,_e,Ee),x=U(e,te,Te),S=U(e,te,`#version 300 es
    precision highp float; uniform sampler2D u_tex; in vec2 v_uv; out vec4 o;
    void main() { o = texture(u_tex, v_uv); }`);let f=null;function he(t,a,r){if(f&&f.w===t&&f.h===a&&!!f.aux==!!r)return f;f&&(e.deleteFramebuffer(f.fb),e.deleteTexture(f.color),e.deleteTexture(f.depth),f.aux&&e.deleteTexture(f.aux));const c=e.createTexture();e.bindTexture(e.TEXTURE_2D,c),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,t,a),z();const l=e.createTexture();e.bindTexture(e.TEXTURE_2D,l),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH24_STENCIL8,t,a),z();let i=null;r&&(i=e.createTexture(),e.bindTexture(e.TEXTURE_2D,i),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,t,a),z());const T=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,T),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0),i&&e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,i,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,l,0),e.bindFramebuffer(e.FRAMEBUFFER,null),f={fb:T,color:c,depth:l,aux:i,w:t,h:a},f}const R=v.atlasSize??4096,B=e.createTexture();e.bindTexture(e.TEXTURE_2D,B),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,R,R);const z=()=>{for(const[t,a]of[[e.TEXTURE_MIN_FILTER,e.NEAREST],[e.TEXTURE_MAG_FILTER,e.NEAREST],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE]])e.texParameteri(e.TEXTURE_2D,t,a)};z();let re=new WeakMap,m=1,C=1,M=0;const Q=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,Q),e.bufferData(e.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),e.STATIC_DRAW);const ie=t=>{const a=e.createVertexArray();e.bindVertexArray(a),e.bindBuffer(e.ARRAY_BUFFER,Q),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ARRAY_BUFFER,t);for(let r=0;r<5;r++)e.enableVertexAttribArray(1+r),e.vertexAttribPointer(1+r,4,e.FLOAT,!1,A*4,r*16),e.vertexAttribDivisor(1+r,1);return e.bindVertexArray(null),a},L=new Map,k=e.createBuffer(),j=ie(k);let b=new Float32Array(A*8192);const se=e.createBuffer(),ce=e.createVertexArray();e.bindVertexArray(ce),e.bindBuffer(e.ARRAY_BUFFER,Q),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ARRAY_BUFFER,se),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,20,0),e.vertexAttribDivisor(1,1),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,1,e.FLOAT,!1,20,16),e.vertexAttribDivisor(2,1);const Y=e.createVertexArray();e.bindVertexArray(Y),e.bindBuffer(e.ARRAY_BUFFER,Q),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null);const ue=new WeakMap,ae=64;let I=null,g=-1,K=-1;function ne(){if(g<0)return;const t=K-g,a=Math.max(1,Math.min(M,ae));e.bindTexture(e.TEXTURE_2D,B),e.pixelStorei(e.UNPACK_ROW_LENGTH,R),e.pixelStorei(e.UNPACK_SKIP_PIXELS,g),e.texSubImage2D(e.TEXTURE_2D,0,g,C,t,a,e.RGBA,e.UNSIGNED_BYTE,I),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0);for(let r=0;r<a;r++)I.fill(0,(r*R+g)*4,(r*R+K)*4);g=K=-1}function pe(t){if(t.data&&t.data.length===t.width*t.height*4)return t.data;const a=t.getContext&&t.getContext("2d");return a?a.getImageData(0,0,t.width,t.height).data:null}function Ae(t){let a=re.get(t);if(a)return a;const r=t.width,c=t.height;if(m+r+1>R&&(ne(),m=1,C+=M+1,M=0),C+c+1>R)throw new Error("StackScene atlas full: raise atlasSize");a=[m,C,r,c];const l=c<=ae?pe(t):null;if(l){I||(I=new Uint8Array(R*ae*4));for(let i=0;i<c;i++)I.set(l.subarray(i*r*4,(i+1)*r*4),(i*R+m)*4);g<0&&(g=m),K=m+r}else ne(),e.bindTexture(e.TEXTURE_2D,B),e.texSubImage2D(e.TEXTURE_2D,0,m,C,e.RGBA,e.UNSIGNED_BYTE,t);return m+=r+1,M=Math.max(M,c),re.set(t,a),a}function oe(t,a,r){const c=r.stack,l=r.alpha??1,i=r.flash>0?Math.min(1,(r.flash>1,1)):0,T=r.lean?r.lean[0]:0,_=r.lean?r.lean[1]:0,$=r.spacing??1,J=r.scale??1,h=r.x,ee=r.y,X=r.z||0,W=r.rot||0,d=r.fx;for(const G of c.slices){if((a+1)*A>t.length)return-1;const F=Ae(G.canvas),n=a*A;t[n]=h,t[n+1]=ee,t[n+2]=X,t[n+3]=W,t[n+4]=F[0],t[n+5]=F[1],t[n+6]=F[2],t[n+7]=F[3],t[n+8]=l,t[n+9]=i,t[n+10]=T,t[n+11]=_,t[n+12]=G.z,t[n+13]=$,t[n+14]=J,t[n+15]=0,d?(t[n+16]=d[0]||0,t[n+17]=d[1]||0,t[n+18]=d[2]||0,t[n+19]=d[3]||0):(t[n+16]=0,t[n+17]=0,t[n+18]=0,t[n+19]=0),a++}return a}function ve(t){let a=ue.get(t);if(a&&a.version===(t._version||0))return a.tex;a&&e.deleteTexture(a.tex);const r=e.createTexture();return e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),z(),ue.set(t,{tex:r,version:t._version||0}),r}const O=(t,a,r)=>{e.uniform2f(t.u.u_cam,a.x,a.y),e.uniform4f(t.u.u_view,Math.cos(-a.angle),Math.sin(-a.angle),a.squash,Math.sqrt(Math.max(0,1-a.squash*a.squash))),e.uniform4f(t.u.u_scr,u.width,u.height,a.zoom,a.spacing??1),e.uniform2f(t.u.u_shake,r[0],r[1])};function Z(t,a,r,c,l){if(!(c<=0)){if(e.bindVertexArray(t),r){e.bindBuffer(e.ARRAY_BUFFER,a);for(let i=0;i<5;i++)e.vertexAttribPointer(1+i,4,e.FLOAT,!1,A*4,r*A*4+i*16)}for(let i=0;i<l;i++)e.uniform1f(s.u.u_sub,i/l),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,c);if(r)for(let i=0;i<5;i++)e.vertexAttribPointer(1+i,4,e.FLOAT,!1,A*4,i*16)}}const p={gl:e,canvas:u,stats:{},setShader(t){const[a,r]=de(t),c=U(e,a,r);return e.deleteProgram(s.p),s=c,P=t||null,s},get program(){return s},get atlas(){return B},sync(){(u.width!==o.width||u.height!==o.height)&&(u.width=o.width,u.height=o.height);const t=o.style,a=getComputedStyle(o);if(Object.assign(u.style,{position:a.position==="static"?"absolute":a.position,left:t.left||a.left,top:t.top||a.top,width:t.width||o.clientWidth+"px",height:t.height||o.clientHeight+"px",transform:t.transform,imageRendering:"pixelated",pointerEvents:"none"}),a.position==="static"){const r=o.getBoundingClientRect();Object.assign(u.style,{left:r.left+scrollX+"px",top:r.top+scrollY+"px"})}},setGroup(t,a,r={}){let c=0;for(const _ of a)c+=_.stack.slices.length;const l=new Float32Array(Math.max(1,c)*A);let i=0;for(const _ of a)i=oe(l,i,_);let T=L.get(t);if(!T){const _=e.createBuffer();T={buf:_,vao:ie(_),n:0},L.set(t,T)}e.bindBuffer(e.ARRAY_BUFFER,T.buf),e.bufferData(e.ARRAY_BUFFER,l,e.STATIC_DRAW),T.n=i,T.tile=!!r.tile},hasGroup(t){return L.has(t)},deleteGroup(t){const a=L.get(t);a&&(e.deleteBuffer(a.buf),e.deleteVertexArray(a.vao),L.delete(t))},setStatic(t){this.setGroup("static",t)},render(t,a=[],r={}){(u.width!==o.width||u.height!==o.height||u.style.transform!==o.style.transform)&&p.sync();const c=r.shake||[0,0];let l=0,i=-1,T=-1;for(const n of a){if(!n.stack||n===r.xray)continue;const E=oe(b,l,n);if(E<0){const w=new Float32Array(b.length*2);return w.set(b),b=w,p.render(t,a,r)}l=E}if(r.xray&&r.xray.stack){i=l;const n=oe(b,l,r.xray);if(n<0){const E=new Float32Array(b.length*2);return E.set(b),b=E,p.render(t,a,r)}l=T=n}e.bindBuffer(e.ARRAY_BUFFER,k),e.bufferData(e.ARRAY_BUFFER,b.subarray(0,l*A),e.STREAM_DRAW),ne();const _=r.outline??v.outline,$=!!(P&&P.mrt),J=!!(_||r.post);e.bindFramebuffer(e.FRAMEBUFFER,J?he(u.width,u.height,$).fb:null);const h=$&&J,ee=h?[e.COLOR_ATTACHMENT0,e.NONE]:null,X=h?[e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1]:null;h&&e.drawBuffers(X),e.viewport(0,0,u.width,u.height);const W=V(r.bg||v.bg||"#1b2a33");if(e.clearColor(W[0],W[1],W[2],1),e.clearDepth(1),e.clearStencil(0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT|e.STENCIL_BUFFER_BIT),h&&(e.clearBufferfv(e.COLOR,1,[0,0,0,0]),e.drawBuffers(ee)),e.disable(e.DEPTH_TEST),r.ground&&r.ground.length){e.useProgram(D.p),e.bindVertexArray(Y),O(D,t,c),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.activeTexture(e.TEXTURE0),e.uniform1i(D.u.u_tex,0);for(const n of r.ground)e.bindTexture(e.TEXTURE_2D,ve(n.canvas)),e.uniform4f(D.u.u_rect,n.x,n.y,n.w,n.h),e.uniform1f(D.u.u_z,n.z||0),e.drawArrays(e.TRIANGLE_STRIP,0,4);e.disable(e.BLEND)}r.underlay&&(e.useProgram(x.p),e.bindVertexArray(Y),p._under||(p._under=e.createTexture()),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,p._under),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,r.underlay),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),z(),e.useProgram(S.p),e.uniform1i(S.u.u_tex,0),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.disable(e.BLEND)),e.useProgram(s.p),O(s,t,c),r.uniforms&&r.uniforms(e,s),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,B),e.uniform1i(s.u.u_atlas,0);const d=Math.max(1,Math.min(16,Math.ceil(t.zoom*(t.spacing??1)-1e-6)));if(r.sunShadows){const n=r.sunShadows;e.uniform3f(s.u.u_sun,1,n.dx??.55,n.dy??.32),e.uniform4f(s.u.u_sil,.02,.03,.06,n.alpha??.28),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.enable(e.STENCIL_TEST),e.stencilFunc(e.EQUAL,0,255),e.stencilOp(e.KEEP,e.KEEP,e.INCR),e.uniform1f(s.u.u_sub,0);for(const[E,w]of L)w.n&&(!r.groups||r.groups.has(E))&&(e.bindVertexArray(w.vao),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,w.n));e.bindVertexArray(j),l&&e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,l),e.disable(e.STENCIL_TEST),e.disable(e.BLEND),e.clear(e.STENCIL_BUFFER_BIT),e.uniform3f(s.u.u_sun,0,0,0)}e.uniform4f(s.u.u_sil,0,0,0,0),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.depthMask(!0),h&&e.drawBuffers(X);let G=0;for(const[n,E]of L)E.n&&(!r.groups||r.groups.has(n))&&(e.uniform1f(s.u.u_tile,E.tile?1:0),Z(E.vao,E.buf,0,E.n,d),G+=E.n);if(e.uniform1f(s.u.u_tile,0),Z(j,k,0,i>=0?i:l,d),r.blobs&&r.blobs.length){const n=new Float32Array(r.blobs.length*5);r.blobs.forEach((E,w)=>n.set(E,w*5)),e.bindBuffer(e.ARRAY_BUFFER,se),e.bufferData(e.ARRAY_BUFFER,n,e.STREAM_DRAW),e.useProgram(y.p),O(y,t,c),h&&e.drawBuffers(ee),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.depthMask(!1),e.enable(e.STENCIL_TEST),e.stencilFunc(e.EQUAL,0,255),e.stencilOp(e.KEEP,e.KEEP,e.INCR),e.bindVertexArray(ce),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,r.blobs.length),e.disable(e.STENCIL_TEST),e.clear(e.STENCIL_BUFFER_BIT),e.disable(e.BLEND),e.depthMask(!0),h&&e.drawBuffers(X),e.useProgram(s.p),O(s,t,c),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,B)}const F={gl:e,cam:t,shake:c,W:u.width,H:u.height,mrt:h,camUniforms:n=>O(n,t,c),drawQuad:()=>{e.bindVertexArray(Y),e.drawArrays(e.TRIANGLE_STRIP,0,4)}};if(r.passes&&r.passes.length){for(const n of r.passes)n(F);e.useProgram(s.p),O(s,t,c),r.uniforms&&r.uniforms(e,s),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,B),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.depthMask(!0),e.disable(e.BLEND),h&&e.drawBuffers(X)}if(i>=0){e.enable(e.STENCIL_TEST),e.stencilFunc(e.ALWAYS,1,255),e.stencilOp(e.KEEP,e.KEEP,e.REPLACE),Z(j,k,i,T-i,d),e.stencilFunc(e.EQUAL,0,255),e.stencilOp(e.KEEP,e.KEEP,e.INCR),e.depthFunc(e.GREATER),e.depthMask(!1),e.enable(e.BLEND),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA);const n=V(r.xrayColor||"#8fe0ff");e.uniform4f(s.u.u_sil,n[0],n[1],n[2],r.xrayAlpha??.62),Z(j,k,i,T-i,d),e.uniform4f(s.u.u_sil,0,0,0,0),e.disable(e.BLEND),e.depthFunc(e.LEQUAL),e.depthMask(!0),e.disable(e.STENCIL_TEST)}if(r.post)e.bindFramebuffer(e.FRAMEBUFFER,null),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.disable(e.STENCIL_TEST),Object.assign(F,{color:f.color,depth:f.depth,aux:f.aux,outline:_?{color:V(typeof _=="string"?_:"#181425"),thr:r.outlineDepth??v.outlineDepth??3}:null}),r.post(F),e.activeTexture(e.TEXTURE0);else if(_){e.bindFramebuffer(e.FRAMEBUFFER,null),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.useProgram(x.p),e.bindVertexArray(Y),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,f.color),e.uniform1i(x.u.u_color,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,f.depth),e.uniform1i(x.u.u_depth,1);const n=V(typeof _=="string"?_:"#181425");e.uniform3f(x.u.u_line,n[0],n[1],n[2]),e.uniform1f(x.u.u_thr,r.outlineDepth??v.outlineDepth??3),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.activeTexture(e.TEXTURE0)}return e.bindVertexArray(null),p.stats={static:G,dynamic:l,fill:d,quads:(G+l)*d},p.stats},clearAtlas(){I&&I.fill(0),g=K=-1,re=new WeakMap,m=1,C=1,M=0},dispose(){u.remove();const t=e.getExtension("WEBGL_lose_context");t&&t.loseContext()}};return p.sync(),p}return{create:xe,CAM:N,compile:U,QUAD_VS:te,hex3:V}});
