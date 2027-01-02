import type { OrganelleId } from "@o27/data";

export const LIVING_IDS: readonly OrganelleId[] = [
  "mitochondrion",
  "ribosome",
  "nursery",
  "symbiosome",
  "cilia",
  "vacuole",
  "reticulum",
  "plasmid",
  "receptor",
  "spliceosome",
  "wall",
];

export const LIVING_ART = 192;
export const LIVING_BOARD = 204;

export const LIVING_VERTEX = `attribute vec2 v;varying vec2 p;
void main(){p=vec2(v.x*.5+.5,.5-v.y*.5);p=(p-.5)*${String(LIVING_BOARD)}./${String(LIVING_ART)}.+.5;gl_Position=vec4(v,0,1);}`;

export const LIVING_FRAGMENT = `precision highp float;varying vec2 p;uniform sampler2D s;uniform float t,f;uniform int k;uniform vec4 l;
float w(vec2 q,vec2 c,float a,float b){return 1.-smoothstep(a,b,distance(q,c));}
vec2 rot(vec2 q,vec2 c,float a){q-=c;return c+vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y);}
void main(){vec2 q=p,d=vec2(0.);float a=f;
if(k==0){vec2 e=vec2(.94,-.34),n=vec2(.34,.94),c=q-vec2(.5,.48);float x=dot(c,e),y=dot(c,n);float m=1.-smoothstep(.55,1.,length(vec2(x/.45,y/.2)));d=(e*.011*sin(x*26.-t*2.)+n*.008*sin(x*17.-t*2.+1.))*m;}
if(k==1){vec2 c=q-.5;float r=length(c);d=-c*.035*sin(t*1.3-r*5.)*smoothstep(0.,.3,r);d+=vec2(-c.y,c.x)*.02*sin(t*.65);}
if(k==2){vec2 c=vec2(.83,.16);float m=w(q,c,.15,.25);d=-(q-vec2(.73,.25))*.11*(.5+.5*sin(t*1.5))*m*-1.+(rot(q,vec2(.72,.27),.07*sin(t*.75))-q)*m;d+=vec2(.007*sin(t*.75),.007*cos(t*.75))*w(q,vec2(.37,.56),.1,.26);}
if(k==3){vec2 c=q-vec2(.5,.5);float m=1.-smoothstep(.6,1.,length(vec2(c.x/.37,c.y/.31)));d=vec2(.011*sin(t*1.9+q.y*19.+q.x*7.),.011*cos(t*1.6+q.x*17.-q.y*5.))*m;}
if(k==4){float h=clamp((.62-q.y)/.34,0.,1.);float m=1.-w(q,vec2(.79,.27),.16,.2);float beam=smoothstep(.62,.66,q.x)*(1.-smoothstep(.86,.9,q.x))*step(q.y,.55);m*=1.-beam*.85;d=vec2(.034*sin(t*2.4-q.x*9.),.008*cos(t*2.4-q.x*9.))*pow(h,1.2)*m;}
if(k==5){float m=w(q,vec2(.5),.28,.41);d=vec2(.018*sin(t*.9+q.y*6.),.02*cos(t*.75+q.x*7.))*m;}
if(k==6){float m=smoothstep(0.,.35,abs(q.x-.5))*.7+.3;d=vec2(.008*sin(t*1.5+q.y*15.),.012*sin(t*1.5-q.x*9.+q.y*6.))*m;}
if(k==7){vec2 c=vec2(.49,.5);float r=distance(q,c);float g=mix(-.09,.06,smoothstep(.27,.36,r));d=rot(q,c,g*sin(t*.8))-q;}
if(k==8){float m=1.-smoothstep(.3,.8,q.y);d=vec2(0.,.02*sin(t*1.5-q.x*8.+q.y*4.))*m;}
if(k==9){vec2 c=q-vec2(.42,.5);float r=length(c);d=-c*.022*sin(t*1.2);float b=smoothstep(.72,.95,q.x)*smoothstep(.1,.6,q.y)+(1.-smoothstep(.05,.3,q.x))*smoothstep(.7,.95,q.y);d+=vec2(.022*sin(t*1.6+q.y*7.),.008*cos(t*1.6))*b;}
if(k==10){d=vec2(.003*sin(t*.9+q.y*16.),.004*sin(t*.9+q.y*9.))*(1.-.5*q.y);}
q+=d*a;vec4 o=texture2D(s,q);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)o=vec4(0.);float u=l.a*o.a;gl_FragColor=vec4(l.rgb*u,u)+o*(1.-u);}`;
