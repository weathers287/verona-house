// GLSL for Verona House. All lighting is linear and HDR until the final pass.

const NOISE = `
float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y*3.7); }
float vn(vec2 p,vec2 r){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hs(mod(i,r)),hs(mod(i+vec2(1,0),r)),f.x),mix(hs(mod(i+vec2(0,1),r)),hs(mod(i+1.,r)),f.x),f.y); }
float fb(vec2 p,vec2 r,int o){ float s=0.,a=.5,t=0.; for(int i=0;i<o;i++){ s+=a*vn(p,r); t+=a; p=p*2.; r*=2.; a*=.5; } return s/t; }
`;

// Procedural materials, rendered once into tiling textures. rgb multiplies the albedo, a is height.
export const LAB = `precision highp float; precision highp int; varying vec2 v; uniform int T;
${NOISE}
float vein(vec2 u,float k,float w){ vec2 q=u*k+ (vec2(fb(u*k,vec2(k),4),fb(u*k+17.,vec2(k),4))-.5)*2.2; float n=fb(q,vec2(k),5); return exp(-abs(n-.5)/w); }
// a vein with an even, wandering width measured in texels
float crack(vec2 u,float k,float w,float seed){ vec2 q=u*k+(vec2(fb(u*k+seed,vec2(k),5),fb(u*k+17.+seed,vec2(k),5))-.5)*2.0; float n=fb(q+seed,vec2(k),4)-.5; float d=abs(n)/max(length(vec2(dFdx(n),dFdy(n))),1e-5); float t=w*(.25+1.5*pow(fb(u*k*3.+seed,vec2(k*3.),3),2.)); return smoothstep(t+1.1,t*.35,d); }
vec2 cell(vec2 p,vec2 r){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),c=mod(i+g,r); vec2 o=g+vec2(hs(c),hs(c+41.3))*.86+.07-f; float d=dot(o,o); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }
void main(){ vec2 u=v; vec3 c=vec3(1); float h=.5;
 if(T==0){ float b=fb(u*vec2(4,5),vec2(4,5),4),n=fb(u*9.+b*0.,vec2(9),5),tr=fb(vec2(u.x*14.+u.y*0.,u.y*46.),vec2(14,46),3),tr2=fb(vec2(u.x*50.,u.y*12.),vec2(50,12),3),gr=vn(u*420.,vec2(420)); float m=mix(tr,tr2,smoothstep(.42,.58,b)); c=vec3(.91+.10*n+.07*m)*(.985+.03*gr); h=m*.62+n*.25+gr*.13; }
 else if(T==1){ vec2 g=u*vec2(4,3); g.x+=.5*step(1.,mod(floor(g.y),2.)); vec2 i=vec2(mod(floor(g.x),4.),floor(g.y)),f=fract(g); float k=hs(i*3.1+2.),tx=hs(i+9.)-.5,ty=hs(i+5.)-.5;
   vec2 w=u+(k-.5)*.0; float n=fb(w*9.+i*0.,vec2(9),6),m=fb(w*vec2(34,20),vec2(34,20),4),s=smoothstep(.72,.8,vn(u*260.,vec2(260)));
   float vv=vein(u,5.,.012); c=vec3(1.,.985,.96)*(.80+.13*k+.26*n+.10*m); c*=1.-.06*s; c+=vec3(.10,.085,.06)*vv;
   vec2 e=min(f,1.-f)*vec2(1.2,1.6); float j=smoothstep(.0045,.0015,min(e.x,e.y)); c*=1.-.62*j; h=.62+.04*(m-.5)-.04*s+.10*(f.x-.5)*tx+.10*(f.y-.5)*ty-j*.5; }
 else if(T==2){ float w1=fb(vec2(u.x*4.,u.y*1.),vec2(4,1),4),x=u.x*22.+(w1-.5)*2.6+sin(u.y*6.2832+w1*4.)*.12; float ring=fract(x),rg=smoothstep(0.,.75,ring)*smoothstep(1.,.86,ring); float fib=fb(vec2(u.x*230.,u.y*5.),vec2(230,5),3),str=fb(vec2(u.x*60.,u.y*2.),vec2(60,2),3),po=smoothstep(.70,.92,vn(vec2(u.x*520.,u.y*18.),vec2(520,18)))*(.4+.6*rg),cl=fb(u*vec2(5,2),vec2(5,2),3);
   float vis2=.35+.65*smoothstep(.35,.65,fb(u*vec2(7,2)+3.,vec2(7,2),3)); float t=.17*rg*vis2+.33*fib+.34*str+.26*cl; c=mix(vec3(1.38,1.41,1.44),vec3(.56,.50,.44),smoothstep(.24,.80,t)); c*=1.-.42*po; c*=vec3(1.+.10*(cl-.5),1.,1.-.10*(cl-.5)); h=.55-.10*rg*vis2-po*.40+fib*.20; }
 else if(T==3){ float n=fb(u*4.,vec2(4),6),m=fb(u*13.,vec2(13),4); vec2 wp=(vec2(fb(u*4.+2.,vec2(4),5),fb(u*4.+11.,vec2(4),5))-.5),s=vec2(u.x,u.y+u.x); vec2 k=cell(s*vec2(2,4)+wp*1.5,vec2(2,4)),k2=cell(s*vec2(5,8)+wp*2.6+3.,vec2(5,8)); float on=smoothstep(.36,.60,fb(u*3.+5.,vec2(3),4)),on2=smoothstep(.46,.64,fb(u*5.+1.,vec2(5),4));
   float w1=.002+.020*pow(fb(u*9.,vec2(9),4),3.)*2.2,w2=.002+.010*m*m; float a=smoothstep(w1+.004,w1*.2,k.y-k.x)*on,b=smoothstep(w2+.006,w2*.2,k2.y-k2.x)*on2; c=vec3(.42+.75*n+.35*m); c+=vec3(1.5,1.25,.95)*exp(-(k.y-k.x)*26.)*on*.55; c=mix(c,vec3(12.,10.6,8.8)*(.45+.75*m),clamp(a*.88+b*.36,0.,1.)); h=.5; }
 else if(T==4){ float n=fb(u*3.,vec2(3),6),m=fb(u*15.,vec2(15),4); vec2 wp=(vec2(fb(u*4.+7.,vec2(4),6),fb(u*4.+1.,vec2(4),6))-.5),s=vec2(u.x+u.y,u.y); vec2 k=cell(s*vec2(4,3)+wp*2.1,vec2(4,3)),k2=cell(s*vec2(9,7)+wp*3.2+5.,vec2(9,7)); float on=smoothstep(.38,.60,fb(u*3.+2.,vec2(3),4)); float w1=.004+.055*pow(fb(u*8.,vec2(8),4),3.)*2.,w2=.003+.012*m; float a=smoothstep(w1+.012,w1*.2,k.y-k.x),b=smoothstep(w2+.012,w2*.2,k2.y-k2.x)*on;
   c=mix(vec3(.90,.875,.83),vec3(1.12,1.12,1.10),n*.65+m*.35); c=mix(c,vec3(.80,.68,.58),exp(-(k.y-k.x)*9.)*.42*(.4+.6*on)); c=mix(c,vec3(.335,.215,.165)*(.75+.5*m),clamp(a*(.22+.62*on)+b*.34,0.,.9)); h=.5; }
 else if(T==5){ float w=(fb(u*3.,vec2(3),3)-.5)*.05; float b=fb(vec2(u.x*2.,(u.y+w)*30.),vec2(2,30),4),f=fb(vec2(u.x*7.,(u.y+w)*110.),vec2(7,110),3); float p=smoothstep(.66,.74,fb(vec2(u.x*64.,(u.y+w)*330.),vec2(64,330),3))*smoothstep(.45,.6,b);
   c=mix(vec3(.76,.70,.62),vec3(1.20,1.20,1.19),b*.7+f*.3); c*=1.-.38*p; float j=min(fract(u.y*4.),1.-fract(u.y*4.))*.8; float q=min(fract(u.x*2.+.5*floor(u.y*4.)),1.-fract(u.x*2.+.5*floor(u.y*4.)))*1.6; c*=1.-.45*smoothstep(.005,.002,min(j,q)); h=b*.3+f*.4-p; }
 else if(T==6){ float n=fb(u*5.,vec2(5),6),m=fb(u*vec2(5,120),vec2(5,120),4),p=smoothstep(.80,.88,vn(u*170.,vec2(170)))*smoothstep(.45,.6,fb(u*11.,vec2(11),3)); float by=u.y*18.,b=fract(by),bd=hs(vec2(floor(by),3.)); float j=smoothstep(.045,.0,min(b,1.-b)); c=vec3(.76+.34*n+.14*m)*(.90+.18*bd); c*=1.-.32*j; c*=1.-.45*p; float dr=fb(vec2(u.x*22.,u.y*2.),vec2(22,2),3); c*=.90+.18*dr; h=.45+.30*m+.12*bd+.12*n-j*.35-p*.55; }
 else if(T==7){ vec2 k=cell(u*46.+(fb(u*20.,vec2(20),2)-.5)*2.,vec2(46)); float n=fb(u*7.,vec2(7),3); c=vec3(.62+.62*(1.-k.x)*(.85+.3*n)); h=1.-k.x; }
 else if(T==8){ float n=fb(u*8.,vec2(8),5),m=fb(u*vec2(150,150),vec2(150),3); c=mix(vec3(.55,.62,.5),vec3(1.35,1.3,1.15),n*.45+m*.55); h=m; }
 else if(T==9){ vec2 q=u*vec2(1.,1.5); q+=(vec2(fb(q*2.3+3.,vec2(64),4),fb(q*2.3+9.,vec2(64),4))-.5)*.95; float f=sin((q.x*1.4+q.y*2.4)*8.+fb(q*3.,vec2(64),4)*7.); float l=pow(.5+.5*f,2.6); c=mix(vec3(.14,.12,.11),vec3(3.1,2.75,2.3),l*.75*(.35+fb(u*3.,vec2(64),4))); c*=.8+.4*fb(u*90.,vec2(90),2); h=l; }
 else if(T==10){ vec2 q=u*vec2(3.4,4.6)+(vec2(fb(u*5.,vec2(64),5),fb(u*5.+8.,vec2(64),5))-.5)*1.7; vec2 k=cell(q,vec2(64)); float e=k.y-k.x; float n=fb(u*8.,vec2(64),5); c=mix(vec3(1.25,1.2,1.1),vec3(2.35,2.35,2.25),n); c=mix(vec3(.20,.12,.08),c,smoothstep(.02,.15,e)); c*=mix(.62,1.,smoothstep(.36,.42,hs(floor(q+k.x*0.)))); h=e; }
 else if(T==11){ vec2 g=fract(u*32.); float j=smoothstep(.07,.03,min(min(g.x,1.-g.x),min(g.y,1.-g.y))); c=vec3(.82+.36*hs(floor(u*32.)))*(1.-.35*j); }
 else if(T==12){ float s=fract(u.y*40.),n=fb(u*vec2(90,40),vec2(90,40),3),m=fb(u*3.,vec2(3),4); c=vec3(.76+.18*smoothstep(.0,.4,s)*smoothstep(1.,.6,s)+.24*n)*(.86+.3*m); h=s; }
 else if(T==13){ float n=fb(u*3.+vec2(0,0),vec2(3),6),a=vein(u,3.,.03),b=vein(u+.4,4.,.012); c=mix(vec3(.50,.40,.28),vec3(1.38,1.42,1.5),smoothstep(.25,.75,n)); c=mix(c,vec3(.34,.19,.09),a*.55*n+b*.45); }
 else if(T==14){ vec2 k=u*72.; vec2 id=floor(k),f=fract(k)-.5; float ov=step(.5,fract((id.x+id.y)*.5)); float wx=1.-pow(abs(f.x)*2.,2.),wy=1.-pow(abs(f.y)*2.,2.); float a1=mix(wy*(.55+.45*cos(f.x*6.28)),wx*(.55+.45*cos(f.y*6.28)),ov); float th=mix(hs(vec2(mod(id.y,72.),1.)),hs(vec2(mod(id.x,72.),9.)),ov); float n=fb(u*9.,vec2(9),4),sl=smoothstep(.72,.95,fb(vec2(u.x*9.,u.y*72.),vec2(9,72),2)); c=vec3(.60+.52*a1)*(.88+.24*th)*(.90+.22*n)*(1.+.18*sl); h=a1*.8+th*.2; }
 else if(T==15){ vec2 k=cell(u*58.+(fb(u*16.,vec2(16),2)-.5)*1.6,vec2(58)); float e=smoothstep(.02,.22,k.y-k.x),n=fb(u*4.,vec2(4),5),cr=vein(u,5.,.010); c=vec3(.82+.30*n)*(.84+.18*e)*(1.-.16*cr); h=e*.72+.28*n-cr*.25; }
 gl_FragColor=vec4(max(c,0.),h); }`;

