// 해양박물관 원통 수조: 실제 어종 질감, 몸을 휘는 헤엄, 물속 거리에 따라 잠기는 빛, 일렁이는 바닥 빛
import * as THREE from 'three';
const PI = Math.PI, b64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
const COM = `uniform float uT,uR,uY0,uY1; uniform sampler2D uTx;
float ca(vec2 p){ p=mod(p*2.1,6.28318)-250.; float t=uT*.5; vec2 i=p; float c=1.; for(int n=0;n<4;n++){ float q=t*(1.-(3.5/float(n+1))); i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x)); c+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005))); } c/=4.; c=1.17-pow(c,1.4); return min(pow(abs(c),8.),1.6); }
vec3 wat(float y){ float h=clamp((y-uY0)/(uY1-uY0),0.,1.); return mix(vec3(.012,.075,.13),vec3(.07,.30,.40),h*h*.75+h*.25); }
float inl(vec3 c,vec3 p){ vec3 d=p-c; float L=length(d); d/=max(L,1e-4); float a=dot(d.xz,d.xz),b=dot(c.xz,d.xz),k=dot(c.xz,c.xz)-uR*uR; float s=max(b*b-a*k,0.); return clamp(L-max((-b-sqrt(s))/max(a,1e-5),0.),0.,30.); }
vec3 sub(vec3 col,vec3 c,vec3 p){ float l=inl(c,p); return mix(wat(p.y),col,exp(-l*vec3(.21,.075,.06))); }
vec3 lit(vec3 n,vec3 p){ float h=clamp((p.y-uY0)/(uY1-uY0),0.,1.); float up=n.y*.5+.5; vec3 a=mix(vec3(.10,.17,.21),vec3(.72,.98,1.05),up*up)*(.55+.7*h); return a+vec3(1.1,1.3,1.2)*max(n.y,0.)*ca(p.xz+p.y*.25)*1.1; }`;
const V0 = `varying vec3 vP,vN,vC; varying vec2 vU; varying float vK; `, CAM = `vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; vP=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);`;
const SWIM = `attribute vec4 iA,iB; ${V0} uniform float uT;
vec3 at(float t){ float e=iA.z+t*iA.w; float r=iA.x*(1.+.13*sin(e*2.+iB.y)+.06*sin(e*3.7+iB.y*2.)); return vec3(sin(e)*r+iB.z*.6,iA.y+sin(t*.23+iB.y)*.32+sin(e*2.+iB.y)*.16,cos(e)*r+fract(iB.z*7.)*.5); }
void main(){ vec3 c=at(uT),d=normalize(at(uT+.18*sign(1.))-c); d.y*=.6; d=normalize(d); vec3 s=normalize(cross(vec3(0,1,0),d)),u=cross(d,s); vec3 p=position; float k=.5-p.z,f=uT*iB.w+iB.y*9.; p.x+=sin(f-k*3.4)*(.018+.13*k*k)*.72; float yw=-cos(f-k*3.4)*.26*k; vec3 n=normalize(normal+vec3(0,0,yw)); vec3 q=c+(s*p.x+u*p.y+d*p.z)*iB.x; vN=normalize(s*n.x+u*n.y+d*n.z); vU=uv; vK=iB.y; ${CAM} }`;
const RAYV = `attribute vec4 iA,iB; ${V0} uniform float uT;
vec3 at(float t){ float e=iA.z+t*iA.w; float r=iA.x*(1.+.16*sin(e*2.+iB.y)); return vec3(sin(e)*r,iA.y+sin(t*.17+iB.y)*.7,cos(e)*r); }
void main(){ vec3 c=at(uT),d=normalize(at(uT+.2)-c),s=normalize(cross(vec3(0,1,0),d)),u=cross(d,s); vec3 p=position; float w=abs(p.x)*2.; float f=uT*iB.w+iB.y; p.y+=sin(f+p.z*4.)*w*w*.13; p.x*=1.-.06*w*abs(sin(f)); vec3 q=c+(s*p.x+u*p.y+d*p.z)*iB.x; vN=normalize(s*(normal.x-sign(p.x)*cos(f+p.z*4.)*0.+-sin(f+p.z*4.)*w*.35*sign(p.x))+u*normal.y+d*normal.z); vU=uv; vK=iB.y; ${CAM} }`;
const RAYF = `${V0} ${COM} float h2(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } void main(){ vec3 n=normalize(vN); vec2 g=floor(vU*34.),l=fract(vU*34.)-.5; float sp=smoothstep(.34,.2,length(l+(vec2(h2(g),h2(g+3.))-.5)*.5))*step(.5,h2(g+9.)); vec3 c=n.y>0.||vU.y<0.?mix(vec3(.20,.17,.125),vec3(.46,.43,.33),sp*.8)*(.8+.4*h2(floor(vU*90.))*.5):vec3(.78,.76,.72); gl_FragColor=vec4(sub(c*lit(n,vP),vC,vP),1.); #include <colorspace_fragment>
}`.replace('#include', '\n#include');
const FISHF = `${V0} ${COM} void main(){ vec4 t=texture2D(uTx,vU); if(t.a<.42) discard; vec3 n=normalize(vN); vec3 v=normalize(vC-vP); if(dot(n,v)<0.) n=-n; vec3 c=t.rgb*(.92+.16*fract(vK*3.7)); float sp=pow(max(dot(n,normalize(v+vec3(0,1.2,0))),0.),26.); vec3 o=c*lit(n,vP)*1.75+vec3(.75,.95,1.)*sp*.42*(.35+ca(vP.xz)); gl_FragColor=vec4(sub(o,vC,vP),1.);
#include <colorspace_fragment>
}`;
const REEFV = `attribute vec4 iA,iB,iC; ${V0} uniform float uT; void main(){ vec3 p=position*vec3(iB.x,iB.y,iB.x); float c=cos(iA.w),s=sin(iA.w); if(iB.z>0.){ float h=position.y; p.x+=sin(uT*.8+iA.x*2.+h*2.6)*h*h*iB.z; p.z+=cos(uT*.63+iA.z*2.+h*2.)*h*h*iB.z*.7; } vec3 q=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iA.xyz; vec3 n=normal/vec3(iB.x,iB.y,iB.x); n=normalize(n); vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); vU=uv; vK=iB.w; vCol=iC.rgb; ${CAM} }`;
const REEFF = `varying vec3 vCol; ${V0} ${COM} void main(){ vec4 t=texture2D(uTx,vU); if(t.a<.5) discard; vec3 n=normalize(vN); if(vK>.5) n=normalize(vec3(n.x*.3,.8,n.z*.3)); float g=dot(t.rgb,vec3(.33,.5,.17)); vec3 c=mix(t.rgb,vec3(g)*1.9,vCol.r<2.?.86:0.)*(vCol.r<2.?vCol:vec3(1.)); gl_FragColor=vec4(sub(c*lit(n,vP)*(.55+.45*smoothstep(uY0,uY0+.8,vP.y)),vC,vP),1.);
#include <colorspace_fragment>
}`;
const PV = `${V0} void main(){ vec3 q=position; vN=normal; vU=uv; ${CAM} }`;
const SANDF = `${V0} ${COM} float h2(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } void main(){ vec2 p=vP.xz; float w=sin(p.x*7.+ns(p*1.3)*7.)*.5+.5; vec3 c=vec3(.60,.53,.41)*(.72+.2*w+.2*ns(p*3.)+.22*h2(floor(p*95.))); gl_FragColor=vec4(sub(c*lit(vec3(0,1,0),vP),vC,vP),1.);
#include <colorspace_fragment>
}`;
const BACKF = `${V0} ${COM} void main(){ vec3 d=normalize(vP-vC); float l=inl(vC,vP); float an=atan(vP.x,vP.z),r=0.; for(int i=0;i<5;i++){ vec3 p=vP-d*l*(float(i)+.5)/5.; float a=p.x*1.1+p.z*.7+(uY1-p.y)*.22; r+=pow(.5+.5*sin(a*2.3+sin(uT*.3+a)*1.2),5.)*pow(.5+.5*sin(p.z*1.7-p.x*.6+uT*.21),3.)*smoothstep(uY0,uY1,p.y); } vec3 c=wat(vP.y)*1.1+vec3(.16,.34,.36)*r*.32; float al=1.-exp(-l*.3); gl_FragColor=vec4(c,clamp(al+.18,0.,.97));
#include <colorspace_fragment>
}`;
const GLASSF = `${V0} ${COM} uniform float uTop; void main(){ vec3 n=normalize(vec3(vP.x,0.,vP.z)),v=normalize(vC-vP); float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); float y=vP.y+r.y*9.; float st=smoothstep(.8,.95,sin(r.x*13.+1.))*smoothstep(uTop-1.4,uTop,y)*smoothstep(uTop+3.,uTop+1.6,y); vec3 c=vec3(.10,.13,.16)*.8+vec3(.9,.97,1.)*st*1.6; gl_FragColor=vec4(c,clamp(fr*.75+st*.10,0.,.8));
#include <colorspace_fragment>
}`;
const TOPF = `${V0} ${COM} void main(){ float w=ca(vP.xz*.7)+.5*ca(vP.zx*1.3+3.); vec2 g=fract(vP.xz/2.4+.5+.03*sin(vP.zx*5.+uT))-.5; float lamp=exp(-dot(g,g)*22.); vec3 c=vec3(.10,.40,.50)+vec3(.55,.85,.88)*w*.45+vec3(1.,1.05,1.)*lamp*1.5; gl_FragColor=vec4(sub(c,vC,vP),1.);
#include <colorspace_fragment>
}`;
const GLOWF = `${V0} ${COM} void main(){ float r=length(vP.xz); float k=smoothstep(uR+7.5,uR+.3,r); gl_FragColor=vec4(vec3(.10,.42,.56)*(k*k*.32+k*ca(vP.xz*.8)*.30),1.);
#include <colorspace_fragment>
}`;
const BUBV = `attribute vec4 iA; ${V0} uniform float uT,uY0,uY1; void main(){ float h=fract(iA.w+uT*(.16+.05*fract(iA.w*9.))); vec3 c=vec3(iA.x+sin(h*19.+iA.w*40.)*.07,mix(uY0+.2,uY1,h),iA.z+cos(h*17.+iA.w*31.)*.07); vec4 m=modelViewMatrix*vec4(c,1.); float s=iA.y*(.5+.8*h); vU=position.xy; vP=c; vN=vec3(0,1,0); vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; m.xy+=position.xy*s; gl_Position=projectionMatrix*m; }`;
const BUBF = `${V0} ${COM} void main(){ float d=length(vU); if(d>1.) discard; float e=smoothstep(.55,.95,d)*.5+smoothstep(.35,0.,length(vU-vec2(-.3,.45)))*.9; gl_FragColor=vec4(vec3(.7,.95,1.),e*exp(-inl(vC,vP)*.18));
#include <colorspace_fragment>
}`;
// cx, tz: 수조 가운데, R 반지름, y0~y1 물 높이
export async function tank(B, cx, tz, R, y0, y1, load) {
  const [J, bmp] = await load(), tx = new THREE.Texture(bmp); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = false; tx.anisotropy = 8; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.needsUpdate = true;
  const U = { uT: { value: 0 }, uR: { value: R }, uY0: { value: y0 }, uY1: { value: y1 }, uTx: { value: tx }, uTop: { value: B.r.H } }, g = new THREE.Group(), all = []; g.position.set(cx, 0, tz); B.grp.add(g);
  const mat = (v, f, o = {}) => { const end = (c, t) => { const k = c.lastIndexOf('}'); return c.slice(0, k) + t + '}'; }, m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\n' + end(v, '\n#include <logdepthbuf_vertex>\n'), fragmentShader: '#include <common>\n#include <logdepthbuf_pars_fragment>\n' + end(f, '\n#include <logdepthbuf_fragment>\n'), ...o }); all.push(m); return m; }, rnd = B.rnd;
  const geo = n => { const q = J[n], G = new THREE.InstancedBufferGeometry(), u = new Uint16Array(b64(q.u)), f = new Float32Array(u.length); for (let i = 0; i < u.length; i += 2) { f[i] = u[i] / 65535; f[i + 1] = 1 - u[i + 1] / 65535; } G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b64(q.p)), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b64(q.n)), 3, true)); G.setAttribute('uv', new THREE.BufferAttribute(f, 2)); G.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(q.i)), 1)); return G; };
  const put = (G, L, m, o = 0) => { const n = L.length; for (const k of Object.keys(L[0])) G.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(e => e[k])), 4)); G.instanceCount = n; const q = new THREE.Mesh(G, m); q.frustumCulled = false; q.renderOrder = o; g.add(q); return q; };
  const FM = mat(SWIM, FISHF, { side: THREE.DoubleSide }), rr = (a, b) => a + rnd() * (b - a), H = y1 - y0;
  const school = (n, N, r, h, sp, sz, wag, spread) => { const L = [], ph = rr(0, 6.3), dir = sp; for (let i = 0; i < N; i++) { const k = rr(...sz); L.push({ iA: [Math.min(R - .7, r + rr(-1, 1) * spread), y0 + h * H + rr(-1, 1) * spread * .7, ph + rr(-1, 1) * spread * 1.1, dir * rr(.96, 1.04) ], iB: [k, spread > .5 && N > 12 ? ph + rr(-.25, .25) : rr(0, 6.3), rr(-.4, .4), wag * rr(.85, 1.2)] }); } return L; };
  const SP = (n, L) => put(geo(n), L, FM);
  SP('SmallFishA', [...school('s', 74, 3.7, .66, .27, [.24, .34], 13, .85), ...school('s', 46, 2.9, .34, -.33, [.22, .3], 13, .7)]);
  SP('MediumFishA', school('m', 9, 4.1, .52, .24, [.62, .85], 8, .9)); SP('MediumFishB', [...school('d', 6, 3.2, .2, -.12, [.42, .6], 5, .9), ...school('d', 5, 4.2, .42, .1, [.42, .58], 5, 1)]); SP('Barra', school('b', 5, 3.7, .3, .11, [.75, 1.05], 4.4, .9));
  SP('BigFishB', [{ iA: [3.7, y0 + H * .72, .4, .135], iB: [2.3, 1.2, 0, 3.4] }, { iA: [3.4, y0 + H * .4, 3.6, .15], iB: [1.9, 4.1, 0, 3.7] }]);
  { const G = new THREE.InstancedBufferGeometry(), P = [], N = [], X = [], I = [], n = 16, W = z => z > 0 ? Math.pow(Math.max(0, 1 - Math.pow(z / .42, 1.7)), .8) : Math.pow(Math.max(0, 1 - Math.pow(-z / .36, 1.35)), .9); for (const s of [1, -1]) { const o = P.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const z = -.36 + .78 * j / n, a = i / n * 2 - 1, w = Math.max(0, W(z)) * .56, x = a * w, th = .075 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / .5, .8)), 1.3) * Math.sqrt(Math.max(0, w / .56)); P.push(x, s * th * (s > 0 ? 1 : .5), z); N.push(x * .8 * (s > 0 ? 1 : .4), s, z * .3); X.push(x + .5, z + .5); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(...s > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]); } }
    { const o = P.length / 3; for (let i = 0; i <= 8; i++) { const t = i / 8, r = .014 * (1 - t) + .002; for (const [x, y] of [[r, 0], [0, r], [-r, 0], [0, -r]]) { P.push(x, y, -.33 - t * .75); N.push(x / r, y / r, 0); X.push(.5, -.2); } if (i) for (let k = 0; k < 4; k++) { const a = o + (i - 1) * 4 + k, b = o + (i - 1) * 4 + (k + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); } } }
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(X, 2)); G.setIndex(I); put(G, [{ iA: [3.1, y0 + H * .3, 1.4, .13], iB: [1.35, 2, 0, 1.9] }, { iA: [3.9, y0 + H * .55, 4.4, .12], iB: [1.6, 5, 0, 1.7] }, { iA: [2.7, y0 + H * .8, 2.9, -.14], iB: [1.1, 3.4, 0, 2.1] }], mat(RAYV, RAYF, { side: THREE.DoubleSide })); }
  const RM = mat(REEFV.replace('attribute', 'varying vec3 vCol; attribute'), REEFF, { side: THREE.DoubleSide }), reef = (n, L) => put(geo(n), L.map(([x, y, z, a, s, h, c = [3, 1, 1], sw = 0]) => ({ iA: [x, y0 + y, z, a], iB: [s, h, sw, sw > 0 ? 1 : 0], iC: [...c, 0] })), RM);
  const TAN = [.86, .78, .66], GR = [.62, .62, .58]; reef('RockA', [[0, -.1, 0, .4, 3.2, 3.9, GR], [-.9, .5, .5, 2.2, 2, 2.9, TAN], [2.3, -.1, -1.4, 4, 1.6, 1.7, GR]]); reef('RockC', [[1.3, -.05, 1.3, 1, 2.4, 2.4, TAN], [-2.4, -.05, 1.6, 2.6, 1.9, 2.1, GR], [-1.6, -.05, -2.3, 5, 2.2, 2.6, TAN], [2.9, -.05, 1.9, 3.3, 1.2, 1.5, GR]]);
  const CC = [[1.25, .62, .42], [1.3, .95, .45], [.95, .55, 1.05], [.55, .95, .75], [1.25, .78, .82], [1.1, 1, .8]], near = (a, r) => [Math.sin(a) * r, Math.cos(a) * r], A = [], C2 = [], C3 = [], W1 = [], W2 = []; for (let i = 0; i < 46; i++) { const [x, z] = near(rnd() * 6.3, .5 + Math.sqrt(rnd()) * 3.9), h = Math.max(-.04, 1.05 - Math.hypot(x, z) * .5) * .8, s = rr(.28, .75), c = CC[i % 6]; (i % 2 ? A : C2).push([x, h - .05, z, rnd() * 6.3, s, s * rr(.7, 1.2), c]); if (i < 22) { const q = near(rnd() * 6.3, .8 + rnd() * 3.4); C3.push([q[0], Math.max(-.03, 1.0 - Math.hypot(...q) * .45) * .75, q[1], rnd() * 6.3, rr(.35, .8), rr(.35, .85), CC[(i * 5 + 1) % 6]]); } }
  for (let i = 0; i < 40; i++) { const [x, z] = near([.7, 2.9, 5][i % 3] + rr(-.35, .35), rr(2.6, 4.6)); (i % 3 ? W1 : W2).push([x, -.05, z, rnd() * 6.3, rr(1.6, 2.6), rr(1.2, 2.9), [3, 1, 1], .22]); }
  reef('CoralStoneA', A); reef('CoralStoneB', C2); reef('Coral', C3); reef('SeaweedA', W1); reef('SeaweedB', W2);
  const add = (G, m, o, y = 0) => { G.translate(0, y, 0); const q = new THREE.Mesh(G, m); q.renderOrder = o; q.frustumCulled = false; g.add(q); return q; }, tr = { transparent: true, depthWrite: false };
  add(new THREE.CircleGeometry(R, 56).rotateX(-PI / 2), mat(PV, SANDF), 0, y0 + .02);
  add(new THREE.CylinderGeometry(R - .03, R - .03, H, 72, 1, true), mat(PV, BACKF, { ...tr, side: THREE.BackSide }), 5, (y0 + y1) / 2);
  add(new THREE.CircleGeometry(R, 56).rotateX(PI / 2), mat(PV, TOPF), 0, y1 - .01);
  { const G = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)), L = []; for (let i = 0; i < 130; i++) { const k = i % 3, [x, z] = near([.5, 2.6, 4.6][k], [3.4, 3.9, 2.8][k]); L.push({ iA: [x + rr(-.09, .09), rr(.008, .024), z + rr(-.09, .09), rnd()] }); } put(G, L, mat(BUBV, BUBF, tr), 6); }
  add(new THREE.CylinderGeometry(R + .04, R + .04, H, 72, 1, true), mat(PV, GLASSF, tr), 7, (y0 + y1) / 2);
  add(new THREE.RingGeometry(R + .45, R + 7.5, 72, 1).rotateX(-PI / 2), mat(PV, GLOWF, { ...tr, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 5, .02);
  B.tick(t => { U.uT.value = t % 3600; }); g.traverse(o => { o.castShadow = o.receiveShadow = false; }); return { g, free: () => { tx.dispose(); all.forEach(m => m.dispose()); } };
}
