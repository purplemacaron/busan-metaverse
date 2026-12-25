// 셰이더 재질: 지형·도로·건물 파사드·구조물·식생·물·하늘
import * as THREE from 'three';
export const NL = matchMedia('(pointer:coarse)').matches ? 12 : 24; // 한 번에 계산하는 밤 조명 수
export const U = { uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(.5, .6, .4) }, uSunC: { value: new THREE.Color(1, .95, .85) }, uHaze: { value: new THREE.Color(.62, .73, .86) }, uZen: { value: new THREE.Color(.16, .33, .66) }, uFogD: { value: 1 / 21000 }, uTex: { value: null }, uTexN: { value: null }, uSky0: { value: null }, uSky1: { value: null }, uDusk: { value: 0 }, uTexH: { value: null }, uMap: { value: null }, uLoaded: { value: null }, uPortA: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -9999, 0, 0)) }, uPortB: { value: Array.from({ length: 6 }, () => new THREE.Vector4(1, 0, 1, 1)) }, uTreeR: { value: 95 }, uCam: { value: new THREE.Vector3() }, uWind: { value: 1 }, uCamP: { value: new THREE.Vector3() }, uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -9999, 0, 0)) }, uLampC: { value: Array.from({ length: NL }, () => new THREE.Vector4(1, 1, 1, 0)) }, uLampD: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 1, 0)) } };
let PO = -1; const ROOM = { uRoomP: { value: new THREE.Vector4(0, 0, 1, 0) }, uRoomR: { value: new THREE.Vector4(1, -1, 0, 0) }, uRoomC: { value: 0 } }; // 들어와 있는 건물 안에는 땅을 그리지 않는다: 원점 x,z,cos,sin / 지역 범위
export const roomCut = r => { if (!r) { ROOM.uRoomR.value.set(1, -1, 0, 0); ROOM.uRoomC.value = 0; return; } ROOM.uRoomP.value.set(r.x, r.z, r.c, r.s); ROOM.uRoomR.value.set(r.X0, r.X1, -r.d, 0); ROOM.uRoomC.value = 0; };
export const cutMat = m => { const f = m.onBeforeCompile; m.onBeforeCompile = sh => { f(sh); Object.assign(sh.uniforms, ROOM); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uRoomP,uRoomR; void main() {\n{ vec2 rq=uCamP.xz+vFW.xz-uRoomP.xy; float ru=rq.x*uRoomP.z-rq.y*uRoomP.w, rv=rq.x*uRoomP.w+rq.y*uRoomP.z; if(ru>uRoomR.x&&ru<uRoomR.y&&rv>uRoomR.z&&rv<uRoomR.w) discard; }'); }; return m; };
export const setRev = r => { PO = r ? 1 : -1; };
const X0 = -57 * 512, Z0 = -54 * 512, WX = 118 * 512, WZ = 119 * 512;
const C = THREE.ShaderChunk;
// ---- 대기 원근
const FOGFN = `
uniform vec3 uSun,uSunC,uHaze,uZen,uCam; uniform float uFogD,uNight,uTime;
vec3 skyBase(vec3 d){ float h=max(d.y,0.); float s=max(dot(d,uSun),0.); vec3 c=mix(uHaze,uZen,pow(1.-exp(-h*3.2),.85)); c+=uSunC*(pow(s,6.)*.10+pow(s,64.)*.18)*(1.-uNight*.8); return c; }
uniform sampler2D uSky0,uSky1; uniform float uDusk;
vec3 skyEq(sampler2D t,vec3 d,float u0,float e0){ float sE=max(asin(clamp(uSun.y,0.,1.)),.05); float el=asin(clamp(d.y,0.,1.)); float e=el<sE?el*e0/sE:e0+(el-sE)*(1.5708-e0)/(1.5708-sE); float az=atan(d.x,d.z)-atan(uSun.x,uSun.z); vec2 q=vec2(fract(az/6.28318+u0),clamp(1.-e/1.5708,.002,.998)); vec3 c=textureLod(t,q,0.).rgb,m=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); m+=textureLod(t,vec2(q.x+o.x*.0025,clamp(q.y+o.y*.01,.01,.99)),3.).rgb*.25; } vec3 df=abs(c-m); c=mix(c,m,(1.-smoothstep(.018,.04,max(df.x,max(df.y,df.z))))*smoothstep(.12,.22,c.b-c.r)); return pow(c,vec3(2.4))*6.; }
vec3 skyTex(vec3 d){ vec3 b=skyBase(d); if(uNight>.97) return b; vec3 c=uDusk<.01?skyEq(uSky0,d,.5950,.8360):uDusk>.99?skyEq(uSky1,d,.6130,.0813):mix(skyEq(uSky0,d,.5950,.8360),skyEq(uSky1,d,.6130,.0813),uDusk); return mix(b,c*(1.-uNight),smoothstep(-.005,.09,d.y)*(1.-uNight)); }
vec3 aerial(vec3 col,vec3 v){ float d=length(v); vec3 n=v/max(d,1e-3); float H=1100.; float y=v.y/H; float k=abs(y)<1e-3?1.:(1.-exp(-y))/y; float o=d*uFogD*exp(-max(uCam.y,0.)/H)*k; float f=1.-exp(-o); vec3 fc=skyBase(normalize(vec3(n.x,max(n.y,0.)*.4+.02,n.z))); return mix(col,fc,clamp(f,0.,1.)); }
`;
C.fog_pars_vertex = 'varying vec3 vFW;';
C.lights_fragment_end += `
 if(uNight>.15){ vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 lm=vec3(.270,.240,.225)*(.65+.35*wn.y); float dq=dot(vFW,vFW); if(dq<8100.){ vec3 wp=vFW+uCamP; for(int i=0;i<${NL};i++){ vec3 Lv=uLamp[i].xyz-wp; float d2=dot(Lv,Lv); vec4 lc=uLampC[i], sd=uLampD[i]; float R2=lc.w>1.5?2000.:lc.w>.5?160.:900.; if(d2>R2) continue; float dl=sqrt(d2); vec3 ld=Lv/dl; float k=uLamp[i].w*(max(dot(wn,ld),0.)*.9+.1)*smoothstep(R2,R2*.3,d2); if(lc.w<.5) k*=smoothstep(-.1,.55,ld.y)*14./(d2+14.); else if(lc.w<1.5) k*=5./(d2+5.); else k*=smoothstep(sd.w,mix(sd.w,1.,.55),dot(-ld,sd.xyz))*40./(d2+40.); lm+=lc.rgb*k; } } reflectedLight.directDiffuse+=diffuseColor.rgb*lm*uNight; }`;
C.fog_vertex = 'vFW = mvPosition.xyz * mat3(viewMatrix);';
C.fog_pars_fragment = `varying vec3 vFW; uniform vec3 uCamP; uniform vec4 uLamp[${NL}],uLampC[${NL}],uLampD[${NL}];\n` + FOGFN;
C.fog_fragment = 'gl_FragColor.rgb = aerial(any(isnan(gl_FragColor.rgb)) ? vec3(.3) : clamp(gl_FragColor.rgb, 0., 14.), vFW);';
// ---- 2단 그림자 캐스케이드 (라이트0: 근거리, 라이트1: 원거리 맵)
C.lights_fragment_begin = C.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[0], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if ( receiveShadow ) { vec3 sc = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; float e = max(abs(sc.x-.5),abs(sc.y-.5))*2.; float s0=1.,s1=1.; float bl=smoothstep(.82,.97,e);
    if(bl<1.) s0=getShadow( directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0] );
    if(bl>0.) s1=getShadow( directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, directionalLightShadows[1].shadowIntensity, directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1] );
    directLight.color *= mix(s0,s1,bl); }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`);
export const HASHFN = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);} float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float hi(vec2 c,float s){ uint h=uint(int(c.x+.5)+64)*374761393u^uint(int(c.y+.5)+64)*668265263u^uint(int(s+.5)+1)*2246822519u; h^=h>>15; h*=1274126177u; h^=h>>13; return float(h&65535u)/65536.; }
uniform highp sampler2DArray uTex; uniform highp sampler2DArray uTexH;
vec3 T3(float l,vec2 p){return texture(uTex,vec3(p,l)).rgb;} float TH(float l,vec2 p){return texture(uTexH,vec3(p,l)).r;}
uniform highp sampler2DArray uTexN; vec3 TN(float l,vec2 p){ vec3 t=texture(uTexN,vec3(p,l)).rgb; return vec3(t.xy*2.-1.,min(t.b/.75,1.)); }
vec3 TA(float l,vec2 q,float s,float d){ vec3 a=T3(l,q/s); float k=smoothstep(12.,70.,d); vec3 b=T3(l,q.yx/(s*4.)+.37); float m=smoothstep(.40,.62,TH(4.,q/32.)); a=mix(a,T3(l,q.yx/s+.5),m*.999); return mix(a,b,k*.65); }
vec3 gndN(vec3 n,float l,vec2 q,float k){ vec3 t=TN(l,q); return normalize(n+(viewMatrix*vec4(t.x,0.,-t.y,0.)).xyz*k); }
vec3 bump(vec3 n,vec3 vp,float h){ vec3 sx=dFdx(vp),sy=dFdy(vp); vec3 r1=cross(sy,n),r2=cross(n,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g); }
`;
const PORT = `
uniform vec4 uPortA[6]; uniform vec4 uPortB[6];
void portalCut(vec3 w){ for(int i=0;i<6;i++){ vec3 d=w-uPortA[i].xyz; if(abs(d.y)>14.) continue; float f=d.x*uPortB[i].x+d.z*uPortB[i].y, s=abs(-d.x*uPortB[i].y+d.z*uPortB[i].x); if(f>-1.2&&f<60.&&s<uPortB[i].z+.05&&d.y>.12&&d.y<uPortB[i].w+.3) discard; } }`;
C.logdepthbuf_fragment = C.logdepthbuf_fragment.replace(/gl_FragDepth = ([^;]*);/, (m, e) => `gl_FragDepth = ${e};\n#ifdef DECAL\n gl_FragDepth -= 1.2e-6 + 2.2e-6 * fwidth(vFragDepth) ;\n#endif`);
const bind = (sh, extra = {}) => Object.assign(sh.uniforms, U, extra);
const vtx = (sh, pars, main) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + pars).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + main); };
// ---- 지형
export function terrainMat(far) {
  const m = new THREE.MeshLambertMaterial({ fog: true }); m.onBeforeCompile = sh => {
    bind(sh); vtx(sh, (far ? '' : 'attribute vec4 aS; varying vec4 vS;') + 'varying vec3 vL; varying vec3 vWN;', (far ? '' : 'vS=aS;') + 'vL=(modelMatrix*vec4(transformed,1.)).xyz; vWN=objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + (far ? '' : 'varying vec4 vS;') + 'varying vec3 vL; varying vec3 vWN; uniform sampler2D uMap; uniform sampler2D uLoaded;' + HASHFN + PORT).replace('#include <map_fragment>', `
      vec2 mu=(vL.xz-vec2(${X0}.,${Z0}.))/vec2(${WX}.,${WZ}.); vec4 mc=texture2D(uMap,mu); vec3 mcol=mc.rgb; ${far ? `
      if(mc.a<.74) discard; if(texture2D(uLoaded,mu).r>.5) discard;
      vec3 col=mcol; float dd=length(vFW); float nz=TH(4.,vL.xz/90.)-.5; col*=1.+nz*.35; float slope=1.-vWN.y; col=mix(col,vec3(.30,.27,.22),smoothstep(.45,.7,slope)*.6);` : `
      portalCut(vL); vec2 q=mod(vL.xz,512.); float big=TH(11.,vL.xz/64.)-.5, mid=TH(11.,vL.xz/16.)-.5; float dd=length(vFW);
      vec3 a=TA(4.,q,4.,dd)*1.25*(1.+mid*.6), b=mix(TA(3.,q,4.,dd)*vec3(.95,.98,.92),TA(21.,q,8.,dd),smoothstep(-.02,.16,mid+big*.5)*.75)*(1.+mid*.5), c=mix(TA(0.,q,3.,dd)*vec3(2.85,2.82,2.72),TA(0.,q.yx,2.,dd)*vec3(2.30,2.28,2.22),smoothstep(-.10,.12,big))*(1.+mid*.30)*mix(1.,clamp(T3(22.,q/5.).g*9.,.72,1.2),.6*(1.-smoothstep(25.,80.,dd))), d=TA(12.,q,16.,dd);
      float ed=(TH(7.,q/16.)-.5)*.9; vec4 sS=vS; { float sl0=1.-normalize(vWN).y, tk=vS.z*smoothstep(.015,.07,sl0+ed*.03); sS.z-=tk; sS.y+=tk*.75; sS.x+=tk*.25; } vec4 w=pow(max(sS+vec4(ed,-ed,ed*.6,0.)*.35,0.),vec4(3.)); w/=dot(w,vec4(1.))+1e-4; vec3 col=a*w.x+b*w.y+c*w.z+d*w.w; col*=1.+big*.5;
      float slope=1.-normalize(vWN).y; col=mix(col,TA(6.,q,8.,dd)*.85,smoothstep(.24,.5,slope+ed*.12)*(1.-w.z)); col=mix(col,mcol,smoothstep(350.,2200.,dd)*.75); float dk=vS.x*smoothstep(60.,200.,dd)*.25; col*=1.-dk;`}
      diffuseColor.rgb=col;`).replace('#include <normal_fragment_maps>', far ? '' : 'float bdist=length(vFW); if(bdist<45.){ float tl=w.x>.45?4.:w.z>.45?0.:w.w>.45?12.:3.; normal=mix(gndN(normal,slope>.4?6.:tl,q/(slope>.4?8.:tl==12.?16.:4.),w.z>.45?.8:1.),normal,smoothstep(20.,45.,bdist)); }');
  }; m.customProgramCacheKey = () => 'terr' + far; return m;
}
// ---- 지면 레이어(도로·보도·공원·운동장·차선)
export function groundMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, fog: true, polygonOffset: true, polygonOffsetFactor: PO, polygonOffsetUnits: PO, envMapIntensity: .35 }); m.defines = { ...m.defines, DECAL: 1 };
  const K = Array.from({ length: 48 }, () => [1, 4, 1, 1, 1]); const s = (i, l, sc, r, g, b) => K[i] = [l, sc, r, g, b];
  s(0, 0, 4, 1, 1, 1); s(1, 3, 4, .95, .98, .9); s(2, 3, 4, .85, 1.1, .8); s(3, 11, 4, .72, .36, .26); s(4, 5, 4, .80, .75, .68); s(5, 0, 4, 1.25, 1.25, 1.22); s(6, 2, 2, .98, .96, .92); s(7, 12, 16, 1, 1, 1); s(8, 5, 4, 1.0, .98, .94); s(9, 6, 8, .85, .82, .78); s(10, 7, 2.5, .62, .58, .55); s(11, 7, 2.5, .95, .85, .7); s(12, 0, 3, 1.95, 1.90, 1.80); s(13, 1, 4, .72, .72, .70); s(14, 1, 8, .62, .62, .60); s(15, 23, 4, .95, .9, .8); s(16, 1, 16, .16, .22, .22); s(17, 11, 4, .66, .24, .17); s(19, 21, 4, .9, .82, .6); s(20, 3, 4, .95, 1.1, .85); s(21, 0, 4, 1.15, 1.15, 1.15); s(30, 2, 2, .92, .91, .89); s(40, 11, 4, .98, .98, .96); s(41, 11, 4, .95, .66, .14);
  const arr = (n, f) => `const ${n} KT[48]=${n}[48](${K.map(f).join(',')});`;
  m.onBeforeCompile = sh => {
    bind(sh); vtx(sh, 'attribute vec4 aC; flat varying vec2 vC; varying vec3 vL;', 'vC=aC.xy; vL=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec2 vC; varying vec3 vL; uniform sampler2D uMap;' + HASHFN + PORT + `const vec2 KL[48]=vec2[48](${K.map(k => `vec2(${k[0].toFixed(1)},${k[1].toFixed(1)})`).join(',')}); const vec3 KT[48]=vec3[48](${K.map(k => `vec3(${k.slice(2).map(v => v.toFixed(3)).join(',')})`).join(',')});`)
      .replace('#include <map_fragment>', `int ci=int(vC.x+.5); if(vC.y<.5) portalCut(vL); vec2 q=mod(vL.xz,512.); vec2 lk=KL[ci]; float dd=length(vFW); vec3 col=(ci==6||ci==30||ci==7?T3(lk.x,q/lk.y):TA(lk.x,q,lk.y,dd))*KT[ci]; float big=TH(11.,vL.xz/64.)-.5, mid=TH(11.,vL.xz/16.)-.5; float rg=.95; if(ci==0){ float cr=smoothstep(.56,.70,TH(4.,vL.xz/32.)+big*.25); col=mix(col,T3(22.,q/4.)*1.35,cr*.45*(1.-smoothstep(40.,120.,dd))); col*=1.06-.12*smoothstep(.45,.75,TH(7.,vL.zx/vec2(9.,41.))); }
      if(ci==0||ci==5||ci==21){ col*=1.+big*.35+mid*.22; vec2 pc=floor(q/vec2(7.,5.)); float ph=h21(pc+floor(vL.xz/512.)*7.); if(ph>.86&&ci!=21){ vec2 pf=abs(fract(q/vec2(7.,5.))-.5); if(pf.x<.36&&pf.y<.3) col*=.78; } rg=.86; vec2 mh=fract(q/26.+.31)-.5; float r=length(mh*26.); if(r<.36&&ci==0&&h21(floor(q/26.))>.45){ col=vec3(.17)*(1.+.5*step(.5,fract(r*9.))); rg=.6; } }
      if(ci==1||ci==2||ci==19||ci==20) { col*=1.+big*.55+mid*.3; if(ci==20) col*=1.+.10*step(.5,fract(q.x/16.)); if(ci==2) col*=1.+.09*step(.5,fract(q.y/8.)); }
      if(ci==12){ col*=1.+big*.35+mid*.25; vec2 jn=abs(fract(q/4.)-.5); col*=1.-.35*(1.-smoothstep(10.,45.,dd))*smoothstep(.4925,.4965,max(jn.x,jn.y)); }
      if(ci==16){ float l0=dot(col,vec3(.33)); vec3 av=(ci==16?vec3(.6):vec3(.47,.465,.45))*KT[ci]*(ci==12?1./KT[12]*vec3(.80,.79,.76):vec3(1.)); col=mix(av*(1.+big*.35+mid*.25),col,.34); }
      if(ci==8){ col*=1.+big*.2; col=mix(col*.62,col,smoothstep(.15,.9,vL.y)); rg=mix(.45,.95,smoothstep(.1,.7,vL.y)); }
      if(ci==40||ci==41){ float wear=TH(0.,q/4.); col=KT[ci]*mix(.72,.95,smoothstep(.35,.6,wear)); rg=.7; }
      if(ci==30||ci==6) col*=1.+big*.4; if(ci==16){ rg=.12; }
      if(ci<30) col=mix(col,texture2D(uMap,(vL.xz-vec2(${X0}.,${Z0}.))/vec2(${WX}.,${WZ}.)).rgb,smoothstep(700.,2600.,dd)*.6);
      diffuseColor.rgb=col;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <normal_fragment_maps>', 'if(dd<40.&&ci<40){ normal=mix(gndN(normal,lk.x,q/lk.y,ci==0||ci==5||ci==21?.75:ci==16?.1:.9),normal,smoothstep(15.,40.,dd)); }');
  }; return m;
}
// ---- 콘크리트/강재 구조물 (면 색 + 텍스처 레이어) : 250 발광, 251 금속, 252 비닐
export function structMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, fog: true, envMapIntensity: .5 });
  m.onBeforeCompile = sh => {
    bind(sh); vtx(sh, 'attribute vec4 aK; varying vec3 vK; flat varying float vLy; varying vec3 vL; varying vec3 vN0;', 'vK=aK.rgb/255.; vLy=aK.a; vL=transformed; vN0=objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK; flat varying float vLy; varying vec3 vL; varying vec3 vN0; vec2 gQ=vec2(0.); float gL=-1.;' + HASHFN).replace('#include <map_fragment>', `
      vec3 n0=normalize(vN0); vec3 kc=vK*vK; float rg=.85,mt=0.; vec2 q=abs(n0.y)>.7?vL.xz:vec2(dot(vL.xz,vec2(-n0.z,n0.x))/max(length(n0.xz),.01),vL.y);
      if(vLy<16.){ vec2 tq=q/(vLy>7.5&&vLy<8.5?1.5:vLy==6.?8.:vLy==10.?4.:vLy==9.?1.4:3.); gQ=tq; gL=vLy; vec3 t=T3(vLy,tq); if(vLy==8.||vLy==14.||vLy==6.||vLy==3.) kc=t*vK; else if(vLy==15.) kc=t*2.*vK*vK; else kc=t*vK*1.12*mix(vK,vec3(1.),.45); kc*=1.-.22*smoothstep(.45,.8,TH(9.,q/vec2(9.,17.)))*step(abs(n0.y),.7); if(vLy==13.){rg=.5;mt=.2;} }
      else if(vLy>250.5&&vLy<251.5){ rg=.42; mt=.45; } else if(vLy>251.5) { rg=.3; }
      diffuseColor.rgb=kc;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rg;').replace('#include <normal_fragment_maps>', 'float nd=length(vFW); if(gL>-.5&&nd<60.){ vec3 t=TN(gL,gQ), n1=normalize(vN0); vec3 w=abs(n1.y)>.7?vec3(t.x,0.,-t.y):normalize(vec3(-n1.z,0.,n1.x)+1e-5)*t.x-vec3(0.,t.y,0.); normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz*(gL==9.?.4:.75)*(1.-smoothstep(25.,60.,nd))); }').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mt;').replace('#include <emissivemap_fragment>', 'if(vLy==250.) totalEmissiveRadiance+=vK*vK*(.9+uNight*2.); if(vLy==247.) totalEmissiveRadiance+=kc*(.35+.65*(.5+.5*cos(6.283*(uTime*.03+vL.y*.004+vec3(0.,.33,.67)))))*uNight*.55; if(vLy==249.) totalEmissiveRadiance+=vK*vK*uNight*4.; if(vLy==248.) totalEmissiveRadiance+=mix(vK*vK,.5+.5*cos(6.283*(uTime*.035+dot(vL.xz,vec2(.0012,.0009))+vL.y*.006+vec3(0.,.33,.67))),.7)*uNight*4.;');
  }; return m;
}
// ---- 건물 파사드
const FACADE = `
flat varying vec4 vD; flat varying vec4 vM; varying vec2 vUV; varying vec3 vCol; flat varying float vLay; varying vec3 vL; varying vec3 vN0;
float bx(vec2 p,vec4 r,vec2 px){ vec2 a=smoothstep(r.xy-px,r.xy+px,p), b=1.-smoothstep(r.zw-px,r.zw+px,p); return a.x*a.y*b.x*b.y; }
float gRough,gMetal; vec3 gEmi; float gBump; vec2 gQ,gTl=vec2(0.); float gL=-1.,gN=1.;
float layOf(float l,float sd,float ty){ float k=mod(sd,8.); if(l==8.) return k<3.?8.:k<6.?18.:19.; if(l==9.) return ty<1.5&&k<2.?17.:9.; if(l==10.) return k<4.?10.:16.; if(l==1.) return k<4.?1.:20.; return l; }
vec3 facade(){
  gRough=.88; gMetal=0.; gEmi=vec3(0.); gBump=0.; vec3 n0=normalize(vN0); float ty=vD.x; vec3 colr=vCol; float dist=length(vFW);
  if(ty>199.){ // 지붕
    vec2 q=vL.xz; vec3 t; if(vLay==13.||vLay==14.){ q=vUV; t=T3(vLay,vLay==13.?q/3.:q/4.8); gQ=vLay==13.?q/3.:q/4.8; if(dot(vUV,vUV)==0.){ t=T3(vLay,vL.xz/4.); gQ=vL.xz/4.; } } else { t=T3(vLay,q/6.); gQ=q/6.; } gL=min(vLay,23.);
    vec3 c=vLay==14.?t*mix(vec3(1.4),colr*2.6,step(.4,abs(colr.r-colr.b)+.2)):t*colr*colr*1.35; if(vLay==11.){ float s0=h11(vD.y)*7.; c=mix(c,textureLod(uTex,vec3(q/6.,11.),9.).rgb*colr*colr*1.35,.45); float st=TH(9.,q/13.+s0)*.5+TH(4.,q/31.+s0)*.5; c*=mix(.84,1.08,st); c=mix(c,vec3(.33,.32,.3),.20*smoothstep(.45,.95,TH(9.,q/7.+s0)*.55+TH(4.,q/19.-s0)*.45)); vec2 sm=abs(fract(q/vec2(3.6,7.2)+s0)-.5); c*=1.-.16*step(.4965,sm.x)*(1.-smoothstep(20.,45.,dist)); /* 방수 이음매 */ }
    if(vLay==252.){ c=vec3(.75,.8,.82); gRough=.25; gL=-1.; } if(vLay==13.){gRough=.5;gMetal=.15;} return c; }
  float bw=max(vM.x/20.,.05), fh=max(vM.y/20.,1.8), nf=vM.z, nb=max(vM.w,1.), seed=vD.y; float sty=mod(vD.z,16.), band=floor(vD.z/16.); float fg=vD.w; bool isF=mod(fg,2.)>.5, endw=mod(floor(fg/2.),2.)>.5, nob=mod(floor(fg/4.),2.)>.5, thin=mod(floor(fg/16.),2.)>.5;
  vec2 uv=vUV; vec2 cell=floor(uv); vec2 p=fract(uv)*vec2(bw,fh); vec2 px=clamp(fwidth(uv)*vec2(bw,fh)*.7,vec2(.0015),vec2(3.)); float far=smoothstep(.22,.7,max(px.x/bw,px.y/fh));
  vec2 wm=uv*vec2(bw,fh); float r1=hi(cell,seed), r2=h21(cell.yx+seed*3.1+7.);
  float ly=layOf(vLay,floor(seed+.5),ty); gL=ly; gQ=wm/(ly==13.?3.:ly==8.||ly==18.?1.5:ly==19.?3.2:ly==17.?4.:ly==16.?1.2:ly==9.?1.4:ly==17.?3.:3.); vec3 tx=T3(ly,gQ); if(ly==9.) tx=mix(textureLod(uTex,vec3(gQ,9.),9.).rgb,tx,.55); if(ly==16.){ vec2 pj=abs(fract(wm/vec2(1.2,.6))-.5); tx=tx*1.35*(1.-.4*smoothstep(.485,.495,max(pj.x,pj.y))*(1.-far)); } vec3 wall=vLay==8.?tx*colr*1.05:tx*colr*mix(colr,vec3(1.),.35)*1.05; float grime=TH(9.,wm/vec2(11.,23.)+seed); wall*=1.-.17*smoothstep(.45,.85,grime)*(ty>2.5&&ty<4.5||ty==7.?.4:1.); { float hb=max(wm.y,0.); wall*=mix(.66+.20*TH(7.,vec2(wm.x/5.,hb/3.)),1.,smoothstep(0.,.35+.9*TH(4.,vec2(wm.x/9.,.3)),hb)); } /* 바닥에 닿는 부분의 때와 그늘 */
  if(uv.y<0.) return wall*.72;
  bool top=cell.y>nf-.5; bool gnd=cell.y<.5; vec4 R=vec4(0.); float has=1.; float fr=.055; float mull=0.; float recess=.13; vec3 frC=vec3(.72); float refl=.35; vec3 gl=vec3(.10,.13,.15); bool shop=false; float rail=0.;
  if(nob||top||(thin&&hi(vec2(cell.x,99.),seed)<.6)) has=0.;
  if(ty<.5){ float w=min(1.7,bw*.6); R=vec4(bw*.5-w*.5,.95,bw*.5+w*.5,min(2.2,fh-.35)); has*=step(.18,r1); mull=1.; frC=vec3(.8); }
  else if(ty<1.5){ float w=sty<2.?min(2.2,bw*.66):min(1.5,bw*.5); R=vec4(bw*.5-w*.5,.85,bw*.5+w*.5,min(2.3,fh-.35)); has*=step(.14,r1); mull=1.; frC=sty==1.?vec3(.25,.2,.17):vec3(.8); }
  else if(ty<2.5){ if(gnd&&(isF||seed>150.)){ shop=true; R=vec4(.1,.08,bw-.1,fh-.85); mull=1.; frC=r2<.5?vec3(.16):vec3(.55); recess=.08; } else if(sty<.5) R=vec4(.35,.85,bw-.35,fh-.45),mull=2.; else if(sty<1.5) R=vec4(0.,.9,bw,fh-.5),mull=1.; else if(sty<2.5) R=vec4(bw*.5-min(.9,bw*.4),.8,bw*.5+min(.9,bw*.4),fh-.5),mull=1.; else { R=vec4(.12,.3,bw-.12,fh-.2); mull=2.; refl=.6; } frC=shop?frC:vec3(.35); }
  else if(ty<3.5){ vec3 acc=band<1.?vec3(.62,.40,.25):band<2.?vec3(.22,.33,.45):band<3.?vec3(.36,.29,.25):band<4.?vec3(.20,.24,.29):band<5.?vec3(.46,.40,.31):band<6.?vec3(.16,.31,.40):band<7.?vec3(.46,.20,.14):vec3(.25,.35,.25);
    if(endw){ has*=step(abs(cell.x-floor(nb*.5)),.1)*step(.5,h11(seed)); float w=.55; R=vec4(bw*.5-w,1.1,bw*.5+w,fh-.7); float sx=uv.x/nb; float ln=step(.12,sx)*step(sx,.24)+step(.76,sx)*step(sx,.88); if(sty>1.) wall=mix(wall,acc*(.7+tx*.4),ln*.9); }
    else { bool sm=hi(vec2(cell.x,77.),seed)<.36&&nb>3.; R=sm?vec4(bw*.5-.75,1.05,bw*.5+.75,fh-.55):vec4(.5,.28,bw-.5,fh-.45); mull=1.; rail=sm?0.:1.; float pc=mod(cell.x,sty<1.?3.:sty<2.?4.:2.); float strp=pc<.5?1.:0.; if(sty<3.) wall=mix(wall,acc*(.65+tx*.45),strp*step(1.5,nb)*(sty<2.?1.:.0)); if(sty>=2.&&p.x<.3) wall*=.86; }
    if(cell.y>nf-2.5&&band>3.) wall=mix(wall,acc*(.7+.4*tx),.85); if(cell.y<2.) wall=mix(wall,vec3(.42,.38,.34)*tx*1.1,.85); recess=.3; refl=.32; frC=vec3(.52,.53,.54); }
  else if(ty<4.5){ R=vec4(sty<1.?.0:.06,sty==2.?.9:.04,bw-(sty<1.?.0:.06),fh-.04); mull=sty==0.?1.:0.; recess=.04; refl=.85; frC=sty<2.?vec3(.32,.35,.38):vec3(.6); fr=.045; gl=sty==1.?vec3(.10,.17,.17):sty==2.?vec3(.12,.11,.10):vec3(.10,.15,.21); if(gnd&&!nob){R=vec4(.05,.05,bw-.05,fh-.4);} }
  else if(ty<5.5){ has*=step(.35,r1); if(gnd&&isF&&r1>.4){ float w=min(bw*.42,2.2); R=vec4(bw*.5-w,.0,bw*.5+w,min(4.2,fh-.6)); float ins=bx(p,R,px); vec3 dr=mix(vec3(.34,.42,.52),vec3(.55,.55,.52),r2)*(.85+.3*step(.5,fract(p.y*4.))); return mix(wall,dr,ins*has*(1.-far)); } R=vec4(.8,fh-1.7,bw-.8,fh-.6); mull=2.; frC=vec3(.6); }
  else if(ty<6.5){ R=vec4(.22,.9,bw-.22,fh-.55); mull=2.; frC=vec3(.8); wall*=mix(1.,.82,step(p.y,.9)*step(sty,1.)); }
  else if(ty<7.5){ R=vec4(.06,.34,bw-.06,fh-.02); mull=sty<2.?1.:0.; recess=.06; refl=.8; gl=sty<1.?vec3(.10,.17,.23):sty<2.?vec3(.13,.17,.18):vec3(.09,.14,.20); frC=vec3(.7); wall=mix(wall,vec3(.75,.77,.78),.5); }
  else if(ty<8.5){ vec3 wood=vec3(.36,.13,.08)*T3(15.,wm/3.)*2.2; float yy=p.y; if(yy>fh-.75){ float k=fract(wm.x*1.4); vec3 dc=mix(vec3(.05,.30,.24),vec3(.55,.14,.08),step(.5,k)); dc=mix(dc,vec3(.85,.62,.2),step(.44,abs(k-.5))); return dc*(yy>fh-.12?.4:1.); } vec4 D=vec4(.45,.35,bw-.45,fh-.95); float ins=bx(p,D,px); vec2 lp=abs(fract(p*vec2(4.5,4.5))-.5); float lat=step(.4,max(lp.x,lp.y)); vec3 pap=mix(vec3(.80,.74,.60),wood,lat*(1.-far)); gEmi=pap*uNight*.8*ins*step(.5,r1); return mix(mix(wall,wood,step(p.y,.35)+step(p.x,.3)+step(bw-.3,p.x)),pap,ins); }
  else if(ty>11.5&&ty<12.5){ R=vec4(bw*.5-.45,.8,bw*.5+.45,fh-.5); frC=vec3(.75); gl=vec3(.16,.14,.24); }
  else if(ty>12.5&&ty<13.5){ vec2 j=abs(fract(wm/vec2(2.5,1.25))-.5); wall*=1.-.18*(1.-far)*step(.485,max(j.x,j.y)); if(gnd){ R=vec4(.12,.05,bw-.12,fh-.8); mull=2.; refl=.5; shop=true;} else { has*=step(.62,h21(vec2(floor(cell.x/3.),seed))); R=vec4(.05,.5,bw-.05,fh-.4); mull=2.; refl=.6; } }
  else if(ty>13.5){ R=vec4(.15,1.1,bw-.15,fh-.35); vec3 c=wall; float ins=bx(p,R,px)*has; return mix(c,vec3(.03),ins*.92); }
  if(ty==4.||ty==7.) frC=mix(gl*2.4,frC,.38);
  float win=bx(p,R,px)*has; float cov=(R.z-R.x)*(R.w-R.y)/(bw*fh)*has; win=mix(win,cov,far);
  if(win<.002){ if(!shop&&ty<3.&&has>.5&&far<.6&&p.y<R.y&&p.x>R.x-.1&&p.x<R.z+.1){ float st=TH(9.,vec2(wm.x*1.7,wm.y*.13+seed))*exp(-(R.y-p.y)*1.6); wall*=1.-.42*smoothstep(.25,.62,st)*(1.-far); } if(has>.5&&far<.6){ vec2 ao=max(max(R.xy-p,p-R.zw),0.); wall*=1.-.22*exp(-length(ao)*16.)*(1.-far); } return wall; }
  // 창 깊이 패럴랙스
  vec3 V=normalize(vFW); vec3 Tn=normalize(vec3(-n0.z,0.,n0.x)); float vn=max(-dot(V,n0),.12); vec2 sh=vec2(-dot(V,Tn),V.y)/vn*recess; vec2 pg=p+sh*vec2(1.,1.); float rv=1.-bx(pg,R,px); rv*=1.-far;
  vec2 ws=R.zw-R.xy; vec2 g=pg-R.xy; float nm=mull>1.5?max(2.,floor(ws.x/1.9)):mull>.5?2.:1.; float mx=abs(fract(g.x/ws.x*nm)-.5)*ws.x/nm; float fe=min(min(g.x,ws.x-g.x),min(g.y,ws.y-g.y)); float fm=1.-smoothstep(fr-px.x,fr+px.x,min(fe,(nm>1.5?ws.x/nm*.5-mx:9.))); if(ty==4.||shop||(ty>2.5&&ty<3.5)) { float hy=shop?ws.y*.78:ty==4.?.9:1.0; fm=max(fm,1.-smoothstep(.03-px.y,.03+px.y,abs(g.y-hy))); } fm*=1.-far;
  // 실내
  float lit=step(ty==4.||ty==13.?.52:.63,h21(cell*vec2(1.,1.)+seed*5.+3.)); vec3 inn=gl; float cur=step(.45,r2); vec3 cc=mix(vec3(.55,.52,.46),vec3(.42,.44,.46),r1); float cw=.18+.35*r1; float gx=g.x/ws.x; float cm=cur*(step(gx,cw)+step(1.-cw,gx)); if(ty<4.) inn=mix(inn,cc*.55,clamp(cm,0.,1.)*(1.-far)+far*cur*.35);
  if(ty==4.||ty==7.){ float bl=step(.7,r1)*step(1.-r2*.7,g.y/ws.y); inn=mix(inn,vec3(.42),bl*.5*(1.-far)); inn*=ty==4.&&g.y<.9?.75:1.; }
  if(shop){ float D=ty>12.?9.:4.2; vec3 ro=vec3(p.x,p.y,0.), rd=vec3(dot(V,Tn),V.y,max(-dot(V,n0),.05)); vec3 rm=vec3(bw,fh-.35,D); float tx_=rd.x>0.?(rm.x-ro.x)/rd.x:-ro.x/min(rd.x,-1e-4), ty_=rd.y>0.?(rm.y-ro.y)/rd.y:-ro.y/min(rd.y,-1e-4), tz_=D/rd.z; float tm=min(tx_,min(ty_,tz_)); vec3 hp=ro+rd*tm; float sk=h21(vec2(cell.x,seed)), sk2=h21(vec2(cell.x+9.,seed)); vec3 sc=.5+.5*cos(6.28*(vec3(0.,.33,.67)+sk)); vec3 rc=mix(vec3(.62,.58,.52),sc*.7,.10);
    if(tm==ty_){ if(rd.y>0.){ vec2 lq=abs(fract(hp.xz/vec2(1.7,1.4))-.5); rc=mix(vec3(.55),vec3(2.4,2.3,2.05),step(lq.x,.33)*step(lq.y,.09)); } else { rc=T3(10.,hp.xz/2.)*vec3(.62,.56,.5)*(.6+.4*hp.z/D); vec2 tb=abs(fract(hp.xz/vec2(1.55,1.6)+sk)-.5); rc*=1.-.65*step(sk2,.45)*step(max(tb.x,tb.y),.24); } }
    else { vec2 w=tm==tz_?hp.xy:hp.zy; float sh=fract(w.y/.42), row=floor(w.y/.42); if(sk2>.45){ float it=h21(vec2(floor(w.x/.13+h11(row+sk*9.)*5.),row+sk*31.)); vec3 pc=.5+.5*cos(6.28*(vec3(0.,.33,.67)+it*3.)); float hh=.45+.4*fract(it*17.); vec3 bk=vec3(.30,.28,.26); pc=mix(vec3(dot(pc,vec3(.33))),pc,.38)*mix(vec3(1.),vec3(1.12,.98,.80),step(.4,fract(it*7.3)))*(.32+.55*fract(it*29.)); float lb=step(.35,fract(sh/hh))*step(fract(sh/hh),.62); pc=mix(pc,vec3(.78,.76,.70),lb*.55); rc=w.y>2.1?rc*.9:sh<.07?vec3(.62):sh<hh?pc:bk*.6; } else { rc*=.9; if(w.y<1.15) rc=T3(15.,w.yx/2.4)*vec3(.95,.72,.50)*(w.y>1.09?1.5:1.); vec2 pq=abs(fract(w/vec2(1.9,9.))*vec2(1.9,9.)-vec2(.95,1.75)); if(max(pq.x-.45,pq.y-.3)<0.) { vec2 pf=(pq+vec2(-.45,-.3)); float ph_=TH(4.,w*.9+sk*7.); rc=max(pf.x,pf.y)>-.035?vec3(.14,.11,.09):mix(vec3(.80,.77,.70),mix(sc*.6,vec3(.25,.30,.33),.5),smoothstep(.35,.6,ph_)); } } if(tm!=tz_) rc*=.78; }
    rc=mix(vec3(dot(rc,vec3(.33))),rc,1.15)*mix(1.,.55,hp.z/D); inn=mix(rc*.36,mix(vec3(.42,.36,.28),sc,.15)*.4,far); gEmi=mix(rc,vec3(.6,.55,.45),far)*(.05+uNight*.62); refl=.22; }
  vec3 warm=mix(vec3(1.,.70,.40),vec3(.84,.92,1.),step(.6,r1)); if(!shop){ float wy=ty>2.5&&ty<3.5?.9:1.; if(far<.98){ // 창 안쪽 방: 천장등, 벽, 바닥, 가구를 시선에 맞춰 그린다
    float D=ty==4.||ty==13.?6.:2.6+1.8*r2, ch=fh-.12; vec3 ro=vec3(p.x,p.y,0.), rd=vec3(dot(V,Tn),V.y,max(-dot(V,n0),.05)); float a_=rd.x>0.?(bw-ro.x)/rd.x:-ro.x/min(rd.x,-1e-4), b_=rd.y>0.?(ch-ro.y)/rd.y:-ro.y/min(rd.y,-1e-4), c_=D/rd.z, tm=min(a_,min(b_,c_)); vec3 hp=ro+rd*tm; float k1=fract(r1*7.3), k2=fract(r2*5.7); bool of=ty>3.5;
    vec3 rc=of?vec3(.70,.70,.68):mix(vec3(.78,.73,.64),vec3(.66,.70,.70),k1); float glow=0.;
    if(tm==b_){ if(rd.y>0.){ vec2 lq=of?abs(fract(hp.xz/vec2(1.8,1.5))-.5)*vec2(1.8,1.5):abs(hp.xz-vec2(bw*.5,D*.5)); rc=vec3(.80); glow=of?step(lq.x,.6)*step(lq.y,.14):smoothstep(.34,.28,length(lq)); } else rc=of?vec3(.30,.31,.33):vec3(.44,.31,.19)*(.8+.35*step(.5,fract(hp.x*4.))); }
    else { vec2 w=tm==c_?hp.xy:hp.zy; float un=floor(w.x/1.1+k2*3.), hh=h11(un+seed*3.+cell.x*7.+cell.y*13.); float top_=of?1.15:hh<.45?.78+hh:hh<.62?2.05:0.; if(w.y<top_) rc=mix(vec3(.26,.18,.12),vec3(.62,.60,.56),fract(hh*9.1))*(.75+.25*step(.06,fract(w.y/.45)))*(1.-.35*step(.96,fract(w.x/1.1+k2*3.))); else if(tm==c_&&hh>.7){ vec2 fq=abs(vec2(fract(w.x/1.1+k2*3.)-.5,w.y-1.65)); if(fq.x<.28&&fq.y<.26) rc=max(fq.x-.24,fq.y-.22)>0.?vec3(.16,.13,.10):.25+.5*cos(6.28*(vec3(0.,.33,.67)+hh*5.))*.5; } if(tm!=c_) rc*=.8; rc*=w.y<.08?.6:1.; }
    vec3 lp=vec3(of?hp.x:bw*.5,ch-.25,of?hp.z:D*.5); float ld=length(hp-lp), li=of?1.15:2.6/(1.+ld*ld*.55); vec3 dayv=rc*mix(.30,.07,clamp(hp.z/D,0.,1.))*(.35+.65*smoothstep(ch,0.,hp.y));
    vec3 litc=rc*warm*min(li,1.7)+warm*glow*3.; inn=mix(dayv*1.1,inn,far); float cl=clamp(cm,0.,1.)*step(ty,3.9); float fold=.74+.26*sin(gx*ws.x*34.+sin(g.y*1.3)*.7); vec3 cur_=mix(cc,vec3(.72,.68,.60),k1*.5)*fold; inn=mix(inn,cur_*.42,cl*(1.-far)); gEmi=mix(litc,cur_*warm*1.05,cl); if(ty==4.||ty==7.){ float bl=step(.62,r1)*step(1.-r2*.75,g.y/ws.y); vec3 bc=vec3(.60,.60,.57)*(.72+.28*step(.35,fract(g.y*14.))); inn=mix(inn,bc*.5,bl*(1.-far)); gEmi=mix(gEmi,bc*warm*.55,bl); }
    gEmi=mix(gEmi,warm*.34,far)*lit*uNight*(ty==4.||ty==13.?.62:.9); } else gEmi=warm*lit*uNight*(ty==4.||ty==13.?.42:.55); if(far<.5){ vec2 pn=vec2(cell.x*7.+floor(g.x/ws.x*nm),cell.y); gTl=(vec2(h21(pn+seed),h21(pn.yx+seed*2.+5.))-.5)*.035+vec2(sin(g.y*2.1+r1*9.),sin(g.x*2.6+r2*9.))*.0035; } }
  vec3 c=mix(inn,frC*.8,fm); float rgh=mix(.045+.04*r2,.42,fm); { float bv=mull>.5||shop?smoothstep(0.,fr*.9,min(fe,abs(mx))):1.; frC*=mix(.62,1.12,bv); } float mtl=mix(refl,0.,fm); vec3 gc=mix(inn*2.2,vec3(.62,.70,.76),refl*.55); c=mix(mix(inn,gc,refl),frC*.75,fm); if(rail>.5&&g.y<1.05&&fm<.5&&!endw){ float rb=step(.82,fract(g.x*8.))*(1.-far); c=mix(c,vec3(.62),max(rb,step(1.0,g.y))*.6*(1.-far)); }
  vec3 rev=wall*(sh.y>0.?.42:.62); c=mix(c,rev,rv); rgh=mix(rgh,.9,rv); mtl*=1.-rv; gEmi*=(1.-fm)*(1.-rv)*win;
  gRough=mix(.88,rgh,win); gMetal=mtl*win; gN=1.-win; gTl*=win*(1.-fm)*(1.-rv); vec3 res=mix(wall,c,win);
  if(!shop&&ty<3.&&p.y<R.y&&p.y>R.y-.1&&p.x>R.x-.08&&p.x<R.z+.08&&has>.5&&far<.5) res=vec3(.62,.6,.56); // 창대
  return res; }
`;
export function buildingMat(far) {
  const m = new THREE.MeshStandardMaterial({ fog: true, envMapIntensity: .85 }); m.onBeforeCompile = sh => {
    bind(sh); const V = `flat varying vec4 vD; flat varying vec4 vM; varying vec2 vUV; varying vec3 vCol; flat varying float vLay; varying vec3 vL; varying vec3 vN0;`;
    if (!far) vtx(sh, 'attribute vec2 aUV; attribute vec4 aK,aD,aM;' + V, 'vD=aD; vM=aM; vUV=aUV; vCol=aK.rgb/255.; vLay=aK.a; vL=transformed; vN0=objectNormal;');
    else { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA,iB,iC,iD,iE; uniform sampler2D uLoaded;' + V).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal; float ca=cos(iB.z),sa=sin(iB.z); objectNormal=vec3(normal.x*ca-normal.z*sa,normal.y,normal.x*sa+normal.z*ca);').replace('#include <begin_vertex>', `
      vec3 sp=vec3(position.x*iB.x,position.y*iA.w,position.z*iB.y); vec3 transformed=vec3(sp.x*ca-sp.z*sa,sp.y,sp.x*sa+sp.z*ca)+iA.xyz; if(texture2D(uLoaded,(iC.zw+.5)/vec2(118.,119.)).r>.5) transformed=vec3(0.,-9999.,0.);
      float ty=iB.w; float bw=ty<1.?4.3:ty<2.?4.9:ty==2.?5.2:ty==4.?3.4:ty==3.?5.4:ty==5.?6.:ty==7.?4.:5.; float fh=ty<2.?3.:ty==2.?3.5:ty==3.?2.9:ty==4.?4.:ty==5.?5.5:ty==7.?3.4:3.8; float len=abs(normal.x)>.5?iB.y:iB.x; float nb=max(1.,floor(len/bw+.5)); float nf=max(1.,floor((iA.w-1.)/fh+.5));
      vD=vec4(normal.y>.5?200.:ty,iC.x,iC.y,ty==3.&&len<17.?2.:0.); vM=vec4(len/nb*20.,(iA.w-1.)/nf*20.,nf,nb); float uu=abs(normal.x)>.5?position.z*normal.x+.5:-position.x*normal.z+.5; vUV=vec2(uu*nb,(position.y*iA.w-1.)/((iA.w-1.)/nf)); vCol=normal.y>.5?iD.rgb/255.:iE.rgb/255.; vLay=normal.y>.5?11.:9.; vL=transformed; vN0=objectNormal;`); }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HASHFN).replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + FACADE).replace('#include <map_fragment>', 'diffuseColor.rgb=facade();').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <normal_fragment_maps>', 'float nd=length(vFW); if(gL>-.5&&nd<60.){ vec3 t=TN(gL,gQ), n1=normalize(vN0); vec3 tn_=normalize(vec3(-n1.z,0.,n1.x)+1e-5); vec3 w=abs(n1.y)>.7?vec3(t.x,0.,-t.y):tn_*t.x-vec3(0.,t.y,0.); normal=normalize(normal+(viewMatrix*vec4(tn_*gTl.x+vec3(0.,gTl.y,0.),0.)).xyz); normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz*gN*(gL==9.?.4:gL==17.?.5:.8)*(1.-smoothstep(25.,60.,nd))); }').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gEmi;');
  }; m.customProgramCacheKey = () => 'bld' + far; return m;
}
// ---- 소품(인스턴스, 정점색 + 차체색)
export function propMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1, fog: true, envMapIntensity: .7 }); m.onBeforeCompile = sh => {
    bind(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; varying vec3 vP; varying vec3 vO;').replace('#include <color_vertex>', `vColor=vec3(1.); vColor*=color; #ifdef USE_INSTANCING_COLOR\n vColor=mix(vColor,vColor*instanceColor,aP.x);\n #endif\n vP=aP; vO=position;`.replace('; #ifdef', ';\n#ifdef'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vO; float gBk=0.;' + HASHFN).replace('#include <color_fragment>', `#include <color_fragment>
 gBk=step(vP.y+vP.z+vP.x,.01)*step(vColor.b*1.7,vColor.r)*step(vColor.r,.32)*step(vColor.g,vColor.r)*step(vColor.b*1.02,vColor.g); if(gBk>.5){ vec2 bq=vec2(vO.x*.8+vO.z*.8,vO.y*.45); vec3 bt=T3(22.,bq*1.1); float bl=bt.g*3.6; diffuseColor.rgb=mix(vColor,vec3(.20,.165,.13),.6)*(.35+1.0*bl)*(.85+.3*TH(9.,vO.xy*.4)); }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.65,.08,vP.y);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vP.y*.45;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor*vP.z*(.25+uNight*3.);');
  }; return m;
}
export function carMat(tex, mask) { // mask: r 도장면(차색), g 유리
  const m = new THREE.MeshPhysicalMaterial({ map: tex, fog: true, envMapIntensity: 1, clearcoat: 1, clearcoatRoughness: .1 }); m.onBeforeCompile = sh => { bind(sh); sh.uniforms.uMask = { value: mask }; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMask;').replace('#include <map_fragment>', 'vec4 ct=texture2D(map,vMapUv); vec2 mk=vMapUv.y<.5?texture2D(uMask,vec2(vMapUv.x,vMapUv.y*2.)).rg:vec2(0.); float mt=smoothstep(.3,.7,mk.r+mk.g), cp=mt*smoothstep(-.12,.12,mk.r-mk.g), cg=mt-cp, cl=vMapUv.y<.5?texture2D(uMask,vec2(vMapUv.x,vMapUv.y*2.)).b:0.; ct.rgb=mix(ct.rgb,min(ct.rgb,vec3(.012)),cg); diffuseColor.rgb=ct.rgb; vec3 lampC=ct.rgb;').replace('#include <color_fragment>', '\n#ifdef USE_COLOR\n diffuseColor.rgb*=mix(vec3(1.),vColor*1.12,cp);\n#endif\n').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.6,.05,cg),.42,cp);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cp*.12+cg*.35;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat=max(cp*.9,cl);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=lampC*(1.-cp)*(1.-cg)*step(.35,lampC.r)*smoothstep(.25,.5,lampC.r)*uNight*.8;'); }; m.customProgramCacheKey = () => 'car'; return m; }
export function signMat(tex, road) { const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .55, fog: true, envMapIntensity: .4, transparent: false, alphaTest: .35, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: PO, polygonOffsetUnits: 2 * PO }); m.defines = { ...m.defines, DECAL: 1 }; m.onBeforeCompile = sh => { bind(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*' + (road ? '(.04+uNight*.32)' : '(.06+uNight*.9)') + ';'); }; m.customProgramCacheKey = () => road ? 'signR' : 'sign'; return m; }
// ---- 나무
export function leafMat(tex) {
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide, fog: true, vertexColors: true }); m.onBeforeCompile = sh => {
    bind(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vBp; varying vec3 vBn;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vBp=position; vBn=normal;\n#ifdef USE_INSTANCING\n vec3 ip=instanceMatrix[3].xyz; float sw=smoothstep(1.5,9.,transformed.y); transformed.x+=sin(uTime*1.3+ip.x*.3+transformed.y*.6)*.10*sw; transformed.z+=cos(uTime*1.1+ip.z*.3+transformed.x)*.08*sw;\n#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp; varying vec3 vBn;' + HASHFN).replace('#include <color_fragment>', `#include <color_fragment>
 if(abs(vMapUv.x-.12325)<.0006&&abs(vMapUv.y-.92)<.022){ vec3 bn=abs(normalize(vBn)); float bu=bn.x>bn.z?vBp.z:vBp.x; vec2 bq=vec2(bu*1.3,vBp.y*.42); float b0=T3(22.,bq).g*4.2, b1=TH(22.,bq*2.3); diffuseColor.rgb=vec3(.215,.178,.142)*(.25+.85*b0)*(.7+.6*b1)*mix(vec3(1.),vec3(.86,1.,.80),TH(9.,bq*.31)*.6); diffuseColor.a=1.; }`).replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse*=1.25; reflectedLight.indirectDiffuse*=1.9; reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*.16*(1.-uNight); reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*pow(max(dot(normalize(vFW),uSun),0.),4.)*.55*(1.-uNight);');
  }; return m;
}
export function billMat(tex) {
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .33, side: THREE.DoubleSide, fog: true }); m.onBeforeCompile = sh => {
    bind(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iT; attribute float iK; uniform float uTreeR; uniform vec3 uCam; varying float vTn;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(position.x*1.2,.75+position.y*.4,position.z*1.2));').replace('#include <uv_vertex>', 'vMapUv=vec2((iK+uv.x)*.25,1.-uv.y*.5); vTn=fract(iT.x*.37+iT.z*.73);').replace('#include <begin_vertex>', `
      float a=iT.x*3.1+iT.z; float ca=cos(a),sa=sin(a); float H=iT.w*(iK>2.5?6.5:iK>.5&&iK<1.5?11.5:10.); vec3 p=position*H; p=vec3(p.x*ca-p.z*sa,p.y,p.x*sa+p.z*ca); vec3 transformed=p+iT.xyz; vec3 wp=(modelMatrix*vec4(iT.xyz,1.)).xyz; if(distance(wp,uCam)<uTreeR) transformed=vec3(0.,-9999.,0.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTn;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=1.25*mix(vec3(.78,.86,.74),vec3(1.12,1.04,.86),vTn); float md=length(vFW); diffuseColor.a*=1.+smoothstep(100.,900.,md)*1.6;');
  }; return m;
}
export const plain = (m, key) => { m.fog = true; m.onBeforeCompile = sh => bind(sh); m.customProgramCacheKey = () => 'pl' + (key || m.type); return m; };
export const wireMat = () => { const m = new THREE.LineBasicMaterial({ color: 0x1c1c1e, fog: true }); m.onBeforeCompile = sh => bind(sh); return m; };
// ---- 바다·강
export function waterMat() {
  return new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 vW,vFW; #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vFW=mv.xyz*mat3(viewMatrix); gl_Position=projectionMatrix*mv;
    #include <logdepthbuf_vertex>
    }`.replace('; #include <common>', ';\n#include <common>'),
    fragmentShader: `varying vec3 vW,vFW;\n#include <common>\n#include <logdepthbuf_pars_fragment>\n${FOGFN}\nuniform highp sampler2DArray uTexH; uniform sampler2D uMap;
    float TH0(vec2 p){ return texture(uTexH,vec3(p,11.)).r; } float wv(vec2 p){ float t=uTime; return texture(uTexH,vec3(p/19.+vec2(t*.021,t*.013),4.)).r*.5+texture(uTexH,vec3(p.yx/7.3+vec2(-t*.034,t*.027),3.)).r*.28+texture(uTexH,vec3(p/67.+vec2(-t*.009,t*.012),11.)).r*1.6; }
    void main(){
      #include <logdepthbuf_fragment>
      float d=length(vFW); vec3 V=vFW/d; vec2 p=vW.xz; float e=.35+d*.004; float h0=wv(p),hx=wv(p+vec2(e,0.)),hz=wv(p+vec2(0.,e)); float amp=.5/(1.+d*.011); float gust=TH0(p/900.); amp*=.5+gust; float sw=1./(1.+d*.02)*(sin(p.x*.09+p.y*.05+uTime*.8)*.02+sin(p.y*.13-p.x*.04+uTime*1.1)*.015); vec3 n=normalize(vec3(-(hx-h0)/e*amp+sw,1.,-(hz-h0)/e*amp+sw*.7));
      vec2 mu=(p-vec2(${X0}.,${Z0}.))/vec2(${WX}.,${WZ}.); float sh=0.; if(all(greaterThan(mu,vec2(0.)))&&all(lessThan(mu,vec2(1.)))) sh=smoothstep(.47,1.,textureLod(uMap,mu,2.5).a);
      vec3 deep=vec3(.012,.055,.085),shal=vec3(.035,.17,.18); vec3 body=mix(deep,shal,sh*.85)*(1.-uNight*.93); body*=.75+.5*clamp(uSun.y,0.,1.);
      float f=.02+.98*pow(1.-max(dot(-V,n),0.),5.); vec3 r=reflect(V,n); r.y=sqrt(r.y*r.y+.010); vec3 sky=min(skyTex(normalize(r)),vec3(2.2)); vec3 hv=normalize(uSun-V); float gl=pow(max(dot(n,hv),0.),mix(420.,120.,clamp(d/4000.,0.,1.)))*mix(9.,3.,clamp(d/3000.,0.,1.)); 
      vec3 c=mix(body,sky,clamp(f,0.,.92))+uSunC*gl*(1.-uNight*.9); float foam=smoothstep(.62,.98,sh+.18*(h0-1.15)+.05*sin(uTime*.6+p.x*.05))*smoothstep(.95,1.35,h0); c=mix(c,vec3(.8)*(1.-uNight*.9),foam*.35);
      gl_FragColor=vec4(aerial(c,vFW),1.);
    }` });
}
// ---- 하늘
export function skyMat() {
  return new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.); gl_Position=p; }',
    fragmentShader: `varying vec3 vD;\n${FOGFN}\nfloat hq(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+vec2(1,1)),f.x),f.y);} float cl(vec2 p){ float s=0.,a=.5; mat2 m=mat2(1.62,1.18,-1.18,1.62); p+=vec2(vn(p*.7+9.),vn(p*.7+31.))*.8; for(int i=0;i<6;i++){ s+=a*vn(p); p=m*p+7.3; a*=.5; } return s; } float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    void main(){ vec3 d=normalize(vD); vec3 c=skyTex(d); float s=max(dot(d,uSun),0.); c+=uSunC*(smoothstep(.99985,.99995,s)*30.+pow(s,900.)*1.2)*(1.-uNight);
      if(uNight>.3&&d.y>0.){ vec3 q=floor(d*220.); float st=hs(q); c+=vec3(.9,.95,1.)*step(.9985,st)*fract(st*7919.)*uNight*.7*smoothstep(0.,.3,d.y); vec3 md=normalize(vec3(-.4,.55,-.5)); float mm=dot(d,md); c+=vec3(1.,.96,.86)*smoothstep(.99985,.9999,mm)*1.6*uNight+vec3(.3,.35,.45)*pow(max(mm,0.),300.)*uNight*.4; }
      gl_FragColor=vec4(c,1.); }` });
}
export function ringMat() { return new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthTest: false, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD;\n${FOGFN}
    float q1(float p){ return fract(sin(p*91.7)*4373.3); } void main(){ float az=atan(vD.x,vD.z)/6.28318+.5, el=vD.y/length(vD.xz); vec4 o=vec4(0.); for(int L=0;L<3;L++){ float n=L==0?46.:L==1?34.:22., f=float(L), c=floor(az*n+f*.37), u=fract(az*n+f*.37), h=(L==0?.07:L==1?.05:.03)+q1(c+f*37.)*(L==0?.34:L==1?.20:.11); if(el<h&&u>.03+.12*q1(c+3.)&&u<.97){ float k=q1(c*3.1+f); vec3 a=mix(vec3(.50,.47,.42),mix(vec3(.30,.36,.42),vec3(.42,.24,.18),step(.8,k)),step(.45,k)); float sd=max(dot(normalize(vec3(-vD.x,0.,-vD.z)),normalize(vec3(uSun.x,.0,uSun.z)+1e-4)),0.); vec2 w=vec2(u*(6.+4.*k),el*(64.-f*12.)); float win=step(.25,fract(w.x))*step(.35,fract(w.y)); vec3 day=a*(.30+.95*sd)*mix(1.,.45,win); float lt=step(.55,fract(sin(dot(floor(w)+c*7.,vec2(12.9,78.2)))*4375.)); vec3 nt=a*.05+vec3(1.,.78,.5)*win*lt*.8; o=vec4(mix(day*(.25+.75*clamp(uSun.y*2.5,0.,1.)),nt,uNight),1.); } } if(o.a<.5) discard; gl_FragColor=vec4(mix(o.rgb,skyBase(normalize(vD)),.12*(1.-uNight)),1.); }` }); }
// 밤 불빛의 번짐 (가로등, 전조등, 후미등)
export function haloMat() { return new THREE.ShaderMaterial({ uniforms: { ...U, uH: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aH; varying vec3 vH; uniform float uH; #include <common>
    #include <logdepthbuf_pars_vertex>
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); mv.xyz*=1.-.25/max(-mv.z,.6); vH=aH.rgb; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aH.w*uH*projectionMatrix[1][1]*.5/max(-mv.z,.3),0.,360.);
    #include <logdepthbuf_vertex>
    }`.replace('; #include <common>', ';\n#include <common>'), fragmentShader: `varying vec3 vH; #include <common>
    #include <logdepthbuf_pars_fragment>
    void main(){
    #include <logdepthbuf_fragment>
    vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; float a=pow(1.-r,3.)*.55+exp(-r*r*90.)*2.2; gl_FragColor=vec4(vH*a,1.); }`.replace('; #include <common>', ';\n#include <common>') }); }
export { FOGFN };
