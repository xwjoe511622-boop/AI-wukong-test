'use client'

import { useEffect, useRef } from 'react'

/**
 * 活的立绘：只用一张透明底的人物图，用程序让他呼吸、眨眼、头和眼神跟着手指转，
 * 披风、尾巴、头发各自飘，点一下会弹一下、亮一下，说话时嘴会动。
 * 每个人物一份「骨架」（RIG）：标出眼睛、嘴、头、胸口在图上的位置，以及哪几块会飘。
 * 位置都是 0–1 的比例（x 从左到右，y 从上到下）。
 */
export type Rig = {
  src: string
  /** 图的宽高 */
  size: [number, number]
  /** 眼睛：中心、半径、取眼皮颜色的脸颊位置。脸太小或是侧脸的人物不标，就不眨眼 */
  eyes: { c: [number, number]; r: [number, number]; skin: [number, number] }[]
  /** 嘴：中心、半宽、倾斜角（弧度）、张开的高度（脸小的人物调小）。本来就张着嘴的只标位置、w 填 0，说话时只动下巴 */
  mouth?: { c: [number, number]; w: number; angle: number; h?: number }
  /** 头：中心、范围、转动的支点（脖子）、转动幅度（越威严的人物越小） */
  head: { c: [number, number]; r: number; pivot: [number, number]; turn: number }
  chest: { c: [number, number]; r: number }
  /** 会飘的部位：中心、范围、飘的方向和幅度、快慢、波纹疏密 */
  sway: { c: [number, number]; r: number; d: [number, number]; speed: number; wave: number; free?: boolean }[]
  /** 布料图：标出哪些像素是会飘的布。有了它，飘动只带着布走，腿、铠甲、金箍棒纹丝不动。
   *  不是布但也要飘的部位（尾巴、头发、翎子）在 sway 里标 free */
  mask?: string
  /** 点他时弹起的力度；0 = 不弹，只亮一下（越往后的阶段越稳） */
  hop: number
  /** 自己动的节奏：1 平常；越大越慢、越少动 */
  pace?: number
  /** 伸出来的手：会缓缓起伏，像在招你、在感应 */
  hand?: { c: [number, number]; r: number; amp: number; speed: number }
  /** 会发光的点（眼睛、额头的印记）：明暗脉动，你碰他时更亮 */
  glows?: { c: [number, number]; r: number; k: number }[]
  /** 一道顺着走的光（比如缠在金箍棒上的金气）：从 b 流向 a */
  flow?: { a: [number, number]; b: [number, number]; w: number; speed: number; freq: number; k: number }
  /** 出场落定那一下：land 落地一蹲（默认）；slam 重重砸落、披风炸开；gust 风起、衣袂扬起；none 不动 */
  intro?: 'land' | 'slam' | 'gust' | 'none'
  /** 出场后眼睛过多久才亮（毫秒） */
  eyesDelay?: number
  /** 点他时的反应：不填 = 弹一下；slam = 一沉、披风炸开；gust = 一阵气荡开、衣袍扬起 */
  tap?: 'slam' | 'gust'
}