export const QUAD = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export const SOLID_V = `attribute vec2 uv1; attribute vec4 aE; varying vec3 P,N; centroid varying vec2 U,L1; varying vec4 E;
void main(){ P=position; N=normal; U=uv; L1=uv1; E=aE; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;

export const ENV = `uniform samplerCube tE; uniform vec3 bMin,bMax,bC; uniform float uBox;
vec3 envAt(vec3 p,vec3 r,float lod){ if(uBox>.5){ vec3 a=(bMax-p)/r,b=(bMin-p)/r,m=max(a,b); float t=max(min(min(m.x,m.y),m.z),0.); r=p+r*t-bC; } return textureLod(tE,r,lod).rgb; }`;

// Baked light re-aimed by surface relief, lamp highlights, box-projected room reflections and a mirrored floor.
export const SOLID_F = `precision highp float; varying vec3 P,N; centroid varying vec2 U,L1; varying vec4 E;
uniform sampler2D tL,tA,tN; uniform vec3 kL,kS,kN,kF,uA,uEm; uniform float uR,uF,uM,uCap,kE,uB,uH,uTr; uniform vec2 uRes;
#ifdef TEX
uniform sampler2D tD;
#endif
#ifdef PLANAR
uniform sampler2D tP;
#endif
${ENV}
const vec3 SUN=vec3(-.5164,.5959,.6157);
void main(){
 vec4 d=vec4(1,1,1,.5);
 #ifdef TEX
 d=texture2D(tD,U);
 #endif
 #ifdef EMIS
 gl_FragColor=vec4(uEm*d.rgb*kE,1.); return;
 #else
 vec3 l=texture2D(tL,L1).rgb,a=texture2D(tA,L1).rgb; l*=l*l*2.5; a*=a*a*2.5; vec3 alb=uA*d.rgb;
 if(uCap>.5){ gl_FragColor=vec4(alb*(l*kL+a.r*kS+a.g*kN+a.b*kF),1.); return; }
 vec3 g=normalize(N),V=normalize(cameraPosition-P),n=g,sx=dFdx(P),sy=dFdy(P); float ds=length(cameraPosition-P),rough=uR;
 // edges are never perfectly sharp: roll the last few millimetres over
 vec2 ex=dFdx(E.xy),ey=dFdy(E.xy); float de=ex.x*ey.y-ex.y*ey.x; if(uB>0.&&abs(de)>1e-14){ vec3 Tu=(sx*ey.y-sy*ex.y)/de,Tv=(sy*ex.x-sx*ey.x)/de; vec2 w=abs(ex)+abs(ey),r=max(vec2(uB),w*1.1),q=min(E.xy,E.zw-E.xy),sg=sign(E.xy*2.-E.zw),k=clamp(1.-q/r,0.,1.); k*=k*min(vec2(1.),vec2(uB)/r*1.6); n=normalize(n+Tu*sg.x*k.x*.8+Tv*sg.y*k.y*.8); }
 #ifdef TEX
 { vec2 ux=dFdx(U),uy=dFdy(U); float du=ux.x*uy.y-ux.y*uy.x; if(abs(du)>1e-16&&uH>0.){ vec3 Tu=(sx*uy.y-sy*ux.y)/du,Tv=(sy*ux.x-sx*uy.x)/du; float fp=max(length(ux),length(uy)),e=max(1./1024.,fp*.75); vec2 dh=vec2(texture2D(tD,U+vec2(e,0)).a,texture2D(tD,U+vec2(0,e)).a)-d.a; vec3 gr=dh.x/e*Tu/dot(Tu,Tu)+dh.y/e*Tv/dot(Tv,Tv); gr*=uH; float gl=length(gr); n=normalize(n-gr*min(1.,1.1/max(gl,1e-4))); }
   float mc=texture2D(tD,U*5.13+.37).a; alb*=mix(1.,.86+.28*mc,smoothstep(5.,1.2,ds)); rough=clamp(rough*(.80+.40*d.a+.16*(mc-.5)),.04,1.); }
 #endif
 // where the lamp light mostly comes from
 vec3 dl=texture2D(tN,L1).rgb*2.-1.; float r=min(length(dl),1.); vec3 D=dl/max(r,1e-3); float gd=max(dot(g,D),.14),nd=max(dot(n,D),0.);
 vec3 lamp=l*kL; vec3 I=lamp*mix(1.,clamp(nd/gd,0.,2.),r*.9)+a.r*kS*(1.+.25*(n.y-g.y))+a.g*kN*clamp(max(dot(n,SUN),0.)/max(dot(g,SUN),.14),0.,2.)+a.b*kF;
 vec3 c=alb*(I+vec3(1.,.74,.48)*uTr*kE*2.2)*(1.-uM); float nv=clamp(dot(n,V),0.,1.); vec3 f0=mix(vec3(uF),uA,uM); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
 float lum=dot(I,vec3(.3,.6,.1)), oc=mix(clamp(lum*2.6+.06,0.,1.),1.,uM*.55);
 { vec3 H=normalize(D+V); float nh=max(dot(n,H),0.),al=max(rough*rough,.045),a2=al*al,dd=(nh*nh*(a2-1.)+1.),sp=a2/(dd*dd); vec3 Fh=f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.); c+=smoothstep(.16,.42,rough)*min(lamp/gd*nd*r*r*r*sp*Fh*.25/mix(1.,max(nv,.12)*max(nd,.1)*1.6+.2,.7),vec3(9.)); }
  #ifdef PLANAR
  vec2 q=gl_FragCoord.xy/uRes; q.y=1.-q.y; q+=(n.xz-g.xz)*.06; float lod=.4+rough*7.2; vec2 o=vec2(.0015,.0034)*exp2(lod*.60);
  vec3 s=textureLod(tP,q,lod).rgb*.28+(textureLod(tP,q+vec2(o.x,o.y),lod).rgb+textureLod(tP,q+vec2(-o.x,o.y),lod).rgb+textureLod(tP,q+vec2(o.x,-o.y),lod).rgb+textureLod(tP,q-o,lod).rgb)*.18;
  c+=s*F*1.2;
  #else
  vec3 R=reflect(-V,n); c+=envAt(P,R,sqrt(rough)*6.2)*F*oc;
  #endif
 gl_FragColor=vec4(min(c,vec3(60.)),1.);
 #endif
}`;

export const SKYF = `
uniform vec3 uW; uniform float uT;
${NOISE}
vec3 sky(vec3 d){ float y=d.y,az=atan(d.x,-d.z); vec3 S=normalize(vec3(-.52,.60,.62));
 float up=clamp(y,0.,1.); float west=.5+.5*dot(normalize(d.xz+1e-5),normalize(vec2(-.9,-.45)));
 vec2 cp=d.xz/(max(y,.02)+.22); float cl=fb(cp*1.4+vec2(uT*.003,0.)+40.,vec2(256),5),c2=smoothstep(.48,.78,cl)*smoothstep(.02,.22,y);
 vec3 ni=mix(vec3(.018,.026,.05),vec3(.004,.006,.015),pow(up,.5)); ni+=vec3(.05,.035,.02)*exp(-up*9.)*.5; float st=step(.9972,hs(floor(vec2(az*160.,y*190.))+7.)); ni+=st*.16*smoothstep(.12,.5,y)*(1.-c2);
 vec3 du=mix(vec3(.15,.20,.36),vec3(.030,.052,.135),pow(up,.55)); du=mix(du,vec3(1.05,.46,.20),exp(-up*8.5)*(.16+.84*west*west)*.85); du=mix(du,mix(vec3(.10,.10,.18),vec3(.62,.27,.19),west*west*exp(-up*2.4)),c2*.7);
 vec3 da=mix(vec3(.78,.88,1.0),vec3(.17,.36,.78),pow(up,.5)); da=mix(da,vec3(1.35,1.3,1.22),c2*.75); da+=vec3(1.,.85,.6)*(pow(max(dot(d,S),0.),350.)*18.+pow(max(dot(d,S),0.),8.)*.16);
 vec3 c=ni*uW.x+du*uW.y+da*uW.z;
 float r1=.045+.05*fb(vec2(az*5.,1.),vec2(1024),5)+.018*vn(vec2(az*60.,3.),vec2(4096)),r2=.02+.075*fb(vec2(az*9.+50.,2.),vec2(1024),5)+.02*vn(vec2(az*110.,9.),vec2(4096));
 vec3 f1=vec3(.010,.012,.02)*uW.x+vec3(.060,.062,.085)*uW.y+vec3(.24,.32,.30)*uW.z,f2=vec3(.004,.005,.006)*uW.x+vec3(.014,.017,.018)*uW.y+vec3(.055,.085,.045)*uW.z;
 c=mix(c,f1,smoothstep(r1+.003,r1-.003,y)); c=mix(c,f2,smoothstep(r2+.003,r2-.003,y)); return c; }`;
export const SKY_V = `varying vec3 D; void main(){ D=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
export const SKY_F = `precision highp float; varying vec3 D; ${SKYF} void main(){ gl_FragColor=vec4(sky(normalize(D)),1.); }`;

export const GLASS_F = `precision highp float; varying vec3 P,N; uniform float uG; ${ENV}
void main(){ vec3 V=normalize(cameraPosition-P),n=normalize(N); if(dot(n,V)<0.)n=-n; float F=.05+.95*pow(1.-clamp(dot(n,V),0.,1.),5.); vec3 r=envAt(P,reflect(-V,n),.6); gl_FragColor=vec4(r*F*uG,F*.85); }`;
export const GLASS_V = `varying vec3 P,N; void main(){ P=position; N=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;

// Pool: ripples, mirrored house, refracted tiled basin with underwater lamps.
export const WATER_F = `precision highp float; varying vec3 P,N; uniform sampler2D tP,tD; uniform vec2 uRes; uniform float uT,kE,uCap; uniform vec3 kS,kN; uniform vec4 uB;
vec2 w(vec2 p,vec2 d,float k,float s,float a){ return d*cos(dot(p,d)*k+uT*s)*a; }
void main(){ vec3 V=normalize(cameraPosition-P); float ds=length(cameraPosition-P); vec2 p=P.xz;
 vec2 g=w(p,vec2(.8,.6),5.,1.3,.011)+w(p,vec2(-.55,.83),8.3,1.7,.009)+w(p,vec2(.98,-.2),13.,2.2,.007)+w(p,vec2(-.3,-.95),19.,2.7,.006)+w(p,vec2(.6,-.8),29.,3.3,.004);
 vec3 n=normalize(vec3(-g.x,1.,-g.y)); float F=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.);
 vec3 R=refract(-V,n,.75); vec3 lo=vec3(uB.x,-1.35,uB.y),hi=vec3(uB.z,0.,uB.w); vec3 t3=max((hi-P)/R,(lo-P)/R); float t=min(min(t3.x,t3.y),t3.z); vec3 H=P+R*t;
 vec2 q=t3.y<=min(t3.x,t3.z)?H.xz:(t3.x<t3.z?H.zy:H.xy); vec3 tile=texture2D(tD,q*.5).rgb*vec3(.20,.44,.46);
 float ca=0.; vec2 c=H.xz*2.3; for(int i=0;i<3;i++){ float f=float(i); c+=vec2(sin(c.y*1.3+uT*.6+f),cos(c.x*1.2-uT*.5+f*2.)); ca+=1./(.35+abs(sin(c.x+c.y))*3.2); } ca=ca*.30;
 vec3 lamp=vec3(0); for(int i=0;i<4;i++){ vec3 lp=vec3(mix(uB.x,uB.z,(float(i)+.5)/4.),-.55,uB.y+.05); vec3 d=H-lp; float a=dot(d,d); lamp+=vec3(.62,1.,.95)*1.15/(.20+a)*exp(-a*.05); }
 vec3 I=lamp*kE*(.6+.55*ca)+kS*.75+kN*.75*(.35+ca); vec3 under=tile*I*exp(-vec3(.55,.13,.11)*t); under+=vec3(.005,.075,.085)*(kE*.75+dot(kS,vec3(.5))+dot(kN,vec3(.2)));
 vec3 c0=under*(1.-F); if(uCap<.5){ vec2 s=gl_FragCoord.xy/uRes; s.y=1.-s.y; s+=g*vec2(.9,2.2)/(1.+ds*.10); c0+=textureLod(tP,s,.8).rgb*F*1.02; }
 gl_FragColor=vec4(c0,1.); }`;

export const LEAF_V = `attribute vec3 aC,aI; uniform float uT; uniform vec3 kL,kS,kN; varying vec3 C;
void main(){ vec4 w=instanceMatrix*vec4(position,1.); float s=position.y; w.x+=sin(uT*1.1+w.x*2.+w.z*1.7)*.010*step(3.5,aI.y*4.);
 vec3 n=normalize(mat3(instanceMatrix)*vec3(0,.25,1)); float f=.62+.38*abs(n.y)+.25*max(n.z,0.);
 C=aC*(aI.x*kL*(.65+.5*abs(n.y))+aI.y*kS*f+aI.z*kN*(.25+.6*abs(dot(n,vec3(-.52,.60,.62)))))*(.75+.6*s); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const LEAF_F = `precision highp float; varying vec3 C; void main(){ gl_FragColor=vec4(C,1.); }`;

export const FIRE_F = `precision highp float; varying vec2 v; uniform float uT,kE; ${NOISE}
void main(){ vec2 u=v; float x=u.x*9.,n=fb(vec2(x,u.y*1.5-uT*1.25),vec2(512),4),m=vn(vec2(x*1.7+3.,uT*.7),vec2(512)); float h=.35+.62*m; float f=smoothstep(h,h*.15,u.y+(n-.5)*.75); f*=smoothstep(0.,.03,u.x)*smoothstep(1.,.97,u.x)*smoothstep(0.,.10,u.y); vec3 c=mix(vec3(1.7,.30,.03),vec3(4.4,2.1,.62),f*f)*f; gl_FragColor=vec4(c*mix(1.,kE,.3),1.); }`;

export const DOWN_F = `precision highp float; varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th;
vec3 g(vec2 o){ return min(texture2D(t,v+o*px).rgb,vec3(14.)); }
void main(){ vec3 c=g(vec2(0))*.25+(g(vec2(-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1)))*.125+(g(vec2(0,1.6))+g(vec2(0,-1.6))+g(vec2(1.6,0))+g(vec2(-1.6,0)))*.0625; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.6,th*2.2,l); } gl_FragColor=vec4(c,1.); }`;
export const UP_F = `precision highp float; varying vec2 v; uniform sampler2D t,b; uniform vec2 px; uniform float k;
void main(){ vec3 c=vec3(0); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.; c+=texture2D(t,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(texture2D(b,v).rgb+c*k,1.); }`;
export const FINAL_F = `precision highp float; varying vec2 v; uniform sampler2D t,b; uniform float uX,uT,uK; uniform vec2 uRes;
vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; vec3 a=c*(c+.0245786)-.000090537,d=c*(.983729*c+.4329510)+.238081; c=a/d; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
float r(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 c=texture2D(t,v).rgb+texture2D(b,v).rgb*.055; vec2 q=v-.5; c*=1.-dot(q,q)*.55; c=aces(c*uX*1.55); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.16);
 c+=(r(gl_FragCoord.xy+fract(uT)*61.)-.5)/90.; gl_FragColor=vec4(c*uK,1.); }`;
