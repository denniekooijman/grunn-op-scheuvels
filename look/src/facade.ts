import * as THREE from 'three';
import type { Quality } from './quality';
import { NOISE_GLSL, WARM, shared } from './shared';
import { LAYOUT_GLSL, glslColor as C } from './facade-traits';
import { photoUniforms } from './photo';
export * from './facade-traits';
export * from './facade-geometry';

const VERT_PARS = /* glsl */ `
attribute float aSeed, aTop, aLen;
varying vec2 vWUv; varying vec3 vWPos, vWNor; flat varying vec3 vWInfo;`;
const VERT = /* glsl */ `
{ vec4 wp=vec4(transformed,1.); vec3 wn=objectNormal;
#ifdef USE_INSTANCING
  wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
#endif
  vWPos=(modelMatrix*wp).xyz; vWNor=mat3(modelMatrix)*wn; vWUv=uv; vWInfo=vec3(aSeed,aTop,aLen); }`;

/** Kamers en etalages achter glas, en de weerkaatsing erin; ook de herkenningspunten gebruiken dit (windows.ts). Heeft uWarm, uSkyTop, uSkyHorizon en NOISE_GLSL nodig. */
export const ROOM_GLSL = /* glsl */ `
vec3 warmOf(float h){ // van gloeilamp tot wat koeler wit
  return h<.62?uWarm:h<.8?mix(uWarm,vec3(1.,.34,.12),.35):h<.94?mix(uWarm,vec3(1.,.86,.68),.7):vec3(.72,.82,1.); }

// Gloed van een kamer zonder diepte: voor 'low' en voor ver weg.
vec3 flatRoom(vec2 q,vec2 h,vec4 r){
  vec2 u=q/h; float g=1.15-.35*u.y*u.y+.25*u.y-.25*abs(u.x-(r.x-.5));
  float cu=smoothstep(.45,.75,abs(u.x)+.25*(r.y-.5))*step(.35,r.z); g*=1.-.42*cu;
  return warmOf(r.w)*vec3(1.,.86,.75)*g*(.5+.5*r.y); }

#ifdef W_INTERIOR
float blob(vec2 p,vec2 c,vec2 r,float s){ return 1.-smoothstep(1.-s,1.+s,length((p-c)/r)); }
// Kamer achter het glas: straal o + t*d, z naar binnen. r = vaste toevalsgetallen van dit raam.
vec3 room(vec2 q,vec2 h,vec3 d,vec4 r,float S,vec2 f,bool shop){
  float D=shop?4.2:2.6+2.*r.z, W=shop?h.x+.5:h.x+.55+.5*r.x, F=-h.y-(shop?.45:.8), T=h.y+.38;
  d.z=max(d.z,.08); vec3 o=vec3(q,0.);
  float tx=(d.x>0.?W-q.x:W+q.x)/max(abs(d.x),1e-3), ty=(d.y>0.?T-q.y:q.y-F)/max(abs(d.y),1e-3), tz=D/d.z;
  float t=min(tz,min(tx,ty)); vec3 P=o+d*t; vec3 warm=warmOf(r.w);
  vec3 lp=vec3((r.x-.5)*h.x,T-(shop?.25:.75),shop?1.2:1.5);
  vec3 pal=r.y<.3?vec3(.86,.74,.55):r.y<.5?vec3(.42,.52,.42):r.y<.7?vec3(.75,.42,.3):r.y<.85?vec3(.45,.5,.6):vec3(.92,.86,.76);
  vec3 c; float s=f.y*3.+.012;
  if(shop&&t!=ty){ // schappen langs achter- en zijwanden: per plank dozen, boeken, flessen of brood in een beperkt palet, met licht onder elke plank
      float along=t==tz?P.x:P.z+7.; vec2 g=vec2((along+S*3.)/.13,(P.y-F)/.40); vec2 i=floor(g),k=fract(g); float hh=hash21(i+S*77.),kind=hash21(vec2(i.y+floor(along/1.1),S*41.)); float wd=kind<.5?.46:.3;
      vec3 goods=kind<.35?mix(vec3(.70,.42,.16),vec3(.86,.66,.36),hash21(i+3.3)):mix(mix(vec3(.62,.17,.10),vec3(.86,.74,.50),hash21(i+3.3)),mix(vec3(.12,.30,.24),vec3(.16,.24,.42),hash21(i+5.1)),step(.58,hash21(i+8.1)));
      float it=step(abs(k.x-.5),wd*(kind<.5?1.:1.-.55*smoothstep(.4,.6,k.y)))*step(.09,k.y)*step(k.y,.4+.38*hh)*step(.12,hh); float plank=step(k.y,.09),stijl=1.-smoothstep(.03,.045,abs(fract(along/1.1+S)-.5)*1.1);
      vec3 kast=r.z<.38?vec3(.40,.25,.14):r.z<.66?vec3(.66,.62,.55):r.z<.84?vec3(.15,.27,.22):vec3(.17,.22,.31); vec3 sh=kast*(.35+1.1*k.y*k.y); sh=mix(sh,goods*(.6+.6*k.y),it); sh=mix(sh,kast*1.4,max(plank,stijl)); float det=1.-smoothstep(.03,.09,f.x); c=mix(pal*.8,mix(kast*1.15,sh,det),step(P.y,F+2.45)); if(t==tx) c*=.85; }
  else if(t==tz||t==tx){ bool zij=t==tx; float wa=zij?P.z-D*.5:P.x, wy=P.y-F; c=pal;
    // Behang met een zachte streep, lambrisering en een plint: ook van opzij is het een kamer, geen lichtbak.
    c*=1.-.10*step(.5,fract(wa/.22))*(1.-smoothstep(.03,.1,f.x)); float lb=step(r.z,.6); c=mix(c,mix(pal*.45,vec3(.62,.56,.46),step(.5,r.x)),lb*step(wy,.95)); c*=1.-.45*lb*(1.-smoothstep(.02,.02+f.y,abs(wy-.95))); c*=1.-.4*step(wy,.12);
    if(zij){ // deurpost en een lijst op de zijwand
      vec2 a=vec2(wa-(r.y-.5)*D*.5,wy-1.75); float pic=step(abs(a.x),.34)*step(abs(a.y),.27),in2=step(abs(a.x),.29)*step(abs(a.y),.22); c=mix(c,vec3(.10,.06,.04),pic); c=mix(c,mix(vec3(.24,.32,.34),vec3(.68,.5,.3),vnoise(vec2(wa,wy)*6.+r.x*40.)),in2);
      float dx=abs(P.z-D+.55); c=mix(c,vec3(.55,.45,.34)*(1.-.5*step(dx,.40)),step(dx,.47)*step(wy,2.1)); }
    else
    if(r.x<.4){ // boekenkast
      vec2 g=vec2((P.x+W*.5)/.055,(P.y-F)/.36); float in_=step(abs(P.x+W*.35),.7)*step(P.y,F+2.1); vec2 i=floor(g);
      vec3 bk=mix(vec3(.55,.2,.13),vec3(.25,.35,.35),hash21(i))*(.45+.8*hash21(i+9.)); bk=mix(vec3(.2,.11,.06),bk,step(.12,fract(g.y))*step(fract(g.y),.72+.2*hash21(i+4.)));
      c=mix(c,mix(vec3(.3,.2,.14),bk,1.-smoothstep(.02,.05,f.x)),in_); }
    else { // schilderij
      vec2 a=abs(P.xy-vec2((r.z-.5)*W,.25)); float pic=step(a.x,.42)*step(a.y,.3),in2=step(a.x,.37)*step(a.y,.25);
      c=mix(c,vec3(.12,.08,.05),pic); c=mix(c,mix(vec3(.2,.3,.36),vec3(.7,.55,.35),vnoise(P.xy*5.+r.y*50.)),in2);
    } }
  else c=d.y>0.?vec3(.85,.8,.72):vec3(.34,.2,.11);
  float dl=distance(P,lp); c*=.20+1.9/(.75+dl*dl); { vec2 hk=t==tz?vec2(W-abs(P.x),min(P.y-F,T-P.y)):vec2(min(P.z,D-P.z),min(P.y-F,T-P.y)); c*=.62+.38*smoothstep(0.,.55,min(hk.x,hk.y)); }
  vec2 k=d.xy/d.z;
  if(!shop){ // hanglamp met kap
    vec2 l=q+k*lp.z-lp.xy; float shade=blob(l,vec2(0.),vec2(.24,.15),.12)*step(-.09,l.y);
    c=mix(c,vec3(.05),step(abs(l.x),.008+f.x*.5)*step(0.,l.y)*.8); c=mix(c,vec3(2.3,1.9,1.35)*(1.+.8*smoothstep(.06,-.09,l.y)),shade);
    c+=.35*exp(-dot(l,l)*7.);
    if(r.z>.8){ // iemand in de kamer
      vec2 m=q+k*1.05-vec2((r.x-.5)*.6,F+1.42); float sw=.075+.14*smoothstep(.0,-.13,m.y)-.05*smoothstep(-.3,-.75,m.y); float who=max(blob(m,vec2(.012,.14),vec2(.088,.125),.12),max(blob(m,vec2(0.,.19),vec2(.105,.1),.12),smoothstep(.012,-.012,abs(m.x+.02*sin(m.y*3.))-sw)*step(m.y,.04)));
      c=mix(c,vec3(.10,.045,.03)*(1.+.9*smoothstep(.05,.2,abs(m.x))),who*.94); }
  } else { for(int i=0;i<3;i++){ vec2 l=q+k*1.2-vec2((float(i)-1.)*h.x*.6,T-.35); c+=vec3(1.6,1.35,1.)*exp(-dot(l,l)*60.); } 
    // etalage: tafeltje met spullen vlak achter het glas
    vec2 m=q+k*.4; float tb=-h.y+.2; c=mix(c,vec3(.55,.4,.26)*(.75+.25*step(tb-.03,m.y)),step(m.y,tb));
    vec2 m2=q+k*.55; float cw=.27,i=floor(m2.x/cw); vec4 z=vec4(hash22(vec2(i,S*99.)),hash22(vec2(S*57.,i))); vec2 e=vec2((fract(m2.x/cw)-.5)*cw-(z.w-.5)*.06,m2.y-tb); float hh=.12+.3*z.y,w;
    if(z.x<.35) w=.09; else if(z.x<.65){ float v=e.y/hh; w=.035+.055*sin(clamp(v*1.25,0.,1.)*3.1416); } else if(z.x<.85){ hh*=.5; float ey=e.y/hh; w=.1*sqrt(max(0.,1.-ey*ey)); } else w=0.;
    float it=smoothstep(s*.5,-s*.5,abs(e.x)-w)*step(e.y,hh)*step(0.,e.y); vec3 ic=mix(mix(vec3(.55,.16,.09),vec3(.85,.76,.58),step(.4,z.z)),vec3(.16,.27,.23),step(.78,z.z));
    c=mix(c,ic*(1.05-.55*abs(e.x+.03)/.1),it);
    // Dennenslinger met lampjes boven in de helft van de etalages; de rest heeft een snoer losse lampjes.
    vec2 m3=q+k*.12; float dr=h.y-.13-.10*abs(sin(m3.x*2.6+S*9.)); float slinger=r.x<.55?1.:0.; float dik=(.055+.035*vnoise(m3*46.))*slinger; c=mix(c,vec3(.035,.09,.045)*(.6+1.2*vnoise(m3*80.)),smoothstep(dik+s*.5,dik-s*.5,abs(m3.y-dr))*slinger);
    float bx=m3.x/.15; vec2 lb=vec2((fract(bx)-.5)*.15,m3.y-dr+.02*sin(floor(bx)*2.4)); c+=vec3(3.2,2.1,1.)*(exp(-dot(lb,lb)*3800.)+.10*exp(-dot(lb,lb)*260.)); }
  if(!shop&&r.w>.46&&r.w<.68){ // plant op de vensterbank
    vec2 m=q+k*.14-vec2((r.y-.5)*h.x,-h.y+.1); float a=atan(m.x,m.y-.16),len=length(m-vec2(0.,.16));
    float leaf=step(len,(.16+.2*r.x)*(.55+.45*abs(sin(a*(2.6+3.4*r.z)+r.y*20.)))*smoothstep(2.7,1.4,abs(a)));
    c=mix(c,vec3(.05,.1,.045)*(1.+m.y*2.),leaf); c=mix(c,vec3(.33,.13,.07),step(abs(m.x),.085-.02*(.1-m.y))*step(m.y,.13)); }
  c*=shop?mix(warm,vec3(1.,.72,.44),.35)*vec3(.96,.86,.76):warm*vec3(.92,.76,.62);
  if(!shop){ vec2 m=q+clamp(k,-1.6,1.6)*.07; float cw=r.y>.3?h.x*(.18+.4*r.x):-1.; float edge=h.x-abs(m.x)-.07;
    float fold=sin(m.x*62.+sin(m.y*2.+r.z*9.)*1.2)*.5+.5; float open_=cw*(1.+.35*smoothstep(-h.y,h.y,m.y));
    vec3 cc=mix(vec3(1.,.8,.55),r.z<.5?vec3(.95,.5,.3):vec3(.8,.75,.6),.7)*warm*vec3(1.,.88,.8)*(.36+.3*fold)*(1.+.25*m.y);
    c=mix(c,cc,smoothstep(s,-s,edge-open_)*.94);
    if(r.x>.78) c=mix(c,warm*(.75+.14*fold),(1.-smoothstep(-.02,.02,m.y+h.y*.1))*.72); // vitrage
  }
  return c; }
#endif

// Weerkaatsing van lucht en overkant in koud glas.
vec3 skyGlass(vec3 rt,vec3 T,vec3 N,vec2 wob,float ro){
  vec3 n=normalize(vec3(wob,1.)); vec3 v=vec3(rt.xy,-rt.z); vec3 r=reflect(v,n); vec3 w=T*r.x+vec3(0.,1.,0.)*r.y+N*r.z;
  vec3 sky=mix(uSkyHorizon,uSkyTop,smoothstep(.0,.55,w.y)); float az=atan(w.x,w.z)*9.;
  float roofs=.2+.09*hash21(vec2(floor(az),4.))+.05*abs(fract(az)-.5); sky=mix(uSkyHorizon*.16+uSkyTop*.1,sky,smoothstep(roofs-.05-ro,roofs+.05+ro,w.y));
  float fr=.07+.93*pow(1.-clamp(-dot(v,n),0.,1.),5.); return sky*(fr*1.5+.24); }

`;