const L = '/assets/living/'
export const RIGS: Record<string, Rig> = {
  // 石灵：刚出石头的小猴，最活泼，动得最多
  stone_spirit: {
    src: L + 'stone_spirit.webp', size: [1145, 1374],
    eyes: [
      { c: [.5520, .3625], r: [.0450, .0345], skin: [.5750, .4320] },
      { c: [.7293, .3880], r: [.0440, .0325], skin: [.6900, .4400] },
    ],
    mouth: { c: [.6175, .4650], w: .0200, angle: .19 },
    head: { c: [.615, .335], r: .300, pivot: [.600, .500], turn: 1 },
    chest: { c: [.600, .560], r: .260 },
    sway: [
      { c: [.170, .280], r: .130, d: [.016, .003], speed: 1.9, wave: 6 },  // 尾巴尖
      { c: [.170, .500], r: .100, d: [.009, .002], speed: 1.9, wave: 6 },  // 尾巴中段
      { c: [.560, .100], r: .120, d: [.005, .000], speed: 2.4, wave: 28 }, // 头顶的毛
    ],
    hop: 8,
  },
  // 灵猴：好奇爱动
  spirit_monkey: {
    src: L + 'spirit_monkey.webp', size: [1145, 1374],
    eyes: [
      { c: [.6175, .3166], r: [.0393, .0313], skin: [.6114, .3639] },
      { c: [.7668, .3697], r: [.0419, .0277], skin: [.7598, .4221] },
    ],
    mouth: { c: [.6507, .4185], w: 0, angle: 0 },
    head: { c: [.670, .290], r: .200, pivot: [.640, .480], turn: .7 },
    chest: { c: [.560, .560], r: .200 },
    sway: [
      { c: [.130, .320], r: .130, d: [.013, .004], speed: 2.0, wave: 6 },  // 尾巴卷
      { c: [.160, .560], r: .100, d: [.008, .003], speed: 2.0, wave: 7 },  // 尾巴下段
      { c: [.120, .690], r: .090, d: [.008, .007], speed: 2.3, wave: 15 }, // 红飘带
      { c: [.690, .070], r: .100, d: [.006, .000], speed: 2.6, wave: 26 }, // 头顶的毛
      { c: [.300, .150], r: .050, d: [.010, .010], speed: 1.6, wave: 4 },  // 叶子
      { c: [.620, .860], r: .070, d: [.006, .004], speed: 2.2, wave: 18 }, // 下摆
    ],
    hop: 7,
  },
  wukong: {
    src: L + 'wukong.webp', size: [1145, 1374],
    mask: L + 'wukong.mask.webp',
    eyes: [
      { c: [.5153, .2606], r: [.0275, .0225], skin: [.5020, .3040] },
      { c: [.6227, .2985], r: [.0315, .0165], skin: [.6000, .3350] },
    ],
    mouth: { c: [.5290, .3315], w: .0190, angle: .26 },
    head: { c: [.540, .225], r: .165, pivot: [.535, .350], turn: .40 },
    chest: { c: [.470, .450], r: .200 },
    sway: [
      { c: [.215, .165], r: .120, d: [.010, .008], speed: 1.9, wave: 14 }, // 左上飘带
      { c: [.850, .365], r: .100, d: [.008, .009], speed: 2.3, wave: 16 }, // 右边飘带
      { c: [.900, .640], r: .130, d: [.010, .004], speed: 1.5, wave: 7, free: true },  // 尾巴
      { c: [.610, .060], r: .085, d: [.006, .000], speed: 2.6, wave: 26, free: true }, // 头顶的毛
      { c: [.160, .600], r: .110, d: [.008, .007], speed: 2.0, wave: 15 }, // 左下衣带
      { c: [.560, .830], r: .080, d: [.006, .004], speed: 2.2, wave: 18 }, // 下摆
    ],
    hop: 5,
  },
  // 斗战悟空：披甲，头动得少，战袍猎猎
  battle_wukong: {
    src: L + 'battle_wukong.webp', size: [1024, 1536],
    mask: L + 'battle_wukong.mask.webp',
    eyes: [
      { c: [.5410, .1615], r: [.0166, .0098], skin: [.5371, .1790] },
      { c: [.6133, .1784], r: [.0176, .0062], skin: [.6055, .1901] },
    ],
    mouth: { c: [.5645, .2025], w: .0110, angle: .36, h: .40 },
    head: { c: [.571, .153], r: .085, pivot: [.570, .215], turn: .30 },
    chest: { c: [.560, .330], r: .120 },
    sway: [
      { c: [.150, .400], r: .100, d: [.010, .007], speed: 2.4, wave: 14 }, // 左战袍
      { c: [.120, .620], r: .100, d: [.011, .007], speed: 2.2, wave: 13 }, // 左下战袍
      { c: [.850, .720], r: .100, d: [.010, .006], speed: 2.3, wave: 14 }, // 右下战袍
      { c: [.720, .800], r: .080, d: [.007, .005], speed: 2.5, wave: 16 }, // 下摆
      { c: [.600, .050], r: .060, d: [.005, .000], speed: 2.8, wave: 28, free: true }, // 头顶的毛
    ],
    hop: 3, intro: 'slam', pace: 1.3,
  },
  // 齐天大圣：张扬，自己带着风。火眼金睛会亮，披风翻卷，伸出的手在招你；点他一震
  great_sage: {
    src: L + 'great_sage.webp', size: [1024, 1536],
    mask: L + 'great_sage.mask.webp',
    eyes: [
      { c: [.5068, .2038], r: [.0107, .0042], skin: [.5029, .2148] },
      { c: [.5654, .2096], r: [.0107, .0039], skin: [.5615, .2201] },
    ],
    mouth: { c: [.5293, .2370], w: .0117, angle: .08, h: .45 },
    head: { c: [.532, .202], r: .075, pivot: [.530, .260], turn: .42 },
    chest: { c: [.500, .360], r: .120 },
    sway: [
      { c: [.360, .100], r: .070, d: [.012, .007], speed: 2.6, wave: 12 }, // 左上红绫
      { c: [.800, .080], r: .090, d: [.014, .008], speed: 2.4, wave: 11 }, // 右上红绫
      { c: [.900, .220], r: .090, d: [.016, .010], speed: 2.5, wave: 11 }, // 右上披风
      { c: [.860, .460], r: .100, d: [.017, .011], speed: 2.7, wave: 12 }, // 右披风
      { c: [.880, .600], r: .100, d: [.018, .011], speed: 2.5, wave: 12 }, // 右下披风
      { c: [.850, .780], r: .100, d: [.016, .010], speed: 2.6, wave: 13 }, // 披风下摆
      { c: [.500, .780], r: .070, d: [.008, .005], speed: 2.8, wave: 16 }, // 战裙下摆
      { c: [.250, .360], r: .050, d: [.007, .005], speed: 2.6, wave: 14 }, // 左臂后的披风（离金箍棒近，收着）
      { c: [.470, .060], r: .050, d: [.009, .003], speed: 3.0, wave: 20, free: true }, // 左翎子
      { c: [.610, .060], r: .050, d: [.009, .003], speed: 3.2, wave: 20, free: true }, // 右翎子
    ],
    hand: { c: [.780, .345], r: .080, amp: .055, speed: 2.1 },
    glows: [{ c: [.5068, .2038], r: .008, k: .75 }, { c: [.5654, .2096], r: .008, k: .75 }, { c: [.535, .187], r: .010, k: .6 }],
    hop: 0, tap: 'slam', intro: 'slam', pace: 1.15,
  },
  // 天命大圣：沉稳，站在风里。人不动，衣袂、红绫、棒上的金光都在动；点他一阵气荡开
  destiny_sage: {
    src: L + 'destiny_sage.webp', size: [1024, 1536],
    mask: L + 'destiny_sage.mask.webp',
    eyes: [],
    head: { c: [.620, .160], r: .060, pivot: [.620, .225], turn: .34 },
    chest: { c: [.600, .330], r: .120 },
    sway: [
      { c: [.220, .050], r: .090, d: [.016, .009], speed: 1.5, wave: 10 }, // 最上面的红绫
      { c: [.360, .140], r: .070, d: [.013, .008], speed: 1.6, wave: 10 }, // 头后的红绫
      { c: [.120, .210], r: .100, d: [.017, .010], speed: 1.4, wave: 9 },  // 左上红绫
      { c: [.100, .340], r: .090, d: [.017, .010], speed: 1.5, wave: 9 },  // 左红绫
      { c: [.130, .480], r: .100, d: [.016, .009], speed: 1.3, wave: 8 },  // 白袖
      { c: [.100, .630], r: .100, d: [.017, .010], speed: 1.4, wave: 8 },  // 左白袍
      { c: [.130, .800], r: .110, d: [.016, .010], speed: 1.3, wave: 8 },  // 左下袍角
      { c: [.140, .930], r: .070, d: [.013, .008], speed: 1.5, wave: 9 },  // 最下面的袍角
      { c: [.450, .620], r: .100, d: [.009, .006], speed: 1.4, wave: 9 },  // 身前的白袍
      { c: [.550, .870], r: .060, d: [.010, .006], speed: 1.6, wave: 11 }, // 两腿间垂下的红绫
      { c: [.920, .680], r: .100, d: [.013, .008], speed: 1.5, wave: 10 }, // 右边的红绫
      { c: [.560, .050], r: .080, d: [.007, .004], speed: 1.7, wave: 14, free: true }, // 头上的翎子
    ],
    hand: { c: [.330, .360], r: .075, amp: .040, speed: 1.1 },
    glows: [{ c: [.655, .153], r: .008, k: .7 }, { c: [.680, .375], r: .020, k: .6 }, { c: [.420, .735], r: .020, k: .5 }],
    flow: { a: [.920, .050], b: [.780, .930], w: .075, speed: 2.4, freq: 16, k: 1.3 },
    hop: 0, tap: 'gust', intro: 'gust', eyesDelay: 1500, pace: 1.8,
  },
  // 逆天行·悟空：几乎不动，只有衣袂和光在流
  infinite_sage: {
    src: L + 'infinite_sage.webp', size: [1024, 1536],
    eyes: [],
    head: { c: [.540, .165], r: .060, pivot: [.540, .220], turn: .10 },
    chest: { c: [.520, .360], r: .120 },
    sway: [
      { c: [.420, .050], r: .080, d: [.006, .003], speed: .9, wave: 10 },  // 左翎
      { c: [.680, .050], r: .080, d: [.006, .003], speed: .8, wave: 10 },  // 右翎
      { c: [.200, .250], r: .100, d: [.008, .005], speed: .9, wave: 8 },   // 左边的气
      { c: [.900, .330], r: .060, d: [.007, .005], speed: 1.0, wave: 9 },  // 右边的气
      { c: [.250, .850], r: .080, d: [.007, .004], speed: .9, wave: 9 },   // 左下袍角
      { c: [.850, .720], r: .120, d: [.008, .005], speed: .8, wave: 8 },   // 右下袍角
    ],
    hop: 0, intro: 'none', pace: 3.5,
  },
}

export const MAX_SWAY = 12
export const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}'
export const FS = `precision mediump float;varying vec2 v;uniform sampler2D tex,mask;uniform float swayM[${MAX_SWAY}];
uniform float t,blink,squash,breath,glow,nod,talk,AR,turn,headR,chestR,mouthW,mouthA,mouthH;
uniform float gust,attn,handS,eyeK,flowLit;uniform vec4 handA,glowP[3],flowA,flowB;
uniform vec2 tilt,gaze,headC,pivot,chestC,mouthC,eyeC[2],eyeR[2],eyeS[2];uniform vec4 swayA[${MAX_SWAY}],swayB[${MAX_SWAY}];
float blob(vec2 p,vec2 c,float r){vec2 d=(p-c)*vec2(AR,1.);return exp(-dot(d,d)/(r*r));}
vec2 rot(vec2 p,vec2 c,float a){vec2 d=(p-c)*vec2(AR,1.);float s=sin(a),k=cos(a);d=vec2(d.x*k-d.y*s,d.x*s+d.y*k);return c+d/vec2(AR,1.);}
vec2 look(vec2 p,vec2 c,vec2 r){vec2 e=(p-c)/r;float d=dot(e,e);float m=max(0.,1.-d);return p-gaze*r*.26*m*m;}
vec4 eye(vec4 col,vec2 p,vec2 c,vec2 r,vec2 sk){vec2 e=(p-c)/r;float d=length(e);if(d>1.2||blink<.01)return col;
 float lid=mix(-1.2,.42,blink)+(1.-e.x*e.x)*.22*blink;
 float inside=smoothstep(1.02,.90,d);float cover=smoothstep(lid+.07,lid-.07,e.y)*inside;
 vec4 ck=(texture2D(tex,sk)+texture2D(tex,sk+vec2(.006,0.))+texture2D(tex,sk+vec2(-.006,.003))+texture2D(tex,sk+vec2(0.,.006)))*.25;vec3 skin=ck.rgb/max(ck.a,.001)*mix(.80,1.02,smoothstep(-1.1,.7,e.y));skin*=1.-.16*d*d;
 float lash=smoothstep(.16+.14*blink,.02,abs(e.y-lid))*inside*step(.05,blink);float under=smoothstep(lid,lid+.5,e.y)*inside*smoothstep(.75,1.,blink);col.rgb=mix(col.rgb,ck.rgb,under);
 col.rgb=mix(col.rgb,skin*col.a,cover);col.rgb=mix(col.rgb,vec3(.20,.09,.05)*col.a,lash*.85);return col;}
void main(){vec2 p=v;
 float s=squash;p.y=.98-(.98-p.y)/(1.-s*.07);p.x=.5+(p.x-.5)/(1.+s*.05);
 float chest=blob(p,chestC,chestR);p.y+=breath*.005*chest;
 float head=blob(p,headC,headR);
 p=rot(p,pivot,-(tilt.x*.16+nod*.10)*turn*head);
 p-=vec2(tilt.x*.030,tilt.y*.022)*turn*head;p-=vec2(tilt.x*.006,tilt.y*.004)*(1.-head);
 float cloth=texture2D(mask,p).r;
 for(int i=0;i<${MAX_SWAY};i++){vec4 A=swayA[i],B=swayB[i];if(A.z>0.){float w=blob(p,A.xy,A.z)*mix(1.,cloth,swayM[i]);p-=B.xy*(1.+gust*1.5)*sin(t*B.z+A.w+(p.x+p.y)*B.w+gust*2.)*w;}}
 if(handA.z>0.){float hw=blob(p,handA.xy,handA.z);p=handA.xy+(p-handA.xy)/(1.+handA.w*(sin(t*handS)+gust)*hw);p.y+=handA.w*.25*sin(t*handS*.7+1.)*hw;}
 vec2 mo=(p-mouthC)*vec2(AR,1.);float ca=cos(mouthA),sa=sin(mouthA);mo=vec2(mo.x*ca+mo.y*sa,-mo.x*sa+mo.y*ca);
 p.y-=talk*.004*mouthH*smoothstep(0.,.03*mouthH,mo.y)*blob(p,mouthC+vec2(0.,.03*mouthH),.06*mouthH);
 vec2 q=look(look(p,eyeC[0],eyeR[0]),eyeC[1],eyeR[1]);
 vec4 col=texture2D(tex,q);if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)col=vec4(0.);
 vec2 me=mo/vec2(mouthW,(.0020+.0050*talk)*mouthH);me.y+=me.x*me.x*.7;float mouth=smoothstep(1.,.5,length(me))*smoothstep(.06,.3,talk);
 col.rgb=mix(col.rgb,vec3(.30,.08,.07)*col.a,mouth*.92);
 col=eye(col,p,eyeC[0],eyeR[0],eyeS[0]);col=eye(col,p,eyeC[1],eyeR[1],eyeS[1]);
 float lum=dot(col.rgb,vec3(.3,.5,.2));
 for(int i=0;i<3;i++){vec4 G=glowP[i];if(G.z>0.)col.rgb+=col.rgb*blob(p,G.xy,G.z)*G.w*eyeK*(.55+.45*sin(t*2.6+float(i)*1.3)+attn*.9+glow);}
 if(flowB.x>0.){vec2 ar=vec2(AR,1.),ab=(flowA.zw-flowA.xy)*ar,ap=(p-flowA.xy)*ar;float h=clamp(dot(ap,ab)/dot(ab,ab),0.,1.);float m=smoothstep(flowB.x,flowB.x*.25,length(ap-ab*h));float lit=smoothstep(1.-flowLit-.10,1.-flowLit,h);float front=exp(-pow((h-(1.-flowLit))/.07,2.))*step(flowLit,1.15);col.rgb*=1.-.5*m*(1.-lit);col.rgb+=col.rgb*(.4+lum)*m*(pow(.5+.5*sin(h*flowB.z+t*flowB.y),3.)*flowB.w*(1.+gust)*lit+front*2.4);}col.rgb+=col.rgb*pow(lum,3.)*(.14+.12*sin(t*2.2)+glow*.9);
 gl_FragColor=col;}`