const FRAG_PARS = /* glsl */ `
varying vec2 vWUv; varying vec3 vWPos, vWNor; flat varying vec3 vWInfo;
uniform float uLamps,uSnow,uNight; uniform vec3 uSkyTop,uSkyHorizon,uWarm,uWarmLamp; uniform vec3 uSunDir;
${NOISE_GLSL}
${LAYOUT_GLSL}
// Resultaat van een laag: kleur, normaal in gevelruimte (langs, omhoog, naar buiten), ruwheid, gloed.
struct Px{ vec3 c; vec3 n; float r; vec3 e; };
Px px(vec3 c,float r){ return Px(c,vec3(0.,0.,1.),r,vec3(0.)); }
void over(inout Px a,Px b,float m){ a.c=mix(a.c,b.c,m); a.n=mix(a.n,b.n,m); a.r=mix(a.r,b.r,m); a.e=mix(a.e,b.e,m); }
// Exact gefilterde balk en puls: worden in de verte vanzelf hun gemiddelde.
float cov(float x,float h,float f){ return clamp((min(x+.5*f,h)-max(x-.5*f,-h))/f,0.,1.); }
float box(vec2 p,vec2 h,vec2 f){ return cov(p.x,h.x,f.x)*cov(p.y,h.y,f.y); }
float span(float x,float a,float b,float f){ return cov(x-.5*(a+b),.5*(b-a),f); }
float pulse(float x,float w,float f){ float a=x-.5*f,b=x+.5*f; return clamp((floor(b)*w+min(fract(b),w)-floor(a)*w-min(fract(a),w))/f,0.,1.); }

// Ruis die op 'low' mag vervallen.
#ifdef W_PARALLAX
#define SOFT(p) vnoise(p)
#else
#define SOFT(p) .5
#endif
uniform float uPhotoOn;
uniform sampler2D uBrickCol,uBrickNor,uPlasterCol,uPlasterNor,uWoodCol,uWoodNor;
const float BRICK_M=1.0; // zoveel meter beslaat één foto
const float PLASTER_M=2.0; const float WOOD_M=1.6;
const vec3 CREAM=${C('#d2c9b4')}; const vec3 STONE=${C('#8d8a84')}; const vec3 SNOW=vec3(.60,.635,.70);

Px brickwork(vec2 uv,vec2 f,vec3 base,float S){
  base=mix(vec3(dot(base,vec3(.3,.6,.1))),base,.84)*.95; const vec2 sz=vec2(.22,.0625);
  vec2 b=uv/sz,fb=f/sz; float row=floor(b.y); b.x+=.5*mod(row,2.);
  float near=1.-smoothstep(.3,1.3,max(fb.x*1.6,fb.y));
  vec2 id=vec2(floor(b.x),row)+floor(S*811.); float h=hash21(id),h2=hash21(id.yx+31.7);
  float mort=1.-(1.-pulse(b.x,.05,fb.x))*(1.-pulse(b.y,.18,fb.y));
  vec3 c=base*(1.+(h-.5)*.62*near); c=mix(c,base*vec3(.52,.47,.56),step(.88,h2)*.75*near); c=mix(c,base*vec3(1.35,1.2,.95),step(h2,.09)*.6*near);
  // Vlekken op metermaat blijven ook verder weg zichtbaar.
  float blot=vnoise(uv*.55+S*47.)*.6+SOFT(uv*vec2(2.3,1.1)+S*13.)*.4; c*=.78+.44*blot;
  Px p=px(c,.92);
  vec3 mc=mix(base*.75,vec3(.23,.215,.2),.62)*(.8+.4*blot); p.c=mix(c,mc,mort*.8);
#ifdef W_RICH
  if(near>.01){ vec2 e=(fract(b)-vec2(.525,.59))/vec2(.475,.41); vec2 a=abs(e);
    p.n=vec3(sign(e.x)*smoothstep(.93,1.,a.x)*.55+(h-.5)*.1,sign(e.y)*smoothstep(.7,1.,a.y)*.55+(h2-.5)*.12,1.); p.n.xy*=near*(1.-mort);
    p.c*=.9+.2*mix(.5,vnoise(uv*vec2(90.,130.)),near); }
#endif
  float ph=uPhotoOn;
  if(ph>0.){ // foto van metselwerk: alleen de afwijking van het gemiddelde, zodat elk pand zijn eigen kleur houdt
    vec2 q=uv/BRICK_M+S*7.3, gx=dFdx(uv)/BRICK_M, gy=dFdy(uv)/BRICK_M;
    vec3 rel=textureGrad(uBrickCol,q,gx,gy).rgb/max(textureLod(uBrickCol,q,16.).rgb,vec3(.02));
    over(p,Px(base*clamp(rel,.25,2.5)*(.82+.36*blot),vec3((textureGrad(uBrickNor,q,gx,gy).xy*2.-1.)*1.1,1.),.92,vec3(0.)),ph); }
  return p;
}
Px plasterwork(vec2 uv,vec2 f,vec2 dux,vec2 duy,vec3 base,float S,float H){
  float near=1.-smoothstep(.02,.12,f.y);
  float st=vnoise(vec2(uv.x*3.1+S*70.,uv.y*.35)),bl=vnoise(uv*.7+S*31.);
  vec3 c=base*(.84+.2*bl); c*=1.-.22*smoothstep(.5,.95,st)*smoothstep(0.,H,uv.y);
  Px p=px(c,.88);
#ifdef W_RICH
  p.c*=1.+(vnoise(uv*38.)-.5)*.09*near; p.n.xy=(hash22(floor(uv*140.))-.5)*.05*near;
#endif
  float ph=uPhotoOn;
  if(ph>0.){ // foto van pleisterwerk: alleen de afwijking van het gemiddelde, zodat tint, vlekken en strepen blijven
    vec2 q=uv/PLASTER_M+S*5.1, gx=dux/PLASTER_M, gy=duy/PLASTER_M;
    vec3 rel=textureGrad(uPlasterCol,q,gx,gy).rgb/max(textureLod(uPlasterCol,q,16.).rgb,vec3(.02));
    vec2 pn=(textureGrad(uPlasterNor,q,gx,gy).xy*2.-1.)*.65;
    p.c=mix(p.c,p.c*clamp(rel,.55,1.55),ph*.65);
    p.n=normalize(vec3(mix(p.n.xy,p.n.xy+pn,ph),max(p.n.z,.15)));
  }
  return p;
}
void woodDetail(vec2 q, vec2 dux, vec2 duy, inout Px d, float amt){
  if(uPhotoOn<=0.||amt<=0.) return;
  vec2 gx=dux/WOOD_M, gy=duy/WOOD_M;
  vec3 rel=textureGrad(uWoodCol,q,gx,gy).rgb/max(textureLod(uWoodCol,q,16.).rgb,vec3(.02));
  vec2 wn=(textureGrad(uWoodNor,q,gx,gy).xy*2.-1.)*.55;
  d.c=mix(d.c,d.c*clamp(rel,.45,1.65),uPhotoOn*amt);
  d.n=normalize(vec3(mix(d.n.xy,d.n.xy+wn,uPhotoOn*amt),max(d.n.z,.15)));
}

${ROOM_GLSL}vec3 e0(float lit){ return uWarm*.18*lit; }
// Raam, deur of etalage in een neg. p vanaf het midden, h = halve maat, type: 0 kleine ruiten, 1 zesruits, 2 T-raam, 3 modern, 4 deur, 5 etalage, 6 luik
Px opening(vec2 p,vec2 h,vec2 f,vec2 dux,vec2 duy,vec3 rt,vec3 T,vec3 N,vec3 sunT,float R,int type,float lit,vec4 r,float S,vec3 wallC,vec3 sashC){
  vec2 q=p,k=rt.xy/max(rt.z,.12); float rev=0.,ao=1.; Px side=px(wallC*.95,.9);
#ifdef W_PARALLAX
  R*=1.-smoothstep(.03,.09,max(f.x,f.y));
  q=p+k*R; vec2 ov=(abs(q)-h)/f; rev=clamp(max(ov.x,ov.y)+.5,0.,1.);
  if(rev>0.){ vec2 t=(h-sign(k)*p)/max(abs(k),vec2(1e-4)); float d=clamp(min(t.x,t.y)/max(R,1e-3),0.,1.);
    if(t.x<t.y) side.n=vec3(-sign(k.x),0.,.8); else { side.n=vec3(0.,-sign(k.y),.3); if(k.y<0.) side.c=mix(STONE,SNOW,uSnow*(type==4?.3:.85)); else side.c*=.6; }
    side.c*=1.-.45*d; q=clamp(q,-h,h); }
  if(sunT.z>.05){ vec2 x=q+sunT.xy/sunT.z*R; ao=mix(.5,1.,box(x,h,f+.02)); } 
#endif
  ao*=mix(.5,1.,smoothstep(0.,.24,h.y-q.y))*mix(.72,1.,smoothstep(0.,.13,h.x-abs(q.x)));
  float fw=type==3?.05:type==5||type==7?.06:.075; vec2 hi=h-fw; 
  float inn=box(q,hi,f); vec3 fc=type==3&&S>.5?vec3(.05,.055,.06):CREAM*.92;
  Px o=px(fc,.55); 
  // Kozijn: afgeronde binnenkant en een donkere naad tegen het raamhout.
  vec2 a=abs(q)-hi; o.c*=1.-.45*smoothstep(.014+f.x,0.,abs(max(a.x,a.y)))*(1.-smoothstep(.01,.03,f.x));
  o.n.xy=-sign(q)*smoothstep(.02,0.,abs(a))*step(vec2(0.),a)*.5;
  float glass=1.; vec2 g=q; vec2 gh=hi; float bars=0.; vec2 pane=vec2(0.);
  if(type==4){ // paneeldeur met bovenlicht
    float yT=hi.y-.42; float tr=cov(q.y-yT,.035,f.y); g=vec2(q.x,q.y-(hi.y-.19)); gh=vec2(hi.x,.19);
    glass=step(yT,q.y)*(1.-tr); bars=max(tr,cov(abs(q.x)-hi.x*.33,.01,f.x)*step(yT,q.y));
    float isD=1.-step(yT,q.y); vec2 u=vec2(abs(q.x)-hi.x*.5,q.y+hi.y); float top=yT+hi.y;
    float y1=u.y<.95?.5:.5*(top+1.05); float hy=u.y<.95?.33:.5*(top-1.05)-.12; vec2 e=abs(vec2(u.x,u.y-y1))-vec2(hi.x*.5-.1,hy);
    float ed=max(e.x,e.y); Px d=px(sashC,.42); float nr=1.-smoothstep(.006,.03,f.x);
    float bev=smoothstep(.03,.0,abs(ed+.02))*nr; vec2 dir=e.x>e.y?vec2(sign(u.x)*sign(q.x),0.):vec2(0.,sign(u.y-y1)); d.n.xy=dir*bev*.75; d.c*=1.-.35*smoothstep(.012,0.,abs(ed))*nr;
    d.c*=.85+.3*SOFT(q*vec2(5.,1.2)+S*30.); d.c=mix(d.c,d.c*.35,cov(q.x,.006,f.x)*step(2.,r.x*3.));
    woodDetail(q/WOOD_M+S*1.9,dux,duy,d,.65);
    float kn=box(q-vec2(hi.x*.72,-hi.y+1.05),vec2(.022,.06),f)+box(q-vec2(0.,-hi.y+.98),vec2(.13,.028),f); d.c=mix(d.c,vec3(.62,.42,.17),min(kn,1.)); d.r=mix(d.r,.25,min(kn,1.));
    d.c=mix(d.c,STONE*.5,1.-smoothstep(.05,.07,u.y)); over(o,d,inn*isD);
  } else if(type==6){ // dicht laadluik van planken
    glass=0.; Px d=px(sashC,.7); float pl=pulse(q.x/.17,.07,f.x/.17); d.c*=(.8+.4*mix(.5,hash21(vec2(floor(q.x/.17),S*50.)),1.-smoothstep(.1,.3,f.x)))*(1.-.6*pl);
    woodDetail(q/WOOD_M+S*4.3,dux,duy,d,.8);
    float hin=cov(abs(q.y)-hi.y*.62,.035,f.y); d.c=mix(d.c,vec3(.03),hin*.8); d.c*=1.-.6*cov(q.x,.012,f.x); over(o,d,inn);
  } else {
    float sb=type==3||type>=5?.022:.042; vec2 hs=hi-sb; float st=1.-box(q,hs,f); vec2 u=q/hs*.5+.5; float b=0.;
    if(type==0||type==1){ float nc=type==0?3.:2., nr=type==0?4.:3.; if(h.y<.75) nr=2.; vec2 n=vec2(nc,nr); vec2 w=2.*hs/n; vec2 z=(fract(u*n+.5)-.5)*w;
      b=max(cov(z.x,.013,f.x),cov(z.y,.013,f.y)); float mid=type==0?0.:hs.y/3.; b=max(b,cov(q.y-mid,.032,f.y)); pane=floor(u*n); }
    else if(type==2){ float y=hs.y*.36; b=max(cov(q.y-y,.036,f.y),cov(q.x,.026,f.x)*step(q.y,y)); pane=vec2(step(0.,q.x)*step(q.y,y),step(y,q.y)); }
    else if(type==7){ b=max(cov(q.x,hs.x,f.x)-cov(q.x,hs.x-.07,f.x),max(span(q.y,-hs.y,-hs.y+.38,f.y),cov(q.y-hs.y*.62,.045,f.y))); b=max(b,box(q-vec2(hs.x-.13,-.15),vec2(.015,.18),f)); }
    else if(type==3){ float x=hs.x*(r.z<2.?.28:0.); b=cov(q.x-x,.035,f.x); pane=vec2(step(x,q.x),0.); }
    bars=max(st,b); }
  if(glass>0.){
    Px gl=px(vec3(.012,.015,.02),.8); vec2 wob=(hash22(pane+r.xy*37.)-.5)*(type==3||type>=5?.012:.05);
#ifdef W_RICH
    wob+=(vec2(vnoise(q*5.+S*9.),vnoise(q*5.+7.+S*9.))-.5)*(type<3?.035:.01);
#endif
    float near=1.-smoothstep(.05,.1,f.y); gl.e=skyGlass(rt,T,N,wob*near,smoothstep(.02,.2,f.y)*.1);
    // Dichte gordijnen of een lichte vensterbank in donkere kamers.
    float cu=smoothstep(.0,.04+f.x,abs(q.x)-gh.x*(.35+.5*r.x))*step(.35,r.y); gl.c=mix(gl.c,vec3(.075,.07,.068)*(.7+.3*sin(q.x*60.)*near),type<4?cu*.8:0.);
    if(lit>.01){ vec3 e=flatRoom(g,gh,r); if(type==5||type==7) e*=mix(vec3(1.),mix(vec3(.55,.42,.36),vec3(1.),pulse(g.y/.42+.3,.45,f.y/.42)),.55*step(-gh.y+.2,g.y)*step(g.y,gh.y*.5));
#ifdef W_INTERIOR
      float kn=1.-smoothstep(.05,.085,max(f.x*.6,f.y)); if(kn>0.) e=mix(e,room(g,gh,rt,r,S,f,type==5||type==7),kn);
#endif
      gl.e=gl.e*(1.-.6*lit)+e*lit; }
    gl.e*=mix(.72,1.,smoothstep(0.,.1,min(gh.y-g.y,gh.x-abs(g.x)))); over(o,gl,inn*glass*(1.-bars)); 
    // Raamhout heeft een eigen kleur en vangt wat kamerlicht.
    if(type!=4){ Px w=px(sashC,.5); w.n.y=.25*near; w.e=e0(lit)*sashC; w.c*=1.-.55*lit; over(o,w,inn*bars); } else over(o,px(fc,.5),inn*bars);
  }
  o.c*=ao; 
#ifdef W_PARALLAX
  over(o,side,rev);
#endif
  return o; }

Px gWall;
void facade(vec3 vcol){
  vec2 uv=vWUv, dux=dFdx(uv), duy=dFdy(uv), f=clamp(fwidth(vWUv)*1.05,vec2(2e-4),vec2(40.)); float S=vWInfo.x,H=vWInfo.y<.5?6.:vWInfo.y,L=max(vWInfo.z,0.);
  vec3 N=normalize(vec3(vWNor.x,0.,vWNor.z)+vec3(1e-5,0.,0.)),T=vec3(N.z,0.,-N.x);
  // Loopt uv.x tegen de kijkrichting in, dan spiegelt alles mee.
  float sg=(dot(dFdx(vWPos),T)*dFdx(uv.x)+dot(dFdy(vWPos),T)*dFdy(uv.x))<0.?-1.:1.; T*=sg;
  vec3 rd=normalize(vWPos-cameraPosition),rt=vec3(dot(rd,T),rd.y,max(-dot(rd,N),.02)); rt=normalize(rt);
  vec3 sunT=vec3(dot(uSunDir,T),uSunDir.y,dot(uSunDir,N));
  Lay a=layoutOf(S,H,L); float r5=TR(71.7),r6=TR(97.3),r2=TR(23.9),r7=TR(113.9),y=uv.y;
  float lum=dot(vcol,vec3(.3,.6,.1)),sat=max(vcol.r,max(vcol.g,vcol.b))-min(vcol.r,min(vcol.g,vcol.b));
  bool none=lum<.004||lum>.92; if(!none&&lum>.42&&sat<.25) a.plaster=true;
  vec3 base=a.plaster?(none||lum<.3?plasterPal(TR(151.7)):vcol):none?brickPal(TR(151.7)):vcol;
  if(a.plaster) base*=min(1.,.52/max(dot(base,vec3(.3,.6,.1)),.01)); // wit blijft onder de bloeigrens in de zon
  if(a.plaster) gWall=plasterwork(uv,f,dux,duy,base,S,H); else gWall=brickwork(uv,f,base,S);
  vec3 trim=a.modern?vec3(.42,.41,.4):CREAM;
  vec3 dcol=doorPal(fract(S*197.3));

  // Natuurstenen speklagen bij een deel van de bakstenen huizen.
  bool lagen=!a.plaster&&!a.modern&&!a.pak&&r7>.72;
  float below=H-a.band; bool ground=y<a.g; float st=ground?0.:1.+floor((y-a.g)/a.sh); st=min(st,a.n);
  float y0=st<.5?0.:a.g+(st-1.)*a.sh, hS=st<.5?a.g:a.sh;
  if((lagen||a.modern)&&y<below+.1&&a.n>.5){ float d=mod(y-a.g+.5*a.sh,a.sh)-.5*a.sh; float m=y>a.g-.5?cov(d+.02,a.modern?.09:.055,f.y):0.; if(!a.modern||r7>.45) over(gWall,px(trim*.8,.8),m*.9); 
    if(m<1.) gWall.c*=1.-.35*span(d,-.16,-.06,f.y)*step(a.g-.5,y); }

  float bay=floor(uv.x/a.bw); if(a.nB>0.) bay=clamp(bay,0.,a.nB-1.);
  float far=max(smoothstep(.3,.8,f.x/a.bw),smoothstep(.35,.9,f.y/2.9));
  float frac=mix(.35,.55,r5); vec2 wid=vec2(bay+S*613.,st*7.+floor(S*97.)+floor(L*3.));
  vec4 r=vec4(hash22(wid),hash22(wid+51.3)); float on=hash21(wid+7.9);
  float lamps=clamp(uLamps,0.,1.),need=frac*min(1.,lamps*1.15); float lit=smoothstep(need+.01,need-.01,on)*(.35+.65*lamps)*step(.02,lamps);

  if(a.shop&&ground&&y<a.g){
    // Winkelpui: donkere omlijsting, ruiten van ongeveer 1,7 m, een deur, een bord en soms een luifel.
    float x0=.22,W=L-.44,nP=max(2.,floor(W/1.7+.5)),pw=W/nP,xi=clamp(floor((uv.x-x0)/pw),0.,nP-1.); float xc=x0+(xi+.5)*pw; float dr=r6<.5?0.:nP-1.;
    Px pui=px(dcol*1.1,.5); float in_=span(uv.x,x0-.1,L-x0+.1,f.x);
    float mould=smoothstep(.02,.0,abs(abs(uv.x-xc)-pw*.5+.05))*(1.-smoothstep(.01,.04,f.x)); pui.c*=1.-.4*mould;
    woodDetail(uv/WOOD_M+S*3.7,dux,duy,pui,.65);
    over(gWall,pui,in_*span(y,0.,3.42,f.y));
    bool isDoor=xi==dr; vec2 h=isDoor?vec2(min(.56,pw*.5-.1),1.22):vec2(pw*.5-.07,1.02); vec2 c=vec2(xc,isDoor?1.34:1.6);
    vec4 q=vec4(hash22(vec2(S*331.,xi)),hash22(vec2(S*131.,2.))); float sl=smoothstep(.05,.3,lamps)*(TR(171.3)<.8?1.:.12)*(.5+.5*lamps);
    vec2 p=uv-c; float m=box(p,h,f); if(m>0.) over(gWall,opening(p,h,f,dux,duy,rt,T,N,sunT,isDoor?.3:.1,isDoor?7:5,sl*(isDoor?.8:1.1),vec4(q.xy,TR(61.1),.3+.6*q.w),S+xi*.13,dcol,dcol*1.5),m);
    float fas=span(y,2.78,3.3,f.y)*in_; Px fa=px(dcol*.75,.45);
    woodDetail(uv/WOOD_M+S*3.7,dux,duy,fa,.55);
    fa.c=mix(fa.c,vec3(.6,.43,.18),box(vec2(uv.x-L*.5,y-3.04),vec2(L*.5-.4,.19),f)-box(vec2(uv.x-L*.5,y-3.04),vec2(L*.5-.42,.17),f)); 
    over(gWall,fa,fas);
    over(gWall,px(CREAM,.6),span(y,3.3,3.42,f.y)*in_); gWall.c*=1.-.45*span(y,3.18,3.3,f.y)*in_;
    // Licht van de etalage valt op de stoeprand.
    gWall.e+=gWall.c*uWarm*.25*sl*(1.-smoothstep(.2,.6,y));
  } else if(!a.blind&&y<below&&!(L<=0.&&uv.x<.0)){
    bool dor=st<.5&&a.hasDoor&&abs(mod(bay,a.P)-a.off)<.5; float hatch=a.pak&&st>.5&&a.nB>2.5&&abs(bay-floor(a.nB*.5))<.5?1.:0.;
    float sill=st<.5?.8:.52, wh=max(.5,min(hS-sill-.38,a.modern?1.6:a.pak?1.25:st<.5?2.15:2.25-.2*st)); vec2 h=vec2(a.hw,wh*.5),c=vec2((bay+.5)*a.bw,y0+sill+h.y);
    int type=a.modern?3:r2<.28?0:r2<.55?1:2; float R=a.modern?.14:.11; vec3 sash=a.modern?(S>.5?vec3(.05,.055,.06):CREAM):r6<.3?dcol*1.1:CREAM*.95;
    if(dor){ float dh=min(2.65,hS-.6); h=vec2(.56,dh*.5); c.y=.24+h.y; type=a.modern?7:4; R=.22; sash=dcol; r.w*=.45; lit=max(lit,step(on,.7)*lamps*.8); }
    if(hatch>.5){ h=vec2(.72,min(1.05,hS*.5-.25)); c.y=y0+.18+h.y; type=6; R=.16; sash=dcol*1.2; }
    vec2 p=uv-c;
    // Dichtgezette ramen in zijgevels.
    float blindW=!dor&&!a.pak&&!a.modern&&L>7.&&fract(S*17.7+L*.391)<.22&&hash21(wid+3.1)<.55?1.:0.;
    if(!a.modern){ // rollaag, licht gebogen, met wit vulstuk eronder
      float bow=a.plaster||hatch>.5?0.:.07*(1.-min(1.,p.x*p.x/(h.x*h.x))); float ly=p.y-h.y-bow;
      if(a.plaster) { float m=box(vec2(p.x,p.y-.02),h+vec2(.13,.13),f); Px o=px(CREAM,.7); o.n.xy=smoothstep(.09,.13,abs(p)-h)*sign(p)*.6; over(gWall,o,m*(r7>.35?1.:0.)); }
      else { over(gWall,px(CREAM*.9,.6),span(p.y,h.y-.01,h.y+bow,f.y)*cov(p.x,h.x,f.x)*(1.-blindW));
        float lm=span(ly,0.,.215,f.y)*cov(p.x,h.x+.09+max(ly,0.)*.35,f.x); float bx=p.x/.0625,near=1.-smoothstep(.3,1.2,f.x/.0625);
        Px l=px(base*1.12*(1.+(hash21(vec2(floor(bx),wid.x+st))-.5)*.6*near),.9); l.c=mix(l.c,vec3(.24,.22,.2),pulse(bx,.17,f.x/.0625)*.75); if(lagen) l.c=mix(l.c,CREAM*.8,max(cov(p.x,.1,f.x),cov(abs(p.x)-h.x,.09,f.x))); over(gWall,l,lm); } }
    if(a.pak&&hatch<.5&&!dor){ // openstaande luiken
      vec2 s=vec2(abs(p.x)-h.x-.25,p.y); float m=box(s,vec2(.225,h.y+.02),f); gWall.c*=1.-.45*box(s+vec2(-.04,.05),vec2(.24,h.y+.04),f+.03); 
      Px l=px(dcol*1.25,.6); l.c*=1.-.45*pulse(s.x/.112+.5,.07,f.x/.112); vec2 z=abs(s); float wit=step(.5,TR(211.7)); l.c=mix(l.c,mix(vec3(.02),CREAM*.8,wit),clamp(cov(z.y-h.y*.68,.03,f.y)*(1.-wit)+wit*(cov(s.y/h.y*.225-s.x,.03,f.x)),0.,1.)); l.n.x=.15*sign(p.x);
      woodDetail(s/WOOD_M+S*2.9,dux,duy,l,.75);
      over(gWall,l,m); }
    float m=box(p,h,f)*(1.-blindW),cover=4.*h.x*h.y/(a.bw*hS);
    // Slagschaduw en vuil langs de neg houden het raam in de muur verankerd.
    gWall.c*=1.-.28*(1.-far)*box(p,h+.05,f+.07)*(1.-m);
    if(m>0.||far>0.){ lit=mix(lit,need*(.35+.65*lamps),far); vec2 pc=far>.5?clamp(p,-h*.8,h*.8):p;
      over(gWall,opening(pc,h,f,dux,duy,rt,T,N,sunT,R,type,lit,r,S,a.plaster?CREAM:base*.8,sash),mix(m,cover,far)); }
    if(!dor&&hatch<.5&&blindW<.5){ // hardstenen dorpel met sneeuw
      vec2 sp=p+vec2(0.,h.y+.035); float w=h.x+(a.modern?.04:.09); gWall.c*=1.-.5*box(sp+vec2(0.,.075),vec2(w,.045),f+.03)*(1.-far);
      Px s=px(STONE*(.8+.3*r.x),.8); s.n.y=.4; over(gWall,s,box(sp,vec2(w,.036),f)*(1.-far));
      float bult=.035+.05*vnoise(vec2(uv.x*7.,wid.x+st*3.))*smoothstep(w,w-.12,abs(p.x)); Px sn=px(SNOW,.9); sn.n.y=.7; over(gWall,sn,box(vec2(p.x,p.y+h.y+.02-bult*.5+.02),vec2(w-.01,bult*.5+.012),f)*uSnow*(1.-far)); }
    if(dor){ // stoep
      vec2 z=vec2(p.x,y); Px s=px(STONE*.85,.8); s.n.y=.2; s.c*=1.-.4*smoothstep(.02+f.y,0.,abs(z.y-.12)); over(gWall,s,cov(z.x,.72,f.x)*span(z.y,0.,.24,f.y));
      Px sn=px(SNOW,.9); sn.n.y=.7; over(gWall,sn,cov(z.x,.72,f.x)*span(z.y,.215,.25+.02*r.x,f.y)*uSnow*.8); }
  } else if(y>H+.02&&L>4.5&&L<14.&&!a.modern){ // zolderraampje in een topgevel
    vec2 h=vec2(.36,.5),p=uv-vec2(L*.5,H+1.05); float m=box(p,h,f); lit=step(hash21(vec2(S*77.,3.)),.4)*lamps; 
    if(m>0.) over(gWall,opening(p,h,f,dux,duy,rt,T,N,sunT,.11,1,lit,vec4(.2,.6,.4,.5),S,base*.8,CREAM),m);
    over(gWall,px(STONE,.8),box(p+vec2(0.,h.y+.035),vec2(.44,.035),f)); over(gWall,px(SNOW,.9),box(p+vec2(0.,h.y-.015),vec2(.43,.025),f)*uSnow);
    if(!a.plaster) gWall.c*=1.+.25*box(p-vec2(0.,h.y+.1),vec2(.45,.1),f); }

  // Plint, optrekkend vocht en opgewaaide sneeuw.
  if(y<1.6){ bool pl=!a.shop&&!a.modern&&TR(61.1)<.6; vec2 dz=vec2(0.);
    if(pl){ float free=1.; if(a.hasDoor&&!a.blind&&abs(mod(bay,a.P)-a.off)<.5) free=1.-cov(uv.x-(bay+.5)*a.bw,.72,f.x);
      Px s=px(mix(STONE*.55,vec3(.05,.05,.055),step(.5,r7))*(.85+.3*SOFT(uv*3.)),.8); s.n.y=.5*span(y,.5,.56,f.y); s.c*=1.+.5*span(y,.51,.55,f.y); over(gWall,s,span(y,-1.,.55,f.y)*free); }
    float w=SOFT(vec2(uv.x*1.3+S*40.,y*2.))*.7+SOFT(uv*6.)*.3; gWall.c*=mix(1.,.62,smoothstep(1.2,.1,y+w*.7)); gWall.r=mix(gWall.r,gWall.r*.8,smoothstep(1.,0.,y));
    float sn=.07+.16*vnoise(vec2(uv.x*.9+S*20.,1.))+.05*SOFT(vec2(uv.x*6.,2.)); Px s=px(SNOW,.95); s.n.y=.6; over(gWall,s,smoothstep(sn+.03+f.y,sn-.03-f.y,y)*uSnow*.95); }

  // Kroonlijst, tandlijst of dakrand, met slagschaduw.
  if(y>below-.5&&y<H+.25){ float z=y-below; gWall.c*=1.-.5*smoothstep(-.42,-.02,z)*step(z,0.)*(a.cornice?1.:.5);
    if(a.cornice){ float u=z/a.band; Px k=px(CREAM*(.9+.12*SOFT(vec2(uv.x*2.,S*9.))),.6); float ln=smoothstep(.016+f.y,0.,abs(z-.14))+smoothstep(.016+f.y,0.,abs(z-.36)); k.c*=1.-.4*min(ln,1.); k.n.y=u<.28?-.35:u<.72?0.:-.6*(1.-u); k.c*=mix(.72,1.05,u);
      float bl=pulse(uv.x/.42,.3,f.x/.42)*span(z,.18,.34,f.y); k.c*=1.-.16*bl; over(gWall,k,span(y,below,H,f.y)); }
    else if(a.modern) over(gWall,px(vec3(.3,.31,.33),.5),span(y,below,H,f.y));
    else if(!a.plaster){ float t=pulse(uv.x/.25,.5,f.x/.25)*span(z,.02,.16,f.y); gWall.c*=1.-.45*t; over(gWall,px(mix(base,STONE,.4),.85),span(z,.2,.3,f.y)); }
    over(gWall,px(SNOW,.9),span(y,H-.045-.03*vnoise(vec2(uv.x*3.,S*30.)),H+.0,f.y)*uSnow*(a.cornice||a.modern?.9:0.)); }

  // Straatverlichting geeft de onderste meters een warme zweem.
  gWall.e+=gWall.c*uWarmLamp*lamps*uNight*(.035*exp(-max(y-1.,0.)*.33)*(.55+.9*SOFT(vec2(uv.x*.13+vWPos.x*.07+S,vWPos.z*.07))));
  gWall.n=normalize(vec3(gWall.n.xy,max(gWall.n.z,.15))); gWall.n=T*gWall.n.x+vec3(0.,1.,0.)*gWall.n.y+N*gWall.n.z;
}`;