/** landKey：每变一次 = 他刚落地一次（出场用）：披风炸开再落定，眼睛先灭着、过一会儿才亮起 */
export function LivingCharacter({ rig, talking = false, onPoke, onReady, landKey = 0, className = '' }: { rig: Rig; talking?: boolean; onPoke?: () => void; onReady?: () => void; landKey?: number; className?: string }) {
  const land = useRef<() => void>(() => {})
  const landed = useRef(landKey)
  useEffect(() => { if (landKey !== landed.current) { landed.current = landKey; land.current() } }, [landKey])
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const live = useRef({ talking, onPoke, onReady })
  live.current = { talking, onPoke, onReady }
  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current
    if (!box || !canvas) return
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true })
    if (!gl) return
    const compile = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const attr = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(attr); gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
    const u = (name: string) => gl.getUniformLocation(program, name)
    // 骨架只设一次
    gl.uniform1f(u('AR'), rig.size[0] / rig.size[1]); gl.uniform1f(u('turn'), rig.head.turn); gl.uniform1f(u('headR'), rig.head.r); gl.uniform1f(u('chestR'), rig.chest.r)
    gl.uniform2f(u('headC'), ...rig.head.c); gl.uniform2f(u('pivot'), ...rig.head.pivot); gl.uniform2f(u('chestC'), ...rig.chest.c)
    // 没标嘴 / 眼睛的，把位置放到画面外，等于不画
    const mouth = rig.mouth ?? { c: [-9, -9] as [number, number], w: 0, angle: 0 }
    gl.uniform2f(u('mouthC'), ...mouth.c); gl.uniform1f(u('mouthW'), mouth.w || .0001); gl.uniform1f(u('mouthA'), mouth.angle); gl.uniform1f(u('mouthH'), mouth.h ?? 1)
    for (let i = 0; i < 2; i++) { const e = rig.eyes[i] ?? { c: [-9, -9], r: [.001, .001], skin: [0, 0] }; gl.uniform2f(u(`eyeC[${i}]`), e.c[0], e.c[1]); gl.uniform2f(u(`eyeR[${i}]`), e.r[0], e.r[1]); gl.uniform2f(u(`eyeS[${i}]`), e.skin[0], e.skin[1]) }
    for (let i = 0; i < MAX_SWAY; i++) { const s = rig.sway[i]; gl.uniform4f(u(`swayA[${i}]`), s?.c[0] ?? 0, s?.c[1] ?? 0, s?.r ?? 0, i * 1.7); gl.uniform4f(u(`swayB[${i}]`), s?.d[0] ?? 0, s?.d[1] ?? 0, s?.speed ?? 0, s?.wave ?? 0); gl.uniform1f(u(`swayM[${i}]`), rig.mask && s && !s.free ? 1 : 0) }
    const hand = rig.hand, flow = rig.flow
    gl.uniform4f(u('handA'), hand?.c[0] ?? 0, hand?.c[1] ?? 0, hand?.r ?? 0, hand?.amp ?? 0); gl.uniform1f(u('handS'), hand?.speed ?? 0)
    for (let i = 0; i < 3; i++) { const g = rig.glows?.[i]; gl.uniform4f(u(`glowP[${i}]`), g?.c[0] ?? 0, g?.c[1] ?? 0, g?.r ?? 0, g?.k ?? 0) }
    gl.uniform4f(u('flowA'), flow?.a[0] ?? 0, flow?.a[1] ?? 0, flow?.b[0] ?? 0, flow?.b[1] ?? 1); gl.uniform4f(u('flowB'), flow?.w ?? 0, flow?.speed ?? 0, flow?.freq ?? 0, flow?.k ?? 0)
    const U = { flowLit: u('flowLit'), eyeK: u('eyeK'), gust: u('gust'), attn: u('attn'), t: u('t'), blink: u('blink'), squash: u('squash'), breath: u('breath'), glow: u('glow'), nod: u('nod'), talk: u('talk'), tilt: u('tilt'), gaze: u('gaze') }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    // 布料图放在第二张贴图上；没加载完之前先用一张全白的（= 全都能飘），加载完换上
    gl.uniform1i(u('tex'), 0); gl.uniform1i(u('mask'), 1)
    const texParams = () => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE) }
    const maskTex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rig.mask ? [0, 0, 0, 255] : [255, 255, 255, 255])); texParams()
    gl.activeTexture(gl.TEXTURE0)
    let ready = false, disposed = false, maskReady = !rig.mask
    if (rig.mask) {
      const m = new Image()
      m.onload = () => { if (disposed) return; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); texParams(); gl.activeTexture(gl.TEXTURE0); maskReady = true }
      m.src = rig.mask
    }
    const image = new Image()
    image.onload = () => {
      if (disposed) return
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      ready = true
    }
    image.src = rig.src
    const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.max(2, Math.round(r.width * d)); canvas.height = Math.max(2, Math.round(r.height * d)); gl.viewport(0, 0, canvas.width, canvas.height) }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(canvas)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // 不在屏幕里就不画，省电
    let visible = true
    const watcher = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true }); watcher.observe(box)

    const pace = rig.pace ?? 1
    const tilt = { x: 0, y: 0 }, want = { x: 0, y: 0 }, gaze = { x: 0, y: 0 }
    let blink = 0, blinkAt = 1.8, blinkPhase = -1, squash = 0, squashV = 0, glow = 0, nod = 0, nodWant = 0, shown = false, gust = 0, attn = 0, hover = 0, eyeGain = 1, eyeAt = 0, flare = 0, flowLit = 1.4, flowAt = 0
    let down: { x: number; y: number } | null = null, moved = false
    land.current = () => {
      if (still) return
      const kind = rig.intro ?? 'land', at = performance.now()
      if (kind === 'slam') { gust = 1.25; squashV += 9; glow = 1 } else if (kind === 'land') { gust = .6; squashV += 6; glow = .6 } else if (kind === 'gust') { gust = 1.1; glow = .5 } else glow = .4
      if (rig.glows?.length) { eyeGain = 0; eyeAt = at + (rig.eyesDelay ?? 750) }
      if (rig.flow) { flowLit = 0; flowAt = at + 250 }   // 棒上的金光先灭，再自下而上点亮
    }
    const look = (e: PointerEvent) => { const r = box.getBoundingClientRect(); want.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - rig.head.c[0]) * 2.2)); want.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - rig.head.c[1]) * 2.2)) }
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; moved = false; look(e) }
    const onMove = (e: PointerEvent) => { if (!down && e.pointerType !== 'mouse') return; look(e); hover = 1; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) moved = true }
    const onUp = (e: PointerEvent) => { if (!down) return; const tapped = !moved; down = null; if (e.pointerType !== 'mouse') { want.x = 0; want.y = 0 } if (tapped) { if (rig.tap === 'slam') { squashV += 6; gust = 1 } else if (rig.tap === 'gust') gust = 1; else squashV -= rig.hop; glow = rig.hop ? .8 : 1.1; try { navigator.vibrate?.(15) } catch {} live.current.onPoke?.() } }
    const onLeave = () => { want.x = 0; want.y = 0 }
    box.addEventListener('pointerdown', onDown); box.addEventListener('pointermove', onMove); box.addEventListener('pointerup', onUp); box.addEventListener('pointercancel', onUp); box.addEventListener('pointerleave', onLeave)
    // 自己会动：看看别处、微微点头
    let idleTimer: ReturnType<typeof setTimeout>
    const idle = () => {
      if (!down && !still && visible) {
        const n = Math.random()
        if (n < .45) { want.x = (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .6); want.y = (Math.random() - .5) * .6; setTimeout(() => { if (!down) { want.x = 0; want.y = 0 } }, 1500 * pace) }
        else if (n < .75 && pace < 2) { nodWant = (Math.random() < .5 ? -1 : 1) * .9; setTimeout(() => { nodWant = 0 }, 1000) }
      }
      idleTimer = setTimeout(idle, (3000 + Math.random() * 3800) * pace)
    }
    idleTimer = setTimeout(idle, 3200)
    const t0 = performance.now()
    let last = t0, raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden || !visible) { last = now; return }
      const dt = Math.min(.05, (now - last) / 1000); last = now
      const t = still ? 0 : (now - t0) / 1000, speaking = live.current.talking
      const k = (rate: number) => Math.min(1, dt * rate)
      tilt.x += (want.x - tilt.x) * k(6 / pace); tilt.y += (want.y - tilt.y) * k(6 / pace)
      gaze.x += (want.x - gaze.x) * k(14); gaze.y += (want.y - gaze.y) * k(14)
      nod += (nodWant - nod) * k(7); glow = Math.max(0, glow - dt * 1.6); gust = Math.max(0, gust - dt * .9); hover = Math.max(0, hover - dt * .8); attn += ((down ? 1 : hover) - attn) * k(5)
      if (eyeAt && now >= eyeAt) { eyeAt = 0; flare = 1 }
      if (!eyeAt) eyeGain += (1 - eyeGain) * k(9)
      flare = Math.max(0, flare - dt * 1.3)
      if (flowAt && now >= flowAt) flowLit = Math.min(1.4, flowLit + dt * 1.15)
      if (flowLit >= 1.4) flowAt = 0
      squashV += (-squash * 120 - squashV * 9) * dt; squash += squashV * dt
      if (!still) {
        if (blinkPhase < 0 && t > blinkAt) blinkPhase = 0
        if (blinkPhase >= 0) { blinkPhase += dt / .16; blink = blinkPhase < 1 ? blinkPhase : Math.max(0, 2 - blinkPhase); if (blinkPhase >= 2) { blinkPhase = -1; blink = 0; blinkAt = t + (Math.random() < .2 && pace < 1.5 ? .2 : (2.2 + Math.random() * 3.8) * pace) } }
      }
      box.style.transform = `translateY(${Math.max(0, -squash) * -14}px)`
      if (!ready || !maskReady) return
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(U.flowLit, flowLit); gl.uniform1f(U.eyeK, eyeGain * (1 + flare * 2.2)); gl.uniform1f(U.gust, still ? 0 : gust * gust); gl.uniform1f(U.attn, attn); gl.uniform1f(U.t, t); gl.uniform1f(U.blink, blink); gl.uniform1f(U.squash, squash); gl.uniform1f(U.breath, still ? 0 : Math.sin(t * 1.5 / Math.sqrt(pace)) + (speaking ? Math.sin(t * 14) * .4 : 0))
      gl.uniform1f(U.glow, glow); gl.uniform1f(U.nod, nod + (speaking ? Math.sin(t * 11) * .18 : 0))
      gl.uniform1f(U.talk, speaking ? Math.max(0, Math.sin(t * 15) * .6 + Math.sin(t * 23) * .4) * .9 + .05 : 0)
      gl.uniform2f(U.tilt, tilt.x, tilt.y); gl.uniform2f(U.gaze, gaze.x, gaze.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!shown) { shown = true; live.current.onReady?.() }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      disposed = true; cancelAnimationFrame(raf); clearTimeout(idleTimer); observer.disconnect(); watcher.disconnect()
      box.removeEventListener('pointerdown', onDown); box.removeEventListener('pointermove', onMove); box.removeEventListener('pointerup', onUp); box.removeEventListener('pointercancel', onUp); box.removeEventListener('pointerleave', onLeave)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [rig])
  return <div ref={boxRef} className={`living-character ${className}`} style={{ aspectRatio: `${rig.size[0]} / ${rig.size[1]}` }}><canvas ref={canvasRef} aria-hidden /></div>
}