/**
 * Eén materiaal voor alle gewone muren. Geometrie: uv (m langs de muur, m boven maaiveld), aSeed, aTop, aLen, color.
 * Zonder kleur of bij wit kiest de shader zelf een Groningse kleur bij aSeed.
 */
export function createWallMaterial(quality: Quality): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, vertexColors: true });
  m.name = 'gevel'; const rich = quality.detail >= 0.9, mid = quality.detail >= 0.5;
  m.defines = { ...m.defines, ...(mid ? { W_PARALLAX: 1, W_INTERIOR: 1 } : {}), ...(rich ? { W_RICH: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    for (const k of ['uLamps', 'uSnow', 'uNight', 'uSkyTop', 'uSkyHorizon', 'uSunDir'] as const) s.uniforms[k] = shared[k];
    Object.assign(s.uniforms, {
      uPhotoOn: photoUniforms.uPhotoOn,
      uBrickCol: photoUniforms.uBrickCol, uBrickNor: photoUniforms.uBrickNor,
      uPlasterCol: photoUniforms.uPlasterCol, uPlasterNor: photoUniforms.uPlasterNor,
      uWoodCol: photoUniforms.uWoodCol, uWoodNor: photoUniforms.uWoodNor,
    });
    s.uniforms.uWarm = { value: WARM.window }; s.uniforms.uWarmLamp = { value: WARM.lamp };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <project_vertex>', `${VERT}\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', 'facade(vColor.rgb); diffuseColor.rgb=gWall.c;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gWall.r;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gWall.n,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gWall.e;');
  };
  if (!mid) { // zonder spiegelkaart: het glas rekent zijn eigen lucht uit, de rest is mat
    const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM ) && defined( RE_IndirectDiffuse )
      irradiance += getIBLIrradiance( geometryNormal );
      #endif`); };
  }
  m.customProgramCacheKey = () => `gevel-${rich ? 2 : mid ? 1 : 0}`;
  return m;
}
